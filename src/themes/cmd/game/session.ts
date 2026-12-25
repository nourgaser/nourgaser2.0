// Browser glue: runs the CMD Hero Fights engine inside the ngxos terminal.
// Nothing here touches a server -- it is all client-side. Loaded only when the
// `cmd` command is typed (dynamic import).
import { createGame, type Platform, type Stdin } from './engine';
import { Screen } from './screen';
import { shellState, attachProgram, detachProgram } from '../../../lib/ngxos/core/shell.svelte';
import { on } from '../../../lib/ngxos/core/events';
import { prefersReducedMotion } from '../../../lib/ngxos/effects/motion';

const isWs = (c: string) => c === ' ' || c === '\n' || c === '\t' || c === '\r' || c === '\v' || c === '\f';

// Models the console's line-buffered cin: lines arrive when Enter is pressed and
// stay queued (type-ahead works) until the game reads them.
class LineStdin implements Stdin {
	private buf = '';
	private pos = 0;
	private wake: (() => void) | null = null;
	private signal: AbortSignal;

	constructor(signal: AbortSignal) {
		this.signal = signal;
		signal.addEventListener('abort', () => this.wake?.());
	}

	feed(line: string): void {
		this.buf = this.buf.slice(this.pos) + line + '\n';
		this.pos = 0;
		this.wake?.();
	}

	private async more(): Promise<void> {
		if (this.signal.aborted) throw new DOMException('Aborted', 'AbortError');
		await new Promise<void>((resolve) => {
			this.wake = () => {
				this.wake = null;
				resolve();
			};
		});
		if (this.signal.aborted) throw new DOMException('Aborted', 'AbortError');
	}

	async token(): Promise<string> {
		for (;;) {
			while (this.pos < this.buf.length && isWs(this.buf[this.pos])) this.pos++;
			if (this.pos < this.buf.length) {
				const start = this.pos;
				while (this.pos < this.buf.length && !isWs(this.buf[this.pos])) this.pos++;
				return this.buf.slice(start, this.pos);
			}
			await this.more();
		}
	}

	async getline(): Promise<string> {
		for (;;) {
			const i = this.buf.indexOf('\n', this.pos);
			if (i >= 0) {
				const line = this.buf.slice(this.pos, i);
				this.pos = i + 1;
				return line;
			}
			await this.more();
		}
	}

	async ignoreLine(): Promise<void> {
		for (;;) {
			const i = this.buf.indexOf('\n', this.pos);
			if (i >= 0) {
				this.pos = i + 1;
				return;
			}
			await this.more();
		}
	}
}

export async function runCmdHeroFights(): Promise<'finished' | 'quit'> {
	const abort = new AbortController();
	const { signal } = abort;
	let raf = 0;
	const screen = new Screen(() => {
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			shellState.screenTitle = 'CMD Hero Fights - Ctrl+C or /quit';
	shellState.screen = screen.snapshot();
		});
	});
	const stdin = new LineStdin(signal);
	const reduced = prefersReducedMotion();

	const platform: Platform = {
		write: (t) => screen.write(t),
		cls: () => screen.cls(),
		time: () => Math.floor(Date.now() / 1000),
		sleep: (ms) =>
			new Promise<void>((resolve, reject) => {
				if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
				const id = setTimeout(() => {
					signal.removeEventListener('abort', onAbort);
					resolve();
				}, ms);
				const onAbort = () => {
					clearTimeout(id);
					reject(new DOMException('Aborted', 'AbortError'));
				};
				signal.addEventListener('abort', onAbort, { once: true });
			}),
		stdin,
		instantText: reduced,
		skipShuffleFlicker: reduced,
	};

	const offs = [on('ngxos:terminal-close', () => abort.abort()), on('ngxos:power-off', () => abort.abort())];
	shellState.screenTitle = 'CMD Hero Fights - Ctrl+C or /quit';
	shellState.screen = screen.snapshot();
	attachProgram(
		(raw) => {
			// Hatch for visitors: not part of the original, and not a valid game input anyway.
			if (raw.trim() === '/quit') {
				abort.abort();
				return;
			}
			screen.write(raw + '\n'); // console echo
			stdin.feed(raw);
		},
		() => abort.abort(),
	);

	try {
		await createGame(platform).main();
		return 'finished';
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') return 'quit';
		throw error;
	} finally {
		offs.forEach((off) => off());
		if (raf) cancelAnimationFrame(raf);
		detachProgram();
		shellState.screen = null;
	}
}
