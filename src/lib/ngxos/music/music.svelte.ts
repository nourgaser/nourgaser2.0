// Player state + actions. Tiny on purpose: the audio engine (and the music
// files) are only imported/fetched on the first press of play.
import { ngx } from '../core/store.svelte';
import { getItem, setItem } from '../core/persist';
import { tracks, hasMusic } from './tracks';

const KEY = 'ngx.music';
const POS_KEY = 'ngx.music.pos';

function readSaved(): { index: number; volume: number; muted: boolean } {
  const base = { index: 0, volume: 0.6, muted: false };
  try {
    const raw = typeof window === 'undefined' ? null : getItem(KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    return {
      index: Number.isInteger(p.index) && p.index >= 0 ? p.index : 0,
      volume: typeof p.volume === 'number' ? Math.min(1, Math.max(0, p.volume)) : 0.6,
      muted: Boolean(p.muted),
    };
  } catch {
    return base;
  }
}

const saved = readSaved();

export const music = $state({
  index: saved.index,
  volume: saved.volume,
  muted: saved.muted,
  playing: false,
  loading: false,
  time: 0,
  duration: 0,
});

// Where the previous page left off (same tab). Never autoplays: the visitor
// has to press play again, which then continues from this spot.
let resumeAt = 0;
try {
  if (typeof window !== 'undefined') {
    const raw = window.sessionStorage.getItem(POS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Number.isInteger(p.i) && p.i >= 0 && typeof p.t === 'number') {
        music.index = p.i;
        resumeAt = p.t;
      }
    }
  }
} catch {
  // ignore
}

export function takeResumeAt(): number {
  const t = resumeAt;
  resumeAt = 0;
  return t;
}

export function savePosition(t: number): void {
  try {
    window.sessionStorage.setItem(POS_KEY, JSON.stringify({ i: music.index, t }));
  } catch {
    // ignore
  }
}

function persist(): void {
  setItem(KEY, JSON.stringify({ index: music.index, volume: music.volume, muted: music.muted }));
}

export function themeAllowsMusic(): boolean {
  // A theme's player follows the look, not the power switch.
  return hasMusic();
}

async function engine() {
  return import('./engine');
}

export async function play(): Promise<boolean> {
  if (!themeAllowsMusic()) return false;
  music.loading = true;
  try {
    const e = await engine();
    await e.play(music.index, takeResumeAt());
    return true;
  } catch {
    music.playing = false;
    return false;
  } finally {
    music.loading = false;
  }
}

export async function pause(): Promise<void> {
  if (!music.playing) return;
  (await engine()).pause();
}

export async function toggle(): Promise<boolean> {
  if (music.playing) {
    await pause();
    return true;
  }
  return play();
}

export async function jump(delta: 1 | -1): Promise<boolean> {
  if (!themeAllowsMusic()) return false;
  const n = tracks().length;
  music.index = (Math.min(music.index, n - 1) + delta + n) % n;
  persist();
  resumeAt = 0;
  if (!music.playing) {
    music.time = 0;
    music.duration = 0;
  }
  if (music.playing) {
    music.loading = true;
    try {
      await (await engine()).play(music.index, 0);
    } finally {
      music.loading = false;
    }
  }
  return true;
}

export async function select(index: number): Promise<boolean> {
  if (index < 0 || index >= tracks().length) return false;
  music.index = index;
  persist();
  resumeAt = 0;
  return play();
}

export function setVolume(v: number): void {
  music.volume = Math.min(1, Math.max(0, v));
  if (music.volume > 0) music.muted = false;
  persist();
  if (music.playing) void engine().then((e) => e.applyVolume());
}

export function setMuted(m: boolean): void {
  music.muted = m;
  persist();
  if (music.playing) void engine().then((e) => e.applyVolume());
}

export function persistChoice(): void {
  persist();
}

// Switching the theme off (or powering off) stops the music completely.
export function stopIfNotAllowed(): void {
  if (!themeAllowsMusic() && music.playing) {
    void engine().then((e) => e.stop());
  }
}

export async function seek(fraction: number): Promise<void> {
  if (!music.duration) return;
  const e = await engine();
  e.seekTo(Math.min(1, Math.max(0, fraction)) * music.duration);
}
