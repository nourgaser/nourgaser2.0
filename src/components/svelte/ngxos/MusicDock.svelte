<script lang="ts">
  // Music player for the CMD Hero Fights theme. Lives in the footer dock slot
  // (in normal flow, never over content). Nothing is loaded or played until
  // the visitor presses play.
  import { onMount } from 'svelte';
  import { music, toggle, jump, setVolume, setMuted, seek, stopIfNotAllowed } from '../../../lib/ngxos/music/music.svelte';
  import { TRACKS } from '../../../lib/ngxos/music/tracks';
  import GameSlider from './GameSlider.svelte';

  let rootEl: HTMLDivElement | undefined;
  let slotted = $state(false);

  onMount(() => {
    const slot = document.querySelector('[data-ngx-slot="theme-dock"]');
    if (slot && rootEl) {
      slot.querySelectorAll('.ngx-music-dock').forEach((node) => node.remove());
      slot.appendChild(rootEl);
      slotted = true;
    }
    return () => {
      rootEl?.remove();
      stopIfNotAllowed();
    };
  });

  const track = $derived(TRACKS[music.index]);

  function clock(t: number): string {
    const s = Math.max(0, Math.floor(t));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  // While the visitor drags the seek bar the clock follows the thumb.
  let scrub = $state<number | null>(null);
  const total = $derived(music.duration || track.seconds);
  const shownTime = $derived(scrub !== null ? scrub * total : music.time);
  const progress = $derived(music.duration ? Math.min(1, music.time / music.duration) : 0);
  const volume = $derived(music.muted ? 0 : music.volume);
</script>

<section class="ngx-music-dock" class:ngx-music-dock--slotted={slotted} data-ngx-ui aria-label="Game music" bind:this={rootEl}>
  <header class="m-head">
    <svg class="m-note" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 14.5V4l8-1.5v10.5" /><circle cx="6" cy="14.5" r="2.4" /><circle cx="14" cy="13" r="2.4" /></svg>
    <span class="m-title" aria-live="polite" title={`${track.title} - ${track.credit}`}>{track.title}</span>
    <span class="m-time" aria-hidden="true">{clock(shownTime)} / {clock(total)}</span>
  </header>
  <div class="m-body">
    <GameSlider
      label="Seek"
      valueText={music.duration ? `${clock(shownTime)} of ${clock(music.duration)}` : 'Press play first'}
      step={0.05}
      disabled={!music.duration}
      value={scrub ?? progress}
      onchange={(v) => (scrub = v)}
      oncommit={(v) => {
        scrub = null;
        void seek(v);
      }}
    />
    <div class="m-row">
      <button type="button" class="m-btn" aria-label="Previous track" onclick={() => jump(-1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4v12M16 4L7 10l9 6z" /></svg>
      </button>
      <button type="button" class="m-btn m-btn--main" aria-label={music.playing ? 'Pause' : 'Play'} aria-pressed={music.playing} onclick={() => toggle()}>
        {#if music.loading}
          <span class="m-dots" aria-hidden="true">...</span>
        {:else if music.playing}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12M14 4v12" /></svg>
        {:else}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.5l11 6.5-11 6.5z" /></svg>
        {/if}
      </button>
      <button type="button" class="m-btn" aria-label="Next track" onclick={() => jump(1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15 4v12M4 4l9 6-9 6z" /></svg>
      </button>
      <button type="button" class="m-btn m-btn--vol" aria-label={music.muted ? 'Unmute' : 'Mute'} aria-pressed={music.muted} onclick={() => setMuted(!music.muted)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 8h3l4-3.5v11L6 12H3z" />
          {#if music.muted}<path d="M13 7l5 6M18 7l-5 6" />{:else}<path d="M13.5 7a4 4 0 010 6" />{/if}
        </svg>
      </button>
      <GameSlider label="Volume" valueText={`${Math.round(volume * 100)} percent`} step={0.05} value={volume} onchange={(v) => setVolume(v)} />
    </div>
  </div>
</section>

<style>
  .ngx-music-dock {
    position: fixed;
    bottom: var(--space-4);
    left: var(--space-4);
    z-index: var(--z-overlay);
    box-sizing: border-box;
    width: min(calc(100vw - 24px), 440px);
    background: #fff8e8;
    color: #2b2118;
    border: 3px solid #eccc9b;
    border-radius: 14px;
    box-shadow: 0 0 0 3px #14100c, 0 7px 0 #14100c, 0 0 0 5px rgba(236, 204, 155, 0.35);
    font-family: 'Nunito', system-ui, sans-serif;
    overflow: hidden;
  }
  /* In the footer dock: normal flow, centered, never over content. */
  .ngx-music-dock--slotted {
    position: static;
    width: min(calc(100vw - 32px), 360px);
    margin: var(--space-4) auto var(--space-3);
  }
  .m-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: #eccc9b;
    border-bottom: 3px solid #14100c;
  }
  .m-note { flex: none; width: 20px; height: 20px; fill: #14100c; stroke: #14100c; stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
  .m-note path { fill: none; }
  .m-title {
    flex: 1 1 auto;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    font-family: 'Gochi Hand', 'Comic Sans MS', system-ui, sans-serif;
    font-size: 1.15rem;
    line-height: 1.2;
  }
  .m-time { flex: none; font-weight: 700; font-size: 0.85rem; font-variant-numeric: tabular-nums; color: #2b2118; }
  .m-body { display: flex; flex-direction: column; gap: 2px; padding: 6px 12px 12px; }
  .m-row { display: flex; align-items: center; gap: 8px; }
  .m-btn {
    all: unset;
    box-sizing: border-box;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border: 3px solid #14100c;
    border-radius: 12px;
    background: #eccc9b;
    box-shadow: 0 3px 0 #14100c;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .m-btn--main { background: #facb54; }
  .m-btn--vol { margin-left: 4px; }
  .m-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #14100c; }
  .m-btn:focus-visible { outline: 3px solid #4fb8f2; outline-offset: 2px; }
  .m-btn svg { width: 20px; height: 20px; fill: #14100c; stroke: #14100c; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .m-dots { font-weight: 700; letter-spacing: 1px; }
  @media (max-width: 380px) {
    .m-btn { width: 42px; height: 42px; }
    .m-row { gap: 6px; }
  }
  @media (prefers-reduced-motion: reduce) { .m-btn:active { transform: none; } }
</style>
