import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, longNight } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, flight, liftAt, thrustAt, DT } from '../src/sim.js';
import { makeBot, strewLights } from '../src/bot.js';
import { makeInput } from '../src/input.js';

const EXPERT = { lag: 0.1, wob: 0.05, time: 0.03, miss: 0, blur: 1 };
const ride = (course, p, seed = 1, fix, opt = {}) => { const s = makeSim(course, opt), b = makeBot(s, p, seed); while (!s.done && s.t < 500) { const c = b(DT); if (fix != null) c.kite = fix; s.step(DT, c); s.events.length = 0; } return s; };

for (const def of LEVELS) {
  const course = strewLights(buildCourse(def));
  test(`${def.id}: a careful rider gets home with rope to spare`, () => { const s = ride(course); assert.ok(s.won); assert.ok(s.falls <= 1 && s.ropes >= 2, `falls ${s.falls}`); });
  test(`${def.id}: mixing low and high beats either alone`, () => {
    const cost = fix => { let t = 0; for (const k of [1, 2, 3]) { const s = ride(course, EXPERT, k, fix, { ropes: 99 }); t += s.t + 6 * (s.falls + s.crashes) + (s.won ? 0 : 200); } return t / 3; };
    const free = cost(), low = cost(0.15), high = cost(1.05); assert.ok(free < low && free < high, `free ${free.toFixed(0)}, low ${low.toFixed(0)}, high ${high.toFixed(0)}`);
  });
  if (def.id !== 'first-light') test(`${def.id}: doing nothing at all ends badly`, () => { const s = makeSim(course), c = { kite: null, hold: false, lean: 0, loop: 0 }; while (!s.done && s.t < 400) { s.step(DT, c); s.events.length = 0; } assert.ok(!s.won, 'no input still got home'); assert.ok(s.done, 'stuck'); });
}
test('kite high lifts, kite low pulls, and speed makes lift', () => { assert.ok(liftAt(1.2, 30) > 5 * liftAt(0.2, 30)); assert.ok(thrustAt(0.2, 30) > 2 * thrustAt(1.2, 30)); assert.ok(liftAt(1, 32) > 1.5 * liftAt(1, 20)); });
test('the dotted path tells the truth', () => {
  const course = buildCourse(LEVELS[0]), s = makeSim(course), b = makeBot(s); let checked = 0;
  while (!s.done && checked < 6) { const c = b(DT); if (!s.ground && s.air > 0.3 && s.air < 0.31) { const p = flight(course, s.x, s.y, s.vx, s.vy, s.th, s.K); if (p.t > 0.7) { const hold = { kite: s.th, hold: false, lean: 0, loop: 0 }; while (!s.ground && !s.lost) s.step(DT, hold); assert.ok(Math.abs(s.x - p.x) < 9, `said ${p.x.toFixed(0)}, landed ${s.x.toFixed(0)}`); checked++; } } s.step(DT, c); s.events.length = 0; }
  assert.ok(checked > 2);
});
test('the long night builds quickly and ends for everyone', () => { const t = performance.now(), c = strewLights(buildCourse(longNight(20811))); assert.ok(performance.now() - t < 5000); const s = ride(c, EXPERT); assert.ok(!s.won && s.x > 1500, `${s.x}`); });
test('putting the kite thumb down never moves the kite', () => { const i = makeInput(); i.follow(() => 0.9); i.down(1, 700, 300, 888); assert.equal(i.read(0.016).kite, 0.9); i.move(1, 700, 280); assert.ok(i.read(0.016).kite > 0.9); });
test('sliding the left thumb leans, and turning back bites at once', () => { const i = makeInput(); i.down(1, 200, 300, 888); assert.equal(i.read(0.016).lean, 0); i.move(1, 320, 300); assert.equal(i.read(0.016).lean, 1); i.move(1, 290, 300); assert.ok(i.read(0.016).lean < 0.75); i.up(1); assert.equal(i.read(0.016).hold, false); });
