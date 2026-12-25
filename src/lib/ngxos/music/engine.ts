// Web Audio engine: two <audio> elements (streamed, not decoded into memory)
// routed through gain nodes, so tracks fade in/out and crossfade into each
// other (the playlist loops without a gap). Works on iOS because volume is
// applied by gain nodes, not element.volume.
import { tracks, trackAt } from './tracks';
import { music, persistChoice, savePosition, themeAllowsMusic } from './music.svelte';

const FADE_IN = 1.8;
const FADE_OUT = 1.5;
const CROSS = 2.6;

interface Slot {
  el: HTMLAudioElement;
  gain: GainNode;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let slots: Slot[] = [];
let active = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let pausedForHidden = false;
let crossing = false;
let listening = false;
let currentIndex = -1;

function level(): number {
  return music.muted ? 0 : music.volume * music.volume;
}

export function applyVolume(): void {
  if (!ctx || !master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
}

function ensure(): void {
  if (ctx) return;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = level();
  master.connect(ctx.destination);
  slots = [0, 1].map(() => {
    const el = new Audio();
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    const src = ctx!.createMediaElementSource(el);
    const gain = ctx!.createGain();
    gain.gain.value = 0;
    src.connect(gain);
    gain.connect(master!);
    return { el, gain };
  });
}

function fade(slot: Slot, to: number, seconds: number): void {
  const g = slot.gain.gain;
  const now = ctx!.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(to, now + seconds);
}

function silence(slot: Slot, seconds: number): void {
  fade(slot, 0, seconds);
  const el = slot.el;
  setTimeout(() => {
    if (slot.gain.gain.value < 0.01) el.pause();
  }, seconds * 1000 + 80);
}

function onForeignPlay(event: Event): void {
  if (event.target instanceof HTMLMediaElement && !slots.some((s) => s.el === event.target)) {
    pause();
  }
}

function onVisibility(): void {
  if (document.hidden) {
    if (music.playing) {
      pausedForHidden = true;
      pause();
    }
  } else if (pausedForHidden) {
    pausedForHidden = false;
    void resume();
  }
}

function onThemeOrPower(): void {
  if (!themeAllowsMusic()) stop();
}

function listen(): void {
  if (listening) return;
  listening = true;
  document.addEventListener('play', onForeignPlay, true);
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('ngxos:theme-change', onThemeOrPower);
  document.addEventListener('ngxos:power-off', onThemeOrPower);
  window.addEventListener('pagehide', savePos);
  timer = setInterval(tick, 250);
}

function unlisten(): void {
  if (!listening) return;
  listening = false;
  document.removeEventListener('play', onForeignPlay, true);
  document.removeEventListener('visibilitychange', onVisibility);
  document.removeEventListener('ngxos:theme-change', onThemeOrPower);
  document.removeEventListener('ngxos:power-off', onThemeOrPower);
  window.removeEventListener('pagehide', savePos);
  if (timer) clearInterval(timer);
  timer = null;
}

function savePos(): void {
  const el = slots[active]?.el;
  if (el && el.src && currentIndex >= 0) savePosition(el.currentTime);
}

function syncTime(): void {
  const el = slots[active]?.el;
  if (!el || !el.src) return;
  music.time = el.currentTime || 0;
  music.duration = Number.isFinite(el.duration) ? el.duration : 0;
}

export function seekTo(seconds: number): void {
  const el = slots[active]?.el;
  if (!el || !el.src || !Number.isFinite(el.duration)) return;
  el.currentTime = Math.min(Math.max(0, seconds), Math.max(0, el.duration - CROSS - 0.5));
  // Show where the audio really is, not where we asked it to go.
  el.addEventListener('seeked', () => { syncTime(); savePos(); }, { once: true });
}

function tick(): void {
  const s = slots[active];
  if (!s || !music.playing) return;
  syncTime();
  savePos();
  const d = s.el.duration;
  if (!crossing && Number.isFinite(d) && d > CROSS * 2 && d - s.el.currentTime <= CROSS) {
    crossing = true;
    music.index = (music.index + 1) % tracks().length;
    persistChoice();
    void start(music.index, 0, CROSS).then(() => {
      crossing = false;
    });
  }
}

async function start(index: number, at: number, fadeSeconds: number): Promise<void> {
  ensure();
  await ctx!.resume();
  const previous = slots[active];
  const next = slots[(active + 1) % 2];
  next.el.src = trackAt(index)!.file;
  await new Promise<void>((resolve, reject) => {
    const ok = () => {
      cleanup();
      resolve();
    };
    const bad = () => {
      cleanup();
      reject(new Error('load failed'));
    };
    const cleanup = () => {
      next.el.removeEventListener('loadedmetadata', ok);
      next.el.removeEventListener('error', bad);
    };
    next.el.addEventListener('loadedmetadata', ok);
    next.el.addEventListener('error', bad);
    next.el.load();
  });
  if (at > 0 && at < (next.el.duration || Infinity) - 3) next.el.currentTime = at;
  await next.el.play();
  fade(next, 1, fadeSeconds);
  if (previous.el.src && !previous.el.paused) silence(previous, Math.min(fadeSeconds, FADE_OUT + 1));
  active = (active + 1) % 2;
  currentIndex = index;
  music.playing = true;
  syncTime();
  listen();
  applyVolume();
}

export async function play(index: number, at: number): Promise<void> {
  if (!themeAllowsMusic()) return;
  // Same track, only paused: continue where it stopped.
  if (ctx && slots[active]?.el.src && currentIndex === index && !music.playing && at === 0) {
    await resume();
    return;
  }
  await start(index, at, music.playing ? 1.2 : FADE_IN);
}

export function pause(): void {
  if (!ctx) return;
  savePos();
  music.playing = false;
  slots.forEach((slot) => silence(slot, 0.5));
}

async function resume(): Promise<void> {
  if (!ctx || !themeAllowsMusic()) return;
  await ctx.resume();
  const s = slots[active];
  await s.el.play();
  fade(s, 1, FADE_IN);
  music.playing = true;
}

export function stop(): void {
  if (!ctx) return;
  savePos();
  music.playing = false;
  music.time = 0;
  music.duration = 0;
  unlisten();
  const c = ctx;
  const old = slots;
  ctx = null;
  master = null;
  slots = [];
  currentIndex = -1;
  active = 0;
  old.forEach((slot) => {
    const g = slot.gain.gain;
    g.cancelScheduledValues(c.currentTime);
    g.setValueAtTime(g.value, c.currentTime);
    g.linearRampToValueAtTime(0, c.currentTime + FADE_OUT / 2);
  });
  setTimeout(() => {
    old.forEach((slot) => {
      slot.el.pause();
      slot.el.removeAttribute('src');
      slot.el.load();
    });
    void c.close();
  }, FADE_OUT * 500 + 200);
}
