// node tools/tour.mjs [width] : walks the menus by touch: the guide, practising every move, a paused ride and a lost one
import { openGame, thumbs } from './play.mjs'; import { PEOPLE } from './riders.mjs';
const w = +process.argv[2] || 560, g = await openGame({ w, h: 400, dpr: 1.5 }), { MOVES } = await import('../src/moves.js'), { makeBot } = await import('../src/bot.js'), shots = [], snap = n => { g.shot(`t${w}-${n}`); shots.push(`shots/t${w}-${n}.png`); };
const say = (n, ok) => console.log(ok ? 'ok ' : 'BAD', n);
g.frames(40); snap('title'); g.tap('crossings'); g.frames(40); snap('crossings'); g.tap('kites'); g.frames(40); snap('kites'); g.tap('settings'); g.frames(40); snap('settings'); g.tap('set:music'); say('music switch', g.K.save.d.set.music === false); g.tap('moves'); g.frames(260); snap('moves');
// every move can be practised, and doing it as shown counts
for (let i = 0; i < MOVES.length; i++) {
  let n = 0; while (!g.s.hits.some(h => h.id === 'move:' + i && h.y < 340 && h.y > 0) && n++ < 9) { g.touch('down', 5, 110, 300); for (let k = 0; k < 8; k++) { g.frames(1); g.touch('move', 5, 110, 300 - k * 20); } g.touch('up', 5, 110, 160); g.frames(30); }
  g.tap('move:' + i); g.frames(30); g.tap('try'); const s = g.s, m = MOVES[i], mem = {}, ctl = { kite: 0.4, hold: false, lean: 0, loop: 0 }; let ry = 230, hold = false, f = 0;
  g.frames(20); g.touch('down', 2, w * 0.85, ry);
  while (g.s.coach.n < m.need && f++ < 60 * 75 && g.s.screen === 'ride' && !g.s.sim.done) {
    const S = g.s.sim, l = S.course.lips.find(q => q.x > S.x - 1); if (S.ground && S.air === 0 && mem.last !== l) { mem.last = l; }
    if (S.ground && mem.was === false) for (const k of ['up', 'go', 'x']) delete mem[k]; mem.was = S.ground;
    const o = m.ride(S, l ? l.x - S.x : 999, mem); ry -= clampd((o.kite - g.s.input.target) * 73 * 0.7); g.touch('move', 2, w * 0.85, ry); if (o.loop) { for (let q = 1; q < 5; q++) { g.touch('move', 2, w * 0.85 + q * 14, ry); g.frames(1); } g.touch('move', 2, w * 0.85, ry); }
    if (o.hold && !hold) { g.touch('down', 1, 90, 270); hold = true; } else if (!o.hold && hold) { g.touch('up', 1, 90, 270); hold = false; } if (hold) g.touch('move', 1, 90 + (o.lean ? Math.sign(o.lean) * (9 + 44 * Math.abs(o.lean)) : 0), 270); g.frames(1);
  }
  say(`practise ${m.id}: ${g.s.coach.n} of ${m.need} after ${(f / 60).toFixed(0)} s`, g.s.coach.n >= m.need); if (i === 3) snap('practice');
  g.touch('up', 1, 90, 270); g.touch('up', 2, w * 0.85, ry); g.tap('pause'); g.frames(5); if (i === 3) snap('practice-pause'); g.tap('leave'); g.frames(5); say('back in the guide', g.s.screen === 'moves');
}
g.tap('back'); say('title', g.s.screen === 'title'); g.tap('play'); g.frames(200); const x = g.s.sim.x; g.tap('pause'); g.tap('moves'); g.frames(50); g.tap('try'); g.frames(80); g.tap('pause'); g.tap('leave'); g.tap('back'); say('the paused ride is still there', g.s.paused && Math.abs(g.s.sim.x - x) < 12); snap('pause'); g.tap('resume');
let f = 0; while (g.s.screen === 'ride' && f++ < 60 * 240) g.frames(1); say(`left alone it ends after ${(f / 60).toFixed(0)} s at ${g.s.sim.x.toFixed(0)} m`, g.s.screen === 'result'); g.frames(100); snap('lost'); say(`lost with a tip: ${g.s.result?.tip?.text}`, !!g.s.result?.tip); if (g.s.hits.some(h => h.id === 'learn')) g.tap('learn'); g.frames(30); say('tip opens its move', g.s.screen === 'moves');
function clampd(v) { return Math.max(-14, Math.min(14, v)); }
console.log(shots.join(' '));
