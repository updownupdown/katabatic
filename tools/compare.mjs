// node tools/compare.mjs [src folder] : the same ground with the kite held low, half way and high, in numbers.
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const dir = pathToFileURL(resolve(process.argv[2] || 'src') + '/').href;
const { buildCourse } = await import(dir + 'course.js'), { makeSim, DT } = await import(dir + 'sim.js');
const kmh = v => Math.round(v * 3.6), f = (v, n = 1) => v.toFixed(n), rows = [['low', 0.12], ['half', 0.75], ['high', 1.32]];
const make = (phrases, grade = 0.05) => buildCourse({ seed: 4, grade, phrases });
const run = (course, th, opt = {}) => {
  const s = makeSim(course, { ropes: 99, flow: 0.4 }); s.th = th; if (opt.v) { s.vx = opt.v; } if (opt.x) { s.x = opt.x; s.y = course.land(opt.x); }
  let air = 0, peak = 0, n = 0, up = 0; const at = [];
  while (!s.done && s.t < (opt.t || 60) && s.x < (opt.to || 1e9)) { s.step(DT, { kite: opt.kite ? opt.kite(s) : th, hold: opt.hold ? opt.hold(s) : false, lean: 0, loop: 0 }); s.events.length = 0; n++; if (!s.ground) air++; up += s.lift; peak = Math.max(peak, s.y - course.land(s.x)); at.push(s.vx); if (opt.stop?.(s)) break; }
  return { s, air: air * DT, share: air / n, peak, at, v: Math.hypot(s.vx, s.vy), lift: up / n };
};
const even = make([['rest', 300], ['rest', 300], ['rest', 300], ['rest', 300]]);
console.log('Even ground, from 54 km/h:       speed after 2 s | 4 s | 12 s, weight held up at that speed');
for (const [n, th] of rows) { const r = run(even, th, { t: 12, v: 15 }); console.log(`  ${n.padEnd(5)} ${kmh(r.at[240])} | ${kmh(r.at[480])} | ${kmh(r.at[r.at.length - 1])} km/h, ${Math.round(r.s.lift / 25 * 100)}%`); }
console.log('Kite moved at 115 km/h:          speed 1 s | 2 s | 4 s later, time off the snow, highest');
for (const [n, th] of rows) { const r = run(even, 0.4, { t: 4, v: 32, kite: () => th }); console.log(`  ${n.padEnd(5)} ${kmh(r.at[120])} | ${kmh(r.at[240])} | ${kmh(r.at[r.at.length - 1])} km/h, ${f(r.air)} s, ${f(r.peak)} m`); }
const hills = make([['rest', 120], ['hills', 3], ['rest', 100]]), h0 = hills.lips[0].x - 45, h1 = hills.lips[2].x + 70;
console.log('Three hills, in at 108 km/h:     time taken, speed out, time off the snow, highest');
for (const [n, th] of rows) { const r = run(hills, th, { v: 30, x: h0, to: h1 }); console.log(`  ${n.padEnd(5)} ${f(r.s.t)} s, ${kmh(r.v)} km/h, ${f(r.air)} s (${Math.round(r.share * 100)}%), ${f(r.peak)} m`); }
console.log('Over the top of a hill, kite set 0.4 s before: off the snow for, distance, highest above the snow, speed on landing');
const crest = hills.lips[0].x + 5;
for (const v of [28, 34]) for (const [n, th] of rows) { let x0 = 0, x1 = 0, up = 0; const r = run(hills, 0.12, { v, x: crest - v * 0.4, t: 9, kite: () => th, stop: s => { if (!s.ground) { x0 ||= s.x; x1 = s.x; up = s.air; } else if (x0 && s.x > x1 && up > 0.4) return true; } }); console.log(`  ${kmh(v)} km/h ${n.padEnd(5)} ${f(up)} s, ${f(x1 - x0, 0)} m, ${f(r.peak)} m, ${kmh(r.v)} km/h`); }
const jump = make([['rest', 120], ['gap', 'XL'], ['rest', 200]]), lip = jump.lips[0].x;
// a long way down after the lip, so only the flight itself counts
console.log('The same jump at 108 km/h:       distance, time in the air, highest above the edge, speed at the end');
for (const [n, th] of [...rows, ['low, then swung up', -1]]) {
  let top = 0, t = 0, end = null; const y0 = jump.land(lip - 0.6), r = run(jump, th < 0 ? 0.12 : th, { v: 30, x: lip - 16, t: 9, kite: s => th < 0 ? (s.x > lip - 6 ? 1.32 : 0.12) : th, hold: s => s.x < lip - 1.2, stop: s => { if (s.x > lip) { top = Math.max(top, s.y - y0); if (s.y < y0 && !end) { end = [s.x - lip, s.air, s.vx]; return true; } } if (s.ground && s.x > lip + 20) { end = [s.x - lip, 0, s.vx]; return true; } } });
  console.log(`  ${n.padEnd(5)} ${end ? `${f(end[0], 0)} m, ${f(end[1])} s, ${f(top)} m, ${kmh(end[2])} km/h` : 'none'}`);
}
