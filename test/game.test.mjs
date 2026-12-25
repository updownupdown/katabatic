import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, longNight } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, flight, kiteForce, springOf, G, DT } from '../src/sim.js';
import { RELICS, HOW } from '../src/relics.js';
import { makeBot, strewLights } from '../src/bot.js';
import { makeInput } from '../src/input.js';
import { MOVES, snowFor, showMove } from '../src/moves.js';

const EXPERT = { lag: 0.1, wob: 0.05, time: 0.03, miss: 0, blur: 1 };
const ride = (course, p, seed = 1, fix, opt = {}) => { const s = makeSim(course, opt), b = makeBot(s, p, seed); while (!s.done && s.t < 500) { const c = b(DT); if (fix != null) c.kite = fix; s.step(DT, c); s.events.length = 0; } return s; };

for (const def of LEVELS) {
  const course = strewLights(buildCourse(def));
  test(`${def.id}: a careful rider gets home with rope to spare`, () => { const s = ride(course); assert.ok(s.won); assert.ok(s.falls <= 1 && s.ropes >= (def.bare ? 1 : 2), `ropes ${s.ropes}, falls ${s.falls}`); });
  test(`${def.id}: mixing low and high beats either alone`, () => {
    const cost = fix => { let t = 0; for (const k of [1, 2, 3]) { const s = ride(course, EXPERT, k, fix, { ropes: 99 }); t += s.t + 6 * (s.falls + s.crashes) + (s.won ? 0 : 200); } return t / 3; };
    const free = cost(), low = cost(0.15), high = cost(1.05); assert.ok(free < low && free < high, `free ${free.toFixed(0)}, low ${low.toFixed(0)}, high ${high.toFixed(0)}`);
  });
  if (def.id !== 'first-light') test(`${def.id}: doing nothing at all ends badly`, () => { const s = makeSim(course), c = { kite: null, hold: false, lean: 0, loop: 0 }; while (!s.done && s.t < 400) { s.step(DT, c); s.events.length = 0; } assert.ok(!s.won, 'no input still got home'); assert.ok(s.done, 'stuck'); });
}
test('kite high lifts, kite low pulls, and speed makes lift', () => { const up = (a, v) => kiteForce(a, v).up, fwd = (a, v) => kiteForce(a, v).fwd; assert.ok(up(1.25, 30) > 8 * up(0.2, 30)); assert.ok(fwd(0.2, 30) > 5 * fwd(1.25, 30)); assert.ok(up(1.25, 33) > 1.6 * up(1.25, 20)); assert.ok(up(1.3, 33) > G && up(1.3, 24) < G, 'fast carries you, slow does not'); });
test('the dotted path tells the truth', () => {
  const course = buildCourse(LEVELS[0]), s = makeSim(course), b = makeBot(s); let checked = 0, wrong = 0;
  while (!s.done && checked < 12) { const c = b(DT); if (!s.ground && s.air > 0.3 && s.air < 0.31) { const way = [], p = flight(course, s.x, s.y, s.vx, s.vy, s.want, s.K, way, s.th); if (p.t > 0.7) { const x0 = s.x, hold = { kite: s.want, hold: false, lean: 0, loop: 0 }; while (!s.ground && !s.lost) s.step(DT, hold); if (Math.abs(s.x - p.x) >= 9 && Math.abs(s.x - p.x) > 0.08 * (p.x - x0)) { let near = 9; for (let i = 0; i < way.length; i += 2) if (way[i] > x0 + 15 && way[i] < p.x - 12) near = Math.min(near, way[i + 1] - course.land(way[i])); if (near > 1.6) wrong++; } checked++; } } s.step(DT, c); s.events.length = 0; }
  assert.ok(checked > 5 && wrong < 2, `${wrong} of ${checked} wrong`);   // a path that only just clears a crest or an edge may go either way, so those don't count
});
test('the long night builds quickly and ends for everyone', () => { const t = performance.now(), c = strewLights(buildCourse(longNight(20811))); assert.ok(performance.now() - t < 5000); const s = ride(c, EXPERT); assert.ok(!s.won && s.x > 1500, `${s.x}`); });
test('putting the kite thumb down never moves the kite', () => { const i = makeInput(); i.follow(() => 0.9); i.down(1, 700, 300, 888); assert.equal(i.read(0.016).kite, 0.9); i.move(1, 700, 280); assert.ok(i.read(0.016).kite > 0.9); });
test('sliding the left thumb leans, and turning back bites at once', () => { const i = makeInput(); i.down(1, 200, 300, 888); assert.equal(i.read(0.016).lean, 0); i.move(1, 320, 300); assert.equal(i.read(0.016).lean, 1); i.move(1, 290, 300); assert.ok(i.read(0.016).lean < 0.75); i.up(1); assert.equal(i.read(0.016).hold, false); });
/** The same stretch of hills with the kite held low, or swung up at the first crest. */
const overHill = th => { const c = buildCourse({ seed: 4, grade: 0.05, phrases: [['rest', 120], ['hills', 3], ['rest', 100]] }), s = makeSim(c), x = c.lips[0].x + 5; s.x = x - 13; s.y = c.land(s.x); s.vx = 32; s.th = 0.12; let from = 0, far = 0, peak = 0; while (s.t < 8) { s.step(DT, { kite: th, hold: false, lean: 0, loop: 0 }); if (!s.ground) { from ||= s.x; far = s.x - from; peak = Math.max(peak, s.y - c.land(s.x)); } else if (far > 5) break; } return { far, peak, v: Math.hypot(s.vx, s.vy) }; };
test('high floats over a hill, low hugs it and comes out far faster', () => { const lo = overHill(0.12), hi = overHill(1.32); assert.ok(hi.far > 1.7 * lo.far && hi.peak > 3 * lo.peak, `far ${hi.far} ${lo.far}, peak ${hi.peak} ${lo.peak}`); assert.ok(lo.v > 1.5 * hi.v, `speed ${lo.v} ${hi.v}`); });
test('speed never jumps, except in a crash', () => {
  const c = strewLights(buildCourse(LEVELS[2])), s = makeSim(c), b = makeBot(s, EXPERT, 2); let v = s.vx, worst = 0;
  while (!s.done && s.t < 200) { const was = s.ground; s.step(DT, b(DT)); const n = s.vx, odd = s.events.some(e => ['crash', 'fall', 'water', 'back', 'snag', 'clip'].includes(e.type)); s.events.length = 0; if (!odd && !s.lost && was === s.ground) worst = Math.max(worst, Math.abs(n - v)); v = n; }
  assert.ok(worst < 0.9, `${worst.toFixed(2)} m/s in one step`);
});
test('every move in the guide works as shown', () => { for (const m of MOVES) { const s = makeSim(snowFor(m), { ropes: 99, flow: 0.45 }), r = showMove(m, s), mem = {}; let n = 0; while (!r.over()) { s.step(DT, r()); for (const e of s.events) if (m.ok(s, e, mem, 0)) n++; s.events.length = 0; if (m.ok(s, null, mem, DT)) n++; } assert.ok(n > 0 && !(s.lost > 0) && !s.crashes, m.id); } });
test('the guide moves its thumbs steadily', () => { for (const m of MOVES) { const s = makeSim(snowFor(m), { ropes: 99, flow: 0.45 }), r = showMove(m, s); let turns = 0, dir = 0, last = 0; while (!r.over()) { const c = r(DT), v = c.lean - last; if (Math.abs(v) > 0.002) { if (dir && Math.sign(v) !== dir) turns++; dir = Math.sign(v); } last = c.lean; s.step(DT, c); s.events.length = 0; } assert.ok(turns <= 4, `${m.id} changed direction ${turns} times`); } });
test('every crossing says where to lean, the way the ground goes', () => { for (const def of LEVELS) { const c = buildCourse(def); assert.ok(c.lean.some(z => z.dir > 0) && c.lean.some(z => z.dir < 0), def.id); for (const l of c.lips) if (l.kind === 'gap' || l.kind === 'deck') assert.ok(c.leanAt(l.x - 4) <= 0, `${def.id} ${l.x}`); } });

