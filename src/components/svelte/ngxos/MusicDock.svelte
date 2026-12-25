<script lang="ts">
  // Music player for the CMD Hero Fights theme. Lives in the footer dock slot
  // (in normal flow, never over content). Nothing is loaded or played until
  // the visitor presses play.
  import { onMount } from 'svelte';
  import { music, toggle, jump, setVolume, setMuted, stopIfNotAllowed } from '../../../lib/ngxos/music/music.svelte';
  import { TRACKS } from '../../../lib/ngxos/music/tracks';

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
</script>

<div class="ngx-music-dock" class:ngx-music-dock--slotted={slotted} data-ngx-ui role="group" aria-label="Game music" bind:this={rootEl}>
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
  <span class="m-title" aria-live="polite" title={`${track.title} - ${track.credit}`}>{track.title}</span>
  <button type="button" class="m-btn" aria-label={music.muted ? 'Unmute' : 'Mute'} aria-pressed={music.muted} onclick={() => setMuted(!music.muted)}>
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 8h3l4-3.5v11L6 12H3z" />
      {#if music.muted}<path d="M13 7l5 6M18 7l-5 6" />{:else}<path d="M13.5 7a4 4 0 010 6" />{/if}
    </svg>
  </button>
  <input
    class="m-vol"
    type="range"
    min="0"
    max="100"
    step="5"
    aria-label="Volume"
    value={Math.round((music.muted ? 0 : music.volume) * 100)}
    oninput={(e) => setVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
  />
</div>

<style>
  .ngx-music-dock {
    position: fixed;
    bottom: var(--space-4);
    left: var(--space-4);
    z-index: var(--z-overlay);
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    padding: 6px 10px;
    background: #fff8e8;
    color: #2b2118;
    border: 3px solid #14100c;
    border-radius: 14px;
    box-shadow: 0 3px 0 #14100c;
    font-family: 'Nunito', system-ui, sans-serif;
    font-size: var(--text-sm);
  }
  /* In the footer dock: normal flow, centered, never over content. */
  .ngx-music-dock--slotted {
    position: static;
    width: min(calc(100% - 24px), 480px);
    margin: var(--space-3) auto 0;
  }
  .m-btn {
    all: unset;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: 3px solid #14100c;
    border-radius: 12px;
    background: #eccc9b;
    box-shadow: 0 3px 0 #14100c;
    cursor: pointer;
  }
  .m-btn--main { background: #facb54; }
  .m-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #14100c; }
  .m-btn:focus-visible, .m-vol:focus-visible { outline: 3px solid #4fb8f2; outline-offset: 2px; }
  .m-btn svg { width: 20px; height: 20px; fill: #14100c; stroke: #14100c; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .m-dots { font-weight: 700; letter-spacing: 1px; }
  .m-title {
    flex: 1 1 9rem;
    min-width: 7rem;
    max-width: 14rem;
    text-align: center;
    font-family: 'Gochi Hand', 'Comic Sans MS', system-ui, sans-serif;
    font-size: 1.05rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .m-vol { width: 92px; accent-color: #c35d24; height: 44px; margin: 0; }
  @media (prefers-reduced-motion: reduce) { .m-btn:active { transform: none; } }
</style>
