// Applying a theme choice. The catalog lives in ../themes/registry; colors live
// in the CSS of each theme (src/styles/themes.css and the site's own themes).
import { ngx } from '../core/store.svelte';
import { setItem, removeItem } from '../core/persist';
import { emit } from '../core/events';
import { applyTheme } from './power';

export { themes, isThemeId, type ThemeInfo } from '../themes/registry';
import { isThemeId } from '../themes/registry';

// Shared by the `theme <id>` command and the hamburger menu's theme rows so
// both apply a selection the same way.
export function applyThemeChoice(id: string): void {
  if (!isThemeId(id)) {
    return;
  }

  removeItem('ngx.lookchoice');
  applyTheme(id);
  ngx.theme = id;
  setItem('ngx.theme', id);
  emit('ngxos:theme-change', { theme: id });
}
