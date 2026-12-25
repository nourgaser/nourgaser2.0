// Svelte 5 runes state, importable from plain TS via the `.svelte.ts` extension.
export const ngx = $state({
  poweredOn: false,
  theme: 'default',
  // The theme the page is showing right now (differs from `theme` when ngxos
  // is off: then the look is the default, or the seasonal one for new visitors).
  look: 'default',
  mode: 'normal' as 'normal' | 'hints' | 'terminal',
  // `x`/`y`/`width`/`height` are `null` until the user drags/resizes the
  // window — `null` means "use the default top-right CSS placement/size".
  terminal: {
    open: false,
    minimized: false,
    x: null as number | null,
    y: null as number | null,
    width: null as number | null,
    height: null as number | null,
  },
  focusedSectionId: null as string | null,
  reducedMotion: false,
  route: '/',
});
