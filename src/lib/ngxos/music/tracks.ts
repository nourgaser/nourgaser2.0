// Music for the CMD Hero Fights theme only. Files live in /themes/cmd/music/
// (64 kbps MP3, 0.8-1.9 MB each) and are fetched only after a press on play.
// Credits: see /themes/cmd/music/CREDITS.txt.
export interface Track {
  id: string;
  title: string;
  credit: string;
  file: string;
  seconds: number; // length, shown before the first play
}

export const TRACKS: Track[] = [
  { id: 'old-tower-inn', title: 'The Old Tower Inn', credit: 'RandomMind, CC0', file: '/themes/cmd/music/old-tower-inn.mp3', seconds: 105 },
  { id: 'kings-feast', title: "King's Feast", credit: 'RandomMind, CC0', file: '/themes/cmd/music/kings-feast.mp3', seconds: 130 },
  { id: 'exploration', title: 'Exploration', credit: 'RandomMind, CC0', file: '/themes/cmd/music/exploration.mp3', seconds: 236 },
  { id: 'the-enemy-marches', title: 'The Enemy Marches (boss)', credit: 'Peter Eastman, CC BY 3.0', file: '/themes/cmd/music/warlord.mp3', seconds: 137 },
];
