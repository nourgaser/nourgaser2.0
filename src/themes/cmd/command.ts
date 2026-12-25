import type { CommandModule } from '../../lib/ngxos/core/registry';

export const cmdCommand: CommandModule = {
  name: 'cmd',
  description: 'play CMD Hero Fights (Ctrl+C or /quit to quit)',
  async run() {
    // Loaded only now, so the game costs nothing until someone asks for it.
    const { runCmdHeroFights } = await import('./game/session');
    const result = await runCmdHeroFights();

    return { lines: [{ kind: 'plain', text: result === 'quit' ? '^C' : 'cmd: done' }] };
  },
};