test('every crossing keeps three finds, and those in the air are on a flight a good rider can make', () => {
  for (const def of LEVELS) {
    const c = strewLights(buildCourse(def)); assert.equal(c.relics.length, 3, def.id); assert.equal(RELICS[def.id].length, 3);
    c.relics.forEach((r, j) => {
      assert.ok(Number.isFinite(r.x) && Number.isFinite(r.y), `${def.id} ${r.how}`); assert.ok(HOW[r.how]); if (r.how !== 'sky' && r.how !== 'far') return;
      const l = c.lips[c.wants[j].lip], hill = l.kind === 'hill', m = hill ? 0.02 : c.slope(l.x - 1); let best = 99;
      for (let v = 28; v < 42 && best > 2.6; v += 0.5) for (const a of [0.7, 0.9, 1.1, 1.3]) for (const L of [0.8, 1.2, 1.5]) { const p = []; flight(c, l.x, hill ? c.land(l.x) + 0.4 : c.land(l.x - 0.6), v, v * m + springOf(hill ? 1 : L, hill ? 0 : -0.9, 30) + (hill ? 0 : 1), a, undefined, p, 0.3, 8); for (let i = 0; i < p.length; i += 2) best = Math.min(best, Math.hypot(p[i] - r.x, p[i + 1] + 1.5 - r.y)); }
      assert.ok(best < 3, `${def.id} ${r.how} is ${best.toFixed(1)} m off the best flight`);
    });
  }
});

