<script lang="ts">
  // Small dismissible offer on the CMD Hero Fights pages: try the game's own
  // theme, with a way back to the visitor's previous theme. Lives in normal
  // page flow inside a slot whose height is reserved before first paint (the
  // `data-cmd-offer` attribute set by MainLayout's head script), so it neither
  // covers content nor shifts the page while loading.
  import { onMount } from 'svelte';
  import { getItem, setItem } from '../../lib/ngxos/core/persist';
  import { powerOn, powerOff } from '../../lib/ngxos/core/kernel';
  import { applyThemeChoice } from '../../lib/ngxos/effects/themes';

  const THEME = 'cmd';
  let mode = $state<'offer' | 'on' | 'closed'>('offer');
  let slotEl: HTMLDivElement | undefined;

  // Not shown while the theme is already what the page looks like (for example
  // when it is the seasonal default).
  function themeIsOn(): boolean {
    return document.documentElement.getAttribute('data-theme') === THEME;
  }

  function sync(): void {
    if (mode === 'on') return;
    mode = themeIsOn() || getItem('ngx.cmdoffer') === 'dismissed' ? 'closed' : 'offer';
    if (mode === 'closed') document.documentElement.removeAttribute('data-cmd-offer');
  }

  onMount(() => {
    sync();
    document.addEventListener('ngxos:theme-change', sync);
    return () => document.removeEventListener('ngxos:theme-change', sync);
  });

  function tryIt(): void {
    const wasOn = getItem('ngx.power') === 'on';
    setItem('ngx.cmdprev', JSON.stringify({ theme: getItem('ngx.theme') ?? 'default', power: wasOn }));
    if (!wasOn) powerOn();
    mode = 'on';
    applyThemeChoice(THEME);
  }

  function goBack(): void {
    let prev = { theme: 'default', power: true };
    try {
      prev = { ...prev, ...JSON.parse(getItem('ngx.cmdprev') ?? '{}') };
    } catch {
      // keep defaults
    }
    applyThemeChoice(prev.theme);
    if (!prev.power) powerOff();
    mode = 'offer';
  }

  function close(): void {
    setItem('ngx.cmdoffer', 'dismissed');
    mode = 'closed';
    document.documentElement.removeAttribute('data-cmd-offer');
  }
</script>

<div class="theme-offer-slot" bind:this={slotEl}>
  {#if mode !== 'closed'}
    <div class="theme-offer" role="region" aria-label="Game theme">
      {#if mode === 'offer'}
        <span class="theme-offer-text">This game has its own theme. Try it?</span>
        <button type="button" class="theme-offer-btn theme-offer-btn--primary" onclick={tryIt}>Try it</button>
      {:else}
        <span class="theme-offer-text">Game theme is on.</span>
        <button type="button" class="theme-offer-btn" onclick={goBack}>Go back</button>
      {/if}
      <button type="button" class="theme-offer-x" aria-label="Close" onclick={close}>&times;</button>
    </div>
  {/if}
</div>

<style>
  /* Space is reserved by the head script's attribute, so nothing jumps. */
  .theme-offer-slot { display: none; }
  :global(html[data-cmd-offer]) .theme-offer-slot {
    display: block;
    width: var(--content-shell-width-desktop);
    max-width: 100%;
    margin: var(--space-3) auto 0;
    min-height: 56px;
  }
  @media (max-width: 960px) {
    :global(html[data-cmd-offer]) .theme-offer-slot { width: var(--content-shell-width-mobile); min-height: 84px; }
  }
  .theme-offer {
    display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3);
    padding: var(--space-2) var(--space-3);
    background: #fff8e8; color: #2b2118;
    border: 3px solid #14100c; border-radius: 14px; box-shadow: 0 4px 0 #14100c;
    font-family: 'Nunito', system-ui, sans-serif; font-size: var(--text-sm);
  }
  .theme-offer-text { flex: 1 1 14rem; }
  .theme-offer-btn {
    padding: 4px 14px; min-height: 36px; cursor: pointer;
    background: #eccc9b; color: #2b2118; font: inherit; font-weight: 700;
    border: 3px solid #14100c; border-radius: 10px; box-shadow: 0 var(--button-drop, 3px) 0 #14100c;
  }
  .theme-offer-btn--primary { background: #c35d24; color: #fff8e8; }
  .theme-offer-x {
    all: unset; cursor: pointer; font-size: 1.4rem; line-height: 1; padding: 4px 10px; min-height: 36px; box-sizing: border-box; color: #2b2118;
  }
  .theme-offer-btn:focus-visible, .theme-offer-x:focus-visible { outline: 3px solid #4fb8f2; outline-offset: 2px; }
</style>
