// Theme registry. A theme is a manifest: id, label and, optionally, music,
// a backdrop layer, a page offer and extra terminal commands. The engine only
// knows this shape; the themes themselves live outside src/lib/ngxos and are
// registered by the site (by the site, in its own folder).
import type { Component } from 'svelte';
import { registerCommand, type CommandModule } from '../core/registry';

export interface ThemeTrack {
  id: string;
  title: string;
  credit: string;
  file: string;
  seconds: number; // length, shown before the first play
}

export interface ThemeManifest {
  id: string;
  label: string;
  /** Tracks for the footer player and the `music` command. */
  music?: { tracks: ThemeTrack[] };
  /** A decorative layer drawn behind the page while the theme is active. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  backdrop?: Component<any>;
  /** Extra terminal commands that exist while the theme is registered. */
  commands?: CommandModule[];
}

export interface ThemeInfo {
  id: string;
  label: string;
}

// Built-in themes (their looks live in src/styles/themes.css).
export const themes: ThemeInfo[] = [
  { id: 'default', label: 'Default' },
  { id: 'vgcolors', label: 'VG Colors' },
  { id: 'ubuntu', label: 'Ubuntu' },
  { id: 'fedora', label: 'Fedora' },
];

const manifests = new Map<string, ThemeManifest>();

export function registerTheme(manifest: ThemeManifest): void {
  if (!themes.some((t) => t.id === manifest.id)) {
    themes.push({ id: manifest.id, label: manifest.label });
  }
  manifests.set(manifest.id, manifest);
  manifest.commands?.forEach(registerCommand);
}

export function getThemeManifest(id: string): ThemeManifest | undefined {
  return manifests.get(id);
}

export function themeIds(): string[] {
  return themes.map((t) => t.id);
}

export function isThemeId(id: string | null | undefined): id is string {
  return !!id && themes.some((t) => t.id === id);
}