test('a streak makes you faster, and a stumble ends it', () => {
  const c = strewLights(buildCourse(LEVELS[0])), top = streak => { const s = makeSim(c); for (let i = 0; i < 120 * 5; i++) { s.streak = streak; s.step(1 / 120, { kite: 0.3, hold: false, lean: 0 }); if (s.x > 100) break; } return s.vx; };
  assert.ok(top(6) > top(0) + 1.5);
});
test('standing ice without a ramp always leaves room to land and look up first', () => {
  for (const def of LEVELS) { const c = buildCourse(def); for (const l of c.lips) if (l.kind === 'ice' && l.flat) { const from = Math.max(0, ...c.gaps.filter(g => g.far < l.x).map(g => g.far), ...c.drops.filter(d => d.x < l.x).map(d => d.x + 30)), b = c.ice.find(q => q.x > l.x); assert.ok(b.x - from > 85, `${def.id}: ${Math.round(b.x - from)} m`); } }
});
test('a rough landing costs more the rougher it is, and only the worst puts you down', () => {
  const c = buildCourse({ seed: 4, grade: 0, phrases: [['rest', 600]] }), drop = (vy, tilt = 0) => { const s = makeSim(c); s.x = 200; s.y = c.land(200) + 0.5; s.vx = 30; s.vy = -vy; s.ground = false; s.air = 1; s.pitch = tilt; while (s.t < 1.2) s.step(DT, { kite: 0.12, hold: false, lean: 0, loop: 0 }); return s; };
  const a = drop(12), b = drop(22), d = drop(28), e = drop(36); assert.ok(a.vx > b.vx && b.vx > d.vx && d.vx > e.vx, [a, b, d, e].map(s => s.vx.toFixed(1)).join(' ')); assert.ok(!d.crashes && e.crashes === 1);
  assert.ok(!drop(8, 1.0).crashes && drop(8, 1.0).vx < drop(8, 0.8).vx && drop(8, 2.4).crashes === 1, [0.8, 1, 2.4].map(q => drop(8, q).vx.toFixed(1)).join(" "));
});
test('a spin let go of near the end comes round, and is called out in the air', () => {
  const c = buildCourse({ seed: 4, grade: 0, phrases: [['rest', 600]] }), s = makeSim(c); s.x = 100; s.y = c.land(100) + 6; s.vx = 28; s.vy = 17; s.ground = false; s.air = 1; let called = 0, stop = false;
  while (!s.ground && s.t < 6) { if (Math.abs(s.turned) > 2.8) stop = true; s.step(DT, { kite: 0.3, hold: !stop, lean: stop ? 0 : -1, loop: 0 }); if (!s.ground && s.events.some(e => e.type === 'round')) called++; s.events.length = 0; }
  assert.equal(s.crashes, 0, JSON.stringify(s.woes)); assert.ok(Math.abs(s.pitch % (2 * Math.PI)) < 0.7 || Math.abs(s.pitch % (2 * Math.PI)) > 5.6, `pitch ${s.pitch}`); assert.equal(s.flips, 1); assert.ok(s.turned > 0 && s.pitch > 4 && called === 1, `pitch ${s.pitch.toFixed(1)}, turned ${s.turned.toFixed(1)}, called ${called}`);
});
test('a shelter says what it gives, truthfully, and every lost heart is announced', () => {
  for (const i of [1, 5]) { const def = LEVELS[i], c = strewLights(buildCourse(def)), s = makeSim(c), a = c.rests.find(r => r[0] > 150)[0]; s.ropes = 1; s.x = a + 15; s.y = c.land(s.x); let said = null; for (let k = 0; k < 120; k++) { s.step(DT, { kite: 0.3, hold: false, lean: 0, loop: 0 }); said ??= s.events.filter(e => e.type === 'shelter')[0]?.v ?? null; s.events.length = 0; } assert.equal(said, def.bare ? 0 : 1, def.id); assert.equal(s.ropes, def.bare ? 1 : 2); }
  const c = strewLights(buildCourse(LEVELS[3])), s = makeSim(c), b = makeBot(s, { lag: 0.33, wob: 0.19, time: 0.115, miss: 0.3, blur: 14 }, 5); let told = 0, lost = 0; while (!s.done && s.t < 300) { const n = s.ropes; s.step(DT, b(DT)); if (s.ropes < n) lost++; told += s.events.filter(e => e.type === 'heart').length; s.events.length = 0; } assert.ok(lost > 0 && told === lost, `${told} of ${lost}`);
});

