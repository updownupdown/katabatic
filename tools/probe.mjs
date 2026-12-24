// Runs every crossing with bots of different skill and prints what happened.
import { LEVELS } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, makeBot, strewLights, DT } from '../src/sim.js';
const only = process.argv[2];
for (const def of LEVELS) {
  if (only && def.id !== only) continue;
  const t0 = performance.now(), course = strewLights(buildCourse(def)), ms = performance.now() - t0;
  let maxRate = 0; for (let x = 0; x < course.len; x += 1) maxRate = Math.max(maxRate, Math.abs(course.windA(x + 1) - course.windA(x)));
  console.log(`\n${def.id} ${Math.round(course.len)} m, ${course.gaps.length} gaps, ${course.ice.length} ice, ${course.lights.length} lights, wind max ${(maxRate * 27).toFixed(2)} rad/s at 27 m/s, built in ${ms.toFixed(0)} ms`);
  for (const skill of [1, 0.85, 0.6, 0.3, 0]) {
    const s = makeSim(course), bot = makeBot(s, skill), log = [];
    let n = 0, air = 0; while (!s.done && n++ < 120 * 600) { s.step(DT, bot(DT)); if (!s.ground) air++; for (const e of s.events) if (process.argv[3] && +process.argv[3] === skill && e.type !== 'light') log.push(`${e.x.toFixed(0)}:${e.type}${typeof e.v === 'number' ? ' ' + e.v.toFixed(1) : ''}`); s.events.length = 0; }
    console.log(`  skill ${skill}: ${s.won ? 'home' : 'LOST'} ${s.t.toFixed(0)}s avg ${(s.x / s.t * 3.6).toFixed(0)}km/h top ${(s.top * 3.6).toFixed(0)} air ${(air / n * 100).toFixed(0)}% flow ${(s.flowTime / s.t * 100).toFixed(0)}% wind ${(s.windTime / s.t * 100).toFixed(0)}% lights ${(s.lights / course.lights.length * 100).toFixed(0)}% falls ${s.falls}/${course.gaps.length} hits ${s.hits} silk ${s.silk} flips ${s.flips} tumbles ${s.tumbles} longest ${s.longest.toFixed(0)}`);
    if (log.length) console.log('   ', log.join(' '));
  }
}
