// The site's themes and the season setting. The engine (src/lib/ngxos) knows
// nothing about these: it gets them through registerTheme / configureSeason.
import { registerTheme } from '../lib/ngxos/themes/registry';
import { configureSeason, type Season } from '../lib/ngxos/effects/season';
import { cmdTheme } from '../themes/cmd/manifest';

// New visitors get this theme from `from` to the end of `until` (their own
// clock). After that the normal default returns by itself, no deploy needed.
export const season: Season = { theme: 'cmd', from: '2026-12-01', until: '2027-01-31' };

let done = false;
export function registerSiteThemes(): void {
  if (done) return;
  done = true;
  registerTheme(cmdTheme);
  configureSeason(season);
}
