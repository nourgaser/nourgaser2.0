<script lang="ts">
  // Framed teaser player. Nothing is downloaded until the visitor presses play.
  // Own controls (no native look): play/pause, seek bar, time, sound, fullscreen.
  let { src, poster, caption = '', credit = false }: { src: string; poster?: string; caption?: string; credit?: boolean } = $props();

  let video: HTMLVideoElement | undefined = $state();
  let frame: HTMLDivElement | undefined = $state();
  let started = $state(false);
  let playing = $state(false);
  let time = $state(0);
  let duration = $state(0);
  let muted = $state(false);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function toggle() {
    if (!video) return;
    if (!started) { started = true; video.preload = 'auto'; }
    if (video.paused) void video.play(); else video.pause();
  }
  function seek(e: Event) {
    if (!video) return;
    video.currentTime = Number((e.target as HTMLInputElement).value);
  }
  function mute() { if (video) { video.muted = !video.muted; muted = video.muted; } }
  function full() {
    const el = frame as (HTMLElement & { webkitRequestFullscreen?: () => void }) | undefined;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el.requestFullscreen) void el.requestFullscreen();
    else if (video && (video as any).webkitEnterFullscreen) (video as any).webkitEnterFullscreen();
  }
</script>

<figure class="teaser">
  <div class="teaser-frame" bind:this={frame}>
    <video
      bind:this={video}
      {src}
      playsinline
      preload="none"
      onplay={() => (playing = true)}
      onpause={() => (playing = false)}
      onended={() => { playing = false; started = false; if (video) video.currentTime = 0; }}
      ontimeupdate={() => (time = video?.currentTime ?? 0)}
      onloadedmetadata={() => (duration = video?.duration ?? 0)}
      onclick={toggle}
    ></video>
    {#if !started && poster}
      <img class="teaser-poster" src={poster} alt="" loading="lazy" />
    {/if}
    {#if !playing}
      <button class="teaser-play" type="button" onclick={toggle} aria-label="Play the teaser">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      </button>
    {/if}
    <div class="teaser-bar" inert={!started} class:teaser-bar--idle={!started}>
      <button type="button" class="teaser-btn" onclick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {#if playing}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M8 5v14l11-7z" />{/if}
        </svg>
      </button>
      <input class="teaser-seek" type="range" min="0" max={duration || 1} step="0.1" value={time} oninput={seek} aria-label="Seek" aria-valuetext={`${fmt(time)} of ${fmt(duration)}`} style:--p={`${(duration ? time / duration : 0) * 100}%`} />
      <span class="teaser-time">{fmt(time)}</span>
      <button type="button" class="teaser-btn" onclick={mute} aria-label={muted ? 'Sound on' : 'Sound off'}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9z" />
          {#if muted}<path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="2" fill="none" />{:else}<path d="M16 8a5 5 0 010 8" stroke="currentColor" stroke-width="2" fill="none" />{/if}
        </svg>
      </button>
      <button type="button" class="teaser-btn" onclick={full} aria-label="Full screen">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h5v2H7v3H5zM14 5h5v5h-2V7h-3zM5 14h2v3h3v2H5zM17 14h2v5h-5v-2h3z" /></svg>
      </button>
    </div>
  </div>
  {#if caption}<figcaption>{caption}</figcaption>{/if}
  {#if credit}<p class="teaser-credit">Music: &ldquo;The Ride&rdquo; by Yubatake (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>), edited</p>{/if}
</figure>

<style>
  .teaser { margin: 0; display: grid; gap: var(--space-2); justify-items: center; }
  .teaser-frame {
    position: relative; overflow: hidden; background: #14100c;
    width: min(100%, calc(70vh * 9 / 16), 320px); aspect-ratio: 9 / 16;
    border: 3px solid var(--teaser-ink, #14100c); border-radius: var(--radius-lg);
    box-shadow: 0 5px 0 var(--teaser-ink, #14100c), 0 0 0 1px var(--border-muted-strong);
  }
  .teaser-frame:fullscreen { width: auto; height: 100%; aspect-ratio: auto; border: 0; border-radius: 0; box-shadow: none; }
  video, .teaser-poster { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; cursor: pointer; }
  .teaser-frame:fullscreen video { object-fit: contain; }
  .teaser-poster { pointer-events: none; }
  .teaser-play {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center; cursor: pointer;
    background: var(--bg-button, #facb54); color: var(--text-primary, #fff);
    border: 3px solid var(--teaser-ink, #14100c); box-shadow: 0 var(--button-drop, 4px) 0 var(--teaser-ink, #14100c);
  }
  .teaser-play svg { width: 34px; height: 34px; fill: currentColor; margin-left: 4px; }
  .teaser-bar {
    position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: var(--space-2);
    padding: var(--space-2) var(--space-3); background: rgba(20, 16, 12, 0.88); color: #fff8e8;
  }
  .teaser-bar--idle { opacity: 0.0; pointer-events: none; }
  .teaser-btn { width: 36px; height: 36px; display: grid; place-items: center; background: none; border: 0; color: inherit; cursor: pointer; border-radius: 8px; padding: 0; }
  @media (hover: hover) and (pointer: fine) {
    .teaser-btn:hover { background: rgba(255, 248, 232, 0.18); }
  }
  .teaser-btn svg { width: 22px; height: 22px; fill: currentColor; }
  .teaser-time { font-size: var(--text-xs); min-width: 2.6em; font-variant-numeric: tabular-nums; }
  /* Drawn like the music player's slider; the input itself keeps keyboard, touch and screen reader support. */
  .teaser-seek { -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 36px; margin: 0; background: transparent; cursor: pointer; }
  .teaser-seek::-webkit-slider-runnable-track { box-sizing: border-box; height: 10px; border-radius: 999px; border: 2px solid #14100c; background: linear-gradient(to right, #c35d24 var(--p, 0%), #fff8e8 var(--p, 0%)); }
  .teaser-seek::-moz-range-track { box-sizing: border-box; height: 10px; border-radius: 999px; border: 2px solid #14100c; background: linear-gradient(to right, #c35d24 var(--p, 0%), #fff8e8 var(--p, 0%)); }
  .teaser-seek::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 3px solid #14100c; background: #facb54; margin-top: -7px; }
  .teaser-seek::-moz-range-thumb { width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 3px solid #14100c; background: #facb54; }
  .teaser-play:focus-visible, .teaser-btn:focus-visible, .teaser-seek:focus-visible { outline: 3px solid #facb54; outline-offset: 2px; }
  .teaser-credit { margin: 0; font-size: var(--text-xs); color: color-mix(in srgb, var(--text-primary) 62%, transparent); text-align: center; max-width: 40ch; }
  .teaser-credit a { color: inherit; text-decoration: underline; }
  figcaption { font-size: var(--text-sm); color: color-mix(in srgb, var(--text-primary) 72%, transparent); text-align: center; max-width: 36ch; }
</style>
