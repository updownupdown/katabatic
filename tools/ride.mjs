// node tools/ride.mjs <crossing number> [lag] [wobble] : rides one crossing through the real game with touch, and reports.
import { openGame, thumbs } from './play.mjs';
const [n = 1, lag = 0.24, wob = 0.13] = process.argv.slice(2).map(Number);
const { LEVELS } = await import('../src/levels.js'), best = {}; for (const l of LEVELS.slice(0, n - 1)) best[l.id] = { t: 90, flow: 0, lights: 0, flags: [true, false, false] };
const g = await openGame({ dpr: 0.4, store: { 'katabatic.v1': JSON.stringify({ best, learned: n > 1 ? { kite: 1, jump: 1, gap: 1, roll: 1, dive: 1, loop: 1, flip: 1 } : {} }) } });
g.tap('play'); const t = thumbs(g, { lag, wob }); let fall = 0, wide = 0;
const f = g.frames(60 * 260, () => { t(); const s = g.s; wide = Math.max(wide, s.view.span); if (s.sim.falls > fall) { fall = s.sim.falls; } return s.screen === 'ride'; });
g.frames(60); const s = g.s.sim, r = g.s.result;
console.log(`${s.course.def.name}: ${r.title}, ${r.goals.map(q => q[1]).join(' / ')}; ${(f / 60).toFixed(0)}s, falls ${s.falls}/${s.course.gaps.length}, ice hit ${s.hits}/${s.course.ice.length}, clean ${s.silk}, widest view ${wide.toFixed(0)} m, learned ${Object.keys(g.K.save.d.learned).length}`);