test('the line on every card is the course you ride', async () => {
  const { readFileSync } = await import('node:fs'), { file, routeOf } = await import('../tools/routes.mjs'), { ROUTES } = await import('../src/routes.js');
  assert.equal(readFileSync(new URL('../src/routes.js', import.meta.url), 'utf8'), file(), 'run node tools/routes.mjs');
  for (const d of LEVELS) { const r = ROUTES[d.id], c = buildCourse(d); assert.deepEqual(r, routeOf(d)); assert.equal(r.rests.length, c.rests.filter(q => q[0] > 150 && q[0] < c.len - 220).length); assert.ok(r.wide.every(([a, b]) => a > 0 && b < 1 && c.gapAt((a + b) / 2 * c.len)), d.id); }
});

test('the kite catches at most once on one long ramp', () => {
  for (const def of LEVELS) { const co = strewLights(buildCourse(def)), first = co.decks.filter((d, i, a) => d.kind !== 'arch' && (!i || a[i - 1].run !== d.run)); for (const d of first) { const end = Math.max(...co.decks.filter(q => q.run === d.run).map(q => q.x1)), s = makeSim(co, { from: d.x0 - 3, ropes: 99 }); let n = 0; for (let k = 0; k < 4000 && s.x < end && !s.lost; k++) { s.step(DT, { kite: 1.1, hold: false, lean: 0 }); n += s.events.filter(e => e.type === 'snag').length; s.events.length = 0; } assert.ok(n <= 1, `${def.id}: ${n} times`); } }
});

test('black ice holds, however slowly and heavily you cross it', () => {
  for (const def of LEVELS) { const co = strewLights(buildCourse(def)); for (const [a, b] of co.black) { const s = makeSim(co, { from: a - 4, ropes: 99 }); s.vx = 6; for (let k = 0; k < 6000 && s.x < b; k++) { s.step(DT, { kite: 0.75, hold: true, lean: -1 }); assert.ok(!s.lost || s.how === 'swept', `${def.id} at ${a}`); s.events.length = 0; } } }
});
