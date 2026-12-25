<script lang="ts">
  // Footer switch between the seasonal look and the classic look, for everyone
  // (ngxos power on or off). Changes the look only. Shown during the season.
  import { onMount } from 'svelte';
  import { switchLook } from '../../lib/ngxos/effects/power';
  import { seasonActive } from '../../lib/ngxos/effects/season';
  import { season, registerSiteThemes } from '../../site/themes';

  registerSiteThemes();
  let ready = $state(false);
  let current = $state('');

  const read = () => (current = document.documentElement.getAttribute('data-theme') ?? '');

  onMount(() => {
    read();
    ready = seasonActive();
    // Dock, `theme` command and this switch all announce theme changes.
    document.addEventListener('ngxos:theme-change', read);
    window.addEventListener('pageshow', read);
    return () => {
      document.removeEventListener('ngxos:theme-change', read);
      window.removeEventListener('pageshow', read);
    };
  });

  const seasonal = $derived(current === season.theme);
  function toggle(): void {
    switchLook(seasonal ? 'classic' : 'season');
  }
</script>

{#if ready}
  <button type="button" class="look-switch" onclick={toggle}>{seasonal ? 'Classic look' : 'Winter look'}</button>
{/if}

<style>
  .look-switch {
    min-height: 44px;
    padding: 0 18px;
    background: transparent;
    color: var(--text-primary);
    border: 2px solid currentColor;
    border-radius: 10px;
    font: inherit;
    font-size: var(--text-sm);
    cursor: pointer;
  }
  @media (hover: hover) and (pointer: fine) {
    .look-switch:hover { color: var(--text-accent); }
  }
  .look-switch:focus-visible { outline: 3px solid var(--text-accent); outline-offset: 3px; }
</style>
