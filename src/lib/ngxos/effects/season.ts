// A seasonal default theme: new visitors see `theme` between `from` and the end
// of the `until` day (checked in the visitor's own browser clock, so it ends
// by itself without a deploy). The theme stays selectable afterwards.
export interface Season {
  theme: string;
  from: string; // YYYY-MM-DD
  until: string; // YYYY-MM-DD, inclusive
}

let season: Season | null = null;

export function configureSeason(next: Season | null): void {
  season = next;
}

export function seasonActive(now: number = Date.now()): boolean {
  if (!season) return false;
  const start = new Date(`${season.from}T00:00:00`).getTime();
  const end = new Date(`${season.until}T23:59:59.999`).getTime();
  return now >= start && now <= end;
}

/** The theme new visitors get right now, or null outside the season. */
export function seasonTheme(): string | null {
  return season && seasonActive() ? season.theme : null;
}
