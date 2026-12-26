// The site's own pictures, built from CMD Hero Fights' item art in separate
// pieces so they can move a little and take the theme's colours.
//
// The landscape (moon, castle, hills) and the campfire take every theme's colours.
// The other characters and the cards belong to the `cmd` theme only. Coordinates are in
// each scene's own box units; styles are in src/styles/art.css.
import type { ImageMetadata } from 'astro';
import sword from './sword-layout.json';

const colour = import.meta.glob<{ default: ImageMetadata }>('../assets/art/items/*.webp', { eager: true });

export function itemArt(name: string) {
  const image = colour[`../assets/art/items/${name}.webp`]?.default;
  const ink = colour[`../assets/art/items/${name}.ink.webp`]?.default;
  if (!image || !ink) throw new Error(`No item art for "${name}"`);
  return { image, ink };
}

/** name, centre x, centre y, longest side, turn (degrees, anticlockwise) */
export type Item = [name: string, x: number, y: number, size: number, turn: number];
export type ItemScene = { w: number; h: number; items: Item[] };

export const swordWide: ItemScene = { w: 1310, h: 380, items: sword.horizontal as Item[] };

/** Things standing on the workbench line: name, height (1 = the free space under the heading). */
export type BenchItem = [name: string, height: number];
export const bench: BenchItem[] = [
  ['quick-study', 0.5], ['rune-etching', 0.44], ['battle-focus', 0.5], ['scouts-map', 0.44], ['medal-of-honor', 0.54],
];

export type SiteArtName =
  | 'home' | 'about' | 'portfolio' | 'business' | 'hobbies' | 'blog' | 'resume'
  | 'youAreHere' | 'aboutWho' | 'aboutProjects' | 'aboutHobbies';
