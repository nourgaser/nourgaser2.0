<script lang="ts">
  // Gentle cartoon snowfall behind the page, ported from the game's own
  // Snowfall (ui/life/Life.tsx + life.css): same sizes, speeds and flutter,
  // moved only by transform and opacity. Sits behind all content, only in the
  // season, still (no motion) with reduced motion. Hidden from screen readers.
  import { onMount } from 'svelte';
  import { seasonActive } from '../../lib/ngxos/effects/season';

  interface Flake { x: number; y: number; r: number; fall: number; phase: number }

  function seeded(seed: number) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  let flakes = $state<Flake[]>([]);
  let still = $state(false);
  let on = $state(false);

  onMount(() => {
    on = seasonActive();
    if (!on) return;
    still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = window.innerWidth < 700 ? 28 : 44;
    const rnd = seeded(197);
    flakes = Array.from({ length: count }, () => {
      const x = rnd(), y = rnd(), r = 1.8 + rnd() * 2.6, fall = 1.06 / ((0.028 + rnd() * 0.042) * 2.2);
      return { x, y, r, fall, phase: rnd() };
    });
  });
</script>

{#if on}
  <div class="snow" aria-hidden="true">
    {#each flakes as f}
      <span
        class="speck"
        style:left={`${(f.x * 100).toFixed(2)}%`}
        style:transform={still ? `translateY(${(f.y * 100).toFixed(1)}%)` : undefined}
        style:animation-duration={still ? undefined : `${f.fall.toFixed(1)}s`}
        style:animation-delay={still ? undefined : `${(-f.y * f.fall).toFixed(1)}s`}
      >
        <i
          style:width={`${(2 * f.r).toFixed(1)}px`}
          style:height={`${(2 * f.r).toFixed(1)}px`}
          style:opacity={0.5 + (f.r / 5) * 0.38}
          style:animation-duration={still ? undefined : '35s'}
          style:animation-delay={still ? undefined : `${(-f.phase * 7).toFixed(2)}s`}
        ></i>
      </span>
    {/each}
  </div>
{/if}

<style>
  /* z-index -1 inside the root stacking context: above the page's background
     gradient, below every piece of content. */
  .snow { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
  .speck { position: absolute; inset-block: 0; width: 0; animation: fall linear infinite; }
  .speck i { position: absolute; left: 0; top: 0; border-radius: 50%; background: #fff; animation: flutter ease-in-out infinite; }
  @keyframes fall { from { transform: translateY(-3%); } to { transform: translateY(103%); } }
  @keyframes flutter { 0%, 20%, 40%, 60%, 80%, 100% { transform: translateX(-7px); } 10%, 30%, 50%, 70%, 90% { transform: translateX(7px); } }
</style>
