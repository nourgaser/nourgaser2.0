import { getItem } from '../core/persist';
import { ngx } from '../core/store.svelte';
import { isThemeId } from '../themes/registry';
import { seasonTheme } from './season';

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
