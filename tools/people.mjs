// Rides each crossing the way people do: late, wobbly, sometimes mistiming a jump. Prints how often each flag is won.
import { LEVELS, longNight } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, strewLights, DT } from '../src/sim.js';
import { rng, clamp } from '../src/util.js';
export const PEOPLE = { newcomer: { lag: 0.34, wob: 0.24, time: 0.16, miss: 0.35 }, casual: { lag: 0.26, wob: 0.15, time: 0.1, miss: 0.12 }, practised: { dive: 1, lag: 0.18, wob: 0.08, time: 0.06, miss: 0.03 }, expert: { dive: 1, lag: 0.1, wob: 0.04, time: 0.03, miss: 0 } };
export function person(sim, p, seed) {
  const R = rng(seed), g = () => (R() + R() + R() - 1.5) * 1.15, { course } = sim, c = { kite: 0.6, hold: false, flip: 0, loop: 0 }, seen = [];
  let lipI = -1, start = 0.6, rel = 0.05, miss = false, n = 0, nx = 0, ny = 0;
  return () => {
    n++; c.flip = c.loop = 0;
    if (n % 12 === 0) { nx = nx * 0.86 + g() * 0.5 * p.wob; }
    ny += (nx - ny) * 0.06;
    seen.push(course.windA(sim.x + 1.5)); const want = seen[Math.max(0, seen.length - 1 - Math.round(p.lag * 120))] + ny * 1.6;
    c.kite += clamp((want - c.kite) * 0.12, -0.035, 0.035);
    const v = sim.vx, i = course.lips.findIndex(l => l.x > sim.x - 3), l = course.lips[i];
    if (i !== lipI && l) { lipI = i; start = 0.62 + g() * p.time * 2; rel = 0.07 + g() * p.time; miss = R() < p.miss; }
    const d = l ? l.x - sim.x : 999;
    c.hold = sim.ground && l && !miss && d < v * start + 2 && d > v * rel;
    if (p.dive && course.gapAt(sim.x)?.size === 'XL' && sim.pips >= 1 && sim.vy < -3) c.loop = 1;
    if (p.dive && !sim.ground && sim.air > 0.4 && sim.vy < 2) {
      // Coming down over a slope that is about to run out: drop onto it.
      const h = sim.y - course.land(sim.x), fall = (sim.vy + Math.sqrt(sim.vy * sim.vy + 32 * Math.max(0, h))) / 16;
      if (!course.gapAt(sim.x) && !course.gapAt(sim.x + v * 0.4) && course.slope(sim.x + v * 0.35) < -0.1 && course.slope(sim.x + v * fall) > -0.1) c.hold = true;
    }
    return c;
  };
}
if (process.argv[1].endsWith('people.mjs')) {
  const list = process.argv[2] === 'night' ? [longNight(20811)] : LEVELS;
  for (const def of list) {
    const t0 = performance.now(), course = strewLights(buildCourse(def)); console.log(`${def.id} (${Math.round(course.len)} m, built in ${(performance.now() - t0).toFixed(0)} ms)`);
    for (const [name, p] of Object.entries(PEOPLE)) {
      const N = def.endless ? 4 : 12, a = { won: 0, flow: 0, lights: 0, t: 0, falls: 0, hits: 0, f2: 0, f3: 0, x: 0, silk: 0, wind: 0 };
      for (let k = 0; k < N; k++) { const s = makeSim(course, { help: 0.42 }), b = person(s, p, k + 1); while (!s.done && s.t < 900) { s.step(DT, b()); s.events.length = 0; } const f = s.flowTime / s.t, l = s.lights / course.lights.length; a.won += s.won; a.flow += f; a.lights += l; a.t += s.t; a.falls += s.falls; a.hits += s.hits; a.f2 += s.won && f >= 0.6; a.f3 += s.won && l >= 0.75; a.x += s.x; a.silk += s.silk; a.wind += s.windTime / s.t; }
      const m = q => a[q] / N; console.log(`  ${name.padEnd(10)} home ${Math.round(m('won') * 100)}%  ${m('t').toFixed(0)}s ${def.endless ? m('x').toFixed(0) + ' m ' : ''} in wind ${(m('wind') * 100).toFixed(0)}% flow ${(m('flow') * 100).toFixed(0)}% lights ${(m('lights') * 100).toFixed(0)}%  falls ${m('falls').toFixed(1)}/${course.gaps.length} hits ${m('hits').toFixed(1)}/${course.ice.length} clean ${m('silk').toFixed(1)}  flags: flow ${Math.round(m('f2') * 100)}% lights ${Math.round(m('f3') * 100)}%`);
    }
  }
}
