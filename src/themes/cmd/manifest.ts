// CMD Hero Fights: the theme's registration. Its look is theme.css; its music,
// snow and the original 2020 game (the `cmd` command) live in
// this folder. The ngxos engine only sees this manifest.
import type { ThemeManifest } from '../../lib/ngxos/themes/registry';
import { TRACKS } from './tracks';
import { cmdCommand } from './command';
import Snow from './Snow.svelte';

export const cmdTheme: ThemeManifest = {
  id: 'cmd',
  label: 'CMD Hero Fights',
  music: { tracks: TRACKS },
  backdrop: Snow,
  commands: [cmdCommand],
};
