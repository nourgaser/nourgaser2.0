import type { CommandModule, TermLine } from '../core/registry';
import { music, play, pause, jump, select, setVolume, setMuted, themeAllowsMusic } from '../music/music.svelte';
import { TRACKS } from '../music/tracks';

const SUBS = ['play', 'pause', 'next', 'prev', 'list', 'volume', 'mute', 'unmute'];

function plain(text: string): TermLine {
  return { kind: 'plain', text };
}

function status(): TermLine {
  const t = TRACKS[music.index];
  const vol = music.muted ? 'muted' : `volume ${Math.round(music.volume * 100)}`;
  return plain(`${music.playing ? 'playing' : 'paused'}: ${t.title} (${t.credit}), ${vol}`);
}

export const musicCommand: CommandModule = {
  name: 'music',
  description: 'game music: play, pause, next, prev, list, volume <0-100>, mute',
  usage: 'music [play|pause|next|prev|list|volume <0-100>|mute|unmute]',
  async run(args) {
    if (!themeAllowsMusic()) {
      return { lines: [{ kind: 'error', text: "music: only in the game's theme. Try `theme cmd`." }] };
    }

    const sub = args[0] ?? 'status';

    if (sub === 'play') {
      const n = Number(args[1]);
      if (args[1] && Number.isInteger(n) && n >= 1 && n <= TRACKS.length) await select(n - 1);
      else await play();
      return { lines: [status()] };
    }
    if (sub === 'pause') {
      await pause();
      return { lines: [status()] };
    }
    if (sub === 'next' || sub === 'prev') {
      await jump(sub === 'next' ? 1 : -1);
      return { lines: [status()] };
    }
    if (sub === 'list') {
      return {
        lines: TRACKS.map((t, i) => plain(`${i === music.index ? '>' : ' '} ${i + 1}. ${t.title} - ${t.credit}`)),
      };
    }
    if (sub === 'volume') {
      const v = Number(args[1]);
      if (!args[1] || !Number.isFinite(v) || v < 0 || v > 100) {
        return { lines: [{ kind: 'error', text: 'music: volume needs a number from 0 to 100' }] };
      }
      setVolume(v / 100);
      return { lines: [status()] };
    }
    if (sub === 'mute' || sub === 'unmute') {
      setMuted(sub === 'mute');
      return { lines: [status()] };
    }
    if (sub === 'status') {
      return { lines: [status()] };
    }

    return { lines: [{ kind: 'error', text: `usage: ${musicCommand.usage}` }] };
  },
  complete(argIndex, partial) {
    return argIndex === 0 ? SUBS.filter((s) => s.startsWith(partial)) : [];
  },
};
