// node tools/fair.mjs <level> [riders] [seeds] : why rides go wrong, and by how little
import { LEVELS } from '../src/levels.js'; import { buildCourse } from '../src/course.js'; import { makeSim, DT } from '../src/sim.js'; import { makeBot, strewLights } from '../src/bot.js'; import { PEOPLE } from './riders.mjs';
const [l = 1, who = 'practised,casual', N = 14] = process.argv.slice(2), def = LEVELS[l - 1], co = strewLights(buildCourse(def)), T = {}, add = (k, v = 1) => { T[k] = (T[k] || 0) + v; }, near = { fall: [], tumble: [], hard: [] }; let rides = 0, home = 0, time = 0;
for (const name of who.split(',')) for (let k = 1; k <= +N; k++) {
  const s = makeSim(co, {}), b = makeBot(s, PEOPLE[name], k * 7 + 1); let backAt = -1e9, from = 0, lastGap = null, pre = null; rides++;
  while (!s.done && s.t < 900) { const q = { x: s.x, y: s.y, vx: s.vx, vy: s.vy, pitch: s.pitch, air: s.air, v: Math.hypot(s.vx, s.vy) }; s.step(DT, b(DT));
    for (const e of s.events) { const x = q.x, g = co.gaps.findLast(z => z.lip < x + 3);
      if (e.type === 'back') { backAt = s.t; from = s.x; }
      if (e.type === 'fall') { const short = g.wall - x, low = co.land(g.wall + 0.2) - q.y; add('fall ' + g.size); near.fall.push([g.size, +short.toFixed(1), +low.toFixed(1), Math.round(q.vx)]); if (lastGap === g) add('fell again at the same chasm'); lastGap = g; if (s.t - backAt < 6) add('fell within 6 s of coming back'); }
      if (e.type === 'crash') { add('crash ' + e.v); if (e.v === 'tumble' || e.v === 'hard') { const m = Math.atan(co.slope(s.x)), off = Math.abs(((m - q.pitch + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI), hit = (q.vx * Math.tan(m) - q.vy) * Math.cos(m); near[e.v].push([+off.toFixed(2), +hit.toFixed(1), +q.air.toFixed(1)]); } if (s.t - backAt < 6) add('crash within 6 s of coming back'); }
      if (['water', 'swept', 'snag', 'sloppy', 'heavy', 'clip', 'ledge', 'silk', 'land', 'caught'].includes(e.type)) add(e.type);
    } s.events.length = 0; }
  home += s.won; time += s.t;
}
console.log(`${def.id}: home ${Math.round(home / rides * 100)}%, ${Math.round(time / rides)} s\n  per ride: ${Object.entries(T).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / rides).toFixed(2)}`).join(', ')}`);
const f = near.fall; if (f.length) console.log(`  falls ${f.length}: short of the wall by <3 m ${f.filter(q => q[1] < 3).length}, and only just too low (<4.5 m under) ${f.filter(q => q[1] < 3 && q[2] < 4.5).length}`); if (near.tumble.length) console.log('  tumbles, angle off:', near.tumble.map(q => q[0]).sort().join(' ')); if (near.hard.length) console.log('  hard, speed into the snow:', near.hard.map(q => q[1]).sort((a, b) => a - b).join(' '));
