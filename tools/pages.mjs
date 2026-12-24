// node tools/pages.mjs [width] : every page as it looks after a few evenings of play
import { openGame } from './play.mjs';
const w = +process.argv[2] || 888, f = [1, 1, 1], store = { 'katabatic.v2': JSON.stringify({ laid: 6, best: { 'first-light': { t: 151, flags: [1, 1, 1], flow: 0.8, lights: 0.6 }, moonrise: { t: 163, flags: [1, 1, 0] }, 'green-road': { t: 201, flags: [1, 0, 0] } }, finds: { 'first-light': [1, 1], moonrise: [0, 1, 1], 'green-road': [1, 1, 1] }, moves: { fast: 1, float: 1, jump: 1 }, learned: { low: 1, high: 1 } }) };
const g = await openGame({ w, h: 400, dpr: 1, store }), S = [], snap = n => { g.shot(`p${w}-${n}`); S.push(`shots/p${w}-${n}.png`); };
g.frames(60); snap('title'); for (const p of ['crossings', 'moves', 'kites', 'finds', 'settings']) { g.tap(p); g.frames(60); snap(p); } g.tap('back'); g.tap('play'); g.frames(220); snap('ride'); g.tap('pause'); g.frames(30); snap('pause'); g.tap('leave'); console.log(S.join(' '));
