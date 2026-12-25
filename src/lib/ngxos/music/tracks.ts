// The tracks of the active theme (empty when it has no music).
import { ngx } from '../core/store.svelte';
import { getThemeManifest, type ThemeTrack } from '../themes/registry';

export type Track = ThemeTrack;

export function tracks(): ThemeTrack[] {
  return getThemeManifest(ngx.look)?.music?.tracks ?? [];
}

export function hasMusic(): boolean {
  return tracks().length > 0;
}

export function trackAt(index: number): ThemeTrack | undefined {
  const list = tracks();
  return list[Math.min(Math.max(0, index), list.length - 1)];
}
