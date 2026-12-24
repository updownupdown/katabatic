// Riders of different skill take every crossing. Prints how it went.
import { LEVELS, longNight } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, DT } from '../src/sim.js';
import { makeBot, strewLights } from '../src/bot.js';
import { PEOPLE } from './riders.mjs';
const [what = 'all', who, seed] = process.argv.slice(2), list = what === 'night' ? [longNight(20811)] : what === 'all' ? LEVELS : LEVELS.filter((l, i) => l.id === what || +what === i + 1);
for (const def of list) {
  const t0 = performance.now(), course = strewLights(buildCourse(def)); console.log(`${def.id} (${Math.round(course.len)} m, ${course.lights.length} lights, light bot fell ${course.botFalls}, built in ${(performance.now() - t0).toFixed(0)} ms)`);
  for (const [name, p] of Object.entries(PEOPLE)) {
    if (who && who !== name) continue; const N = seed ? 1 : def.endless ? 4 : 10, a = {}, why = {}, add = (k, v) => { a[k] = (a[k] || 0) + v / N; };
    for (let k = 0; k < N; k++) {
      const s = makeSim(course, { kite: process.env.KITE }), b = makeBot(s, p, seed ? +seed : k + 1), log = [];
      while (!s.done && s.t < 900) { s.step(DT, b(DT)); for (const e of s.events) { if (['crash', 'fall', 'water', 'snag', 'ledge', 'clip', 'silk', 'land', 'heavy', 'sloppy', 'caught'].includes(e.type)) { const q = e.type + (e.type === 'crash' ? ':' + e.v : ''); why[q] = (why[q] || 0) + 1 / N; } if (seed && e.type !== 'light') log.push(`${e.x.toFixed(0)}:${e.type}${typeof e.v === 'number' ? ' ' + e.v.toFixed(0) : typeof e.v === 'string' ? ' ' + e.v : ''}`); } s.events.length = 0; }
      add('won', s.won); add('t', s.t); add('x', s.x); add('flow', s.flowTime / s.t); add('lights', s.lights / course.lights.length); add('ropes', s.ropes); add('v', s.x / s.t * 3.6); if (seed) console.log(log.join(' '));
    }
    console.log(`  ${name.padEnd(9)} home ${Math.round(a.won * 100)}% ${a.t.toFixed(0)}s ${a.x.toFixed(0)}m ${a.v.toFixed(0)}km/h flow ${(a.flow * 100).toFixed(0)}% lights ${(a.lights * 100).toFixed(0)}% ropes left ${a.ropes.toFixed(1)} | ${Object.entries(why).sort((q, r) => r[1] - q[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
  }
}
