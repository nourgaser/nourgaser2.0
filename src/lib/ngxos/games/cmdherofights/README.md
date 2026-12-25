# CMD Hero Fights (`cmd`)

A line-by-line TypeScript port of Nour's original C++ console game (2020). Only loaded when `cmd` is typed in the ngxos terminal; runs entirely in the browser.

- `engine.ts` the game (texts, typos, numbers, order, typewriter pace, quirks kept on purpose, e.g. `setdidRegenRes` never changes anything, Player 2 uses `getline`, float dodge/crit maths, Windows `rand()`).
- `screen.ts` mini Windows-console (cursor, `\b` overwrite, cls). `session.ts` browser glue.
- `verify/` differential test: compile the original with `shim.h` (virtual clock, MSVC rand, markers for sleeps/cls) and compare normalized output (text + sleeps + cls) with `engine.ts` for the same stdin.
  `g++ -w -std=c++17 -I. -include shim.h game.cpp -o game_shim` (game.cpp = original with `void main` -> `int main`; empty `conio.h`), then `python3 cmp.py 8` (ALT=1 for turn-aligned input). Needs bun.

Deliberate differences: exit with Ctrl+C or `/quit` (and closing the terminal / power off); input echo happens on Enter; reduced motion prints text at once and skips the "who goes first" flicker; the console is as wide as the terminal window.
