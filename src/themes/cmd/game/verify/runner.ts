import { createGame } from '../engine.ts';
import { readFileSync } from 'fs';
const input = readFileSync(process.argv[2], 'utf8');
const T0 = Number(process.env.T0 ?? 1700000000); let vms = Number(process.env.VMS ?? 0);
let out = '';
let buf = input, pos = 0;
class EOF extends Error {}
const isws = (c: string) => c === ' ' || c === '\n' || c === '\t' || c === '\r' || c === '\v' || c === '\f';
const stdin = {
  async token() { while (pos < buf.length && isws(buf[pos])) pos++; if (pos >= buf.length) throw new EOF(); let s = pos; while (pos < buf.length && !isws(buf[pos])) pos++; return buf.slice(s, pos); },
  async getline() { if (pos >= buf.length) throw new EOF(); const i = buf.indexOf('\n', pos); if (i < 0) { const r = buf.slice(pos); pos = buf.length; return r; } const r = buf.slice(pos, i); pos = i + 1; return r; },
  async ignoreLine() { if (pos >= buf.length) throw new EOF(); const i = buf.indexOf('\n', pos); pos = i < 0 ? buf.length : i + 1; },
};
const g = createGame({
  write: (t) => { out += t; },
  sleep: async (ms) => { vms += ms; out += '\x01' + ms + '\x02'; },
  cls: () => { out += '\x03'; },
  time: () => T0 + Math.floor(vms / 1000),
  stdin,
});
try { await g.main(); } catch (e) { if (!(e instanceof EOF)) throw e; out += '<<EOF>>'; }
process.stdout.write(out);
