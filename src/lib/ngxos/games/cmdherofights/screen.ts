// A tiny Windows-console-like screen: cursor, '\n', '\b' (moves the cursor left
// without erasing, so later text overwrites -- the original relies on this for its
// poison/burn health countdown) and "cls".
export class Screen {
	private rows: string[] = [''];
	private col = 0;
	private onChange: () => void;

	constructor(onChange: () => void) {
		this.onChange = onChange;
	}

	write(text: string): void {
		for (const ch of text) {
			const r = this.rows.length - 1;
			if (ch === '\n') {
				this.rows.push('');
				this.col = 0;
			} else if (ch === '\b') {
				if (this.col > 0) this.col--;
			} else if (ch === '\r') {
				this.col = 0;
			} else {
				const row = this.rows[r];
				const padded = row.length < this.col ? row + ' '.repeat(this.col - row.length) : row;
				this.rows[r] = padded.slice(0, this.col) + ch + padded.slice(this.col + 1);
				this.col++;
			}
		}
		this.onChange();
	}

	cls(): void {
		this.rows = [''];
		this.col = 0;
		this.onChange();
	}

	/** Everything above the cursor row (with trailing newline) and the cursor row itself. */
	snapshot(): { head: string; tail: string } {
		const tail = this.rows[this.rows.length - 1];
		const head = this.rows.length > 1 ? this.rows.slice(0, -1).join('\n') + '\n' : '';
		return { head, tail };
	}

	/** Plain text of the whole screen (for tests). */
	text(): string {
		return this.rows.join('\n');
	}
}
