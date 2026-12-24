// node tools/menus.mjs [width] [out] : every menu of the real game on one sheet, for a phone that is 400 units high
import { openGame } from './play.mjs';
const w = +process.argv[2] || 888, g = await openGame({ w, h: 400, dpr: 1.5, store: { 'katabatic.v2': JSON.stringify({ best: { 'first-light': { t: 83, flow: 0.6, lights: 0.5, flags: [true, true, false] }, moonrise: { t: 95, flow: 0.4, lights: 0.5, flags: [true, false, false] } } }) } });
const names = [], snap = n => { g.frames(60); g.shot(`m${w}-${n}`); names.push(n); };
snap('title');
for (const s of ['crossings', 'moves', 'kites', 'settings']) { if (!g.s.hits.some(h => h.id === s)) continue; g.tap(s); snap(s); g.tap('back'); }
g.tap('play'); g.frames(200); if (g.s.hits.some(h => h.id === 'pause')) { g.tap('pause'); snap('pause'); }
if (g.s.hits.some(h => h.id === 'moves')) { g.tap('moves'); snap('pausemoves'); g.tap('back'); }
g.tap('resume'); g.frames(10); g.s.sim.done = true; g.s.sim.won = true; g.s.sim.t = 88; g.frames(220); snap('result');
console.log(names.map(n => `shots/m${w}-${n}.png`).join(' '));
