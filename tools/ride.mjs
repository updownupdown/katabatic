// node tools/ride.mjs <crossing number> [rider] [seed] : rides one crossing through the real game by touch, and reports. Add "shots" to save each lesson.
import { openGame, thumbs } from './play.mjs';
import { PEOPLE } from './riders.mjs';
const [n = 1, who = 'practised', seed = 1, shots] = process.argv.slice(2);
const { LEVELS } = await import('../src/levels.js'), { makeBot } = await import('../src/bot.js');
const g = await openGame({ search: `?go=${n}`, dpr: shots ? 1.2 : 0.4, store: { 'katabatic.v2': JSON.stringify({ learned: +n > 1 ? Object.fromEntries('low high jump turn under gap thin tuck dig loop'.split(' ').map(k => [k, 1])) : {} }) } });
g.frames(2); const t = thumbs(g, makeBot, PEOPLE[who], +seed), seen = {}; let wait = 0, pend = '', wide = 0;
const f = g.frames(60 * 200, () => { const s = g.s; if (!s.sim.done) t(); wide = Math.max(wide, s.view.span); const k = s.coach.text; if (k && !seen[k]) { seen[k] = 1; wait = 10; pend = k; } if (wait && !--wait) { if (shots) g.shot(`lesson-${Object.keys(seen).length}`); console.log(`  ${s.sim.t.toFixed(0)}s ${s.sim.x.toFixed(0)}m: ${pend}`); } return s.screen === 'ride'; });
g.frames(110); const s = g.s.sim, r = g.s.result; if (shots) g.shot('ui-result');
console.log(`${s.course.def.name}: ${r.title}, ${r.goals.map(q => q[1]).join(' / ')}; ${(f / 60).toFixed(0)}s, falls ${s.falls}, crashes ${s.crashes}, ledges ${s.ledges}, snags ${s.snags}, clean ${s.clean}, ropes ${s.ropes}, widest view ${wide.toFixed(0)} m, learned ${Object.keys(g.K.save.d.learned).join(' ')}`);
