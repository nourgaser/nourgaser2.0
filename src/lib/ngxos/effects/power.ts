import { getItem, setItem } from '../core/persist';
import { emit } from '../core/events';
import { ngx } from '../core/store.svelte';
import { isThemeId } from '../themes/registry';
import { seasonTheme } from './season';

export const LOOK_KEY = 'ngx.lookchoice';

export function applyTheme(id: string): void {
  const theme = isThemeId(id) ? id : 'default';
  document.documentElement.setAttribute('data-theme', theme);
  ngx.look = theme;
}

// The theme the page should look like right now. A visitor who switched ngxos
// off explicitly gets the plain default; everyone else gets their saved choice,
// or the seasonal default while it runs. This changes the look only: the
// keyboard layer, terminal and music stay opt-in behind the power switch.
export function lookTheme(): string {
  // The look switch (footer) outranks the rest while the season runs.
  const choice = getItem(LOOK_KEY);
  if (choice === 'classic') return 'default';
  if (choice === 'season' && seasonTheme()) return seasonTheme()!;
  if (getItem('ngx.power') === 'off') return 'default';
  return getItem('ngx.theme') ?? seasonTheme() ?? 'default';
}

export function applyPowerState(on: boolean): void {
  if (on) {
    document.documentElement.setAttribute('data-ngxos', 'on');
  } else {
    document.documentElement.removeAttribute('data-ngxos');
  }
  applyTheme(lookTheme());
}

// Re-stamp both attributes from storage, used on bfcache restore (`pageshow`)
// where the page's DOM may reflect a stale in-memory state.
export function syncFromStorage(): void {
  applyPowerState(getItem('ngx.power') === 'on');
}

// Generic look switch: 'classic' = the plain default look, 'season' = the
// seasonal look. Changes the look only (never ngxos power), is remembered, and
// applies at once. A theme picked in the dock or with `theme` replaces it.
export function switchLook(choice: 'classic' | 'season'): void {
  setItem(LOOK_KEY, choice);
  const id = lookTheme();
  applyTheme(id);
  ngx.theme = id;
  emit('ngxos:theme-change', { theme: id });
}
