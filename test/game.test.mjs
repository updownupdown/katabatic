import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, longNight } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, makeBot, strewLights, DT } from '../src/sim.js';
import { makeInput } from '../src/input.js';

const ride = (course, skill, limit = 400) => { const s = makeSim(course), b = makeBot(s, skill); while (!s.done && s.t < limit) { s.step(DT, b(DT)); s.events.length = 0; } return s; };

for (const def of LEVELS) {
  const course = strewLights(buildCourse(def));
  test(`${def.id}: a good run clears every chasm and touches no ice`, () => { const s = ride(course, 1); assert.ok(s.won); assert.equal(s.falls, 0); assert.equal(s.hits, 0); });
  test(`${def.id}: falling into everything still gets you home`, () => {
    const s = makeSim(course, { help: 0 }), ctl = { kite: 0.6, hold: false, flip: 0, loop: 0 };
    let slowest = 99; while (!s.done && s.t < 400) { s.step(DT, ctl); s.events.length = 0; slowest = Math.min(slowest, Math.hypot(s.vx, s.vy)); }
    if (!def.storm) assert.ok(s.won, `stopped at ${s.x}`); assert.ok(slowest >= 4.9, `nearly stopped: ${slowest}`);
  });
  test(`${def.id}: the wind only ever turns gently`, () => {
    let most = 0; for (let x = 0; x < course.len; x++) most = Math.max(most, Math.abs(course.windA(x + 1) - course.windA(x)));
    assert.ok(most * 27 < 0.8, `${(most * 27).toFixed(2)} radians a second at 27 m/s`);
  });
}
test('the long night builds quickly and is a real challenge', () => {
  const t = performance.now(), c = strewLights(buildCourse(longNight(20811))); assert.ok(performance.now() - t < 4000);
  const good = ride(c, 0.85, 600), poor = ride(c, 0.3, 600); assert.ok(good.x > 1500, `good ${good.x}`); assert.ok(poor.x > 500 && poor.x < good.x, `poor ${poor.x}`);
});
test('putting the kite thumb down never moves the kite', () => {
  const i = makeInput(); i.follow(() => 0.9); i.down(1, 700, 300, 888); assert.equal(i.read(0.016, false).kite, 0.9);
  i.move(1, 700, 280); assert.ok(i.read(0.016, false).kite > 0.9);
});
test('a sideways swipe in the air is a flip, not a dive', () => {
  const i = makeInput(); i.follow(() => 0.6); i.down(1, 200, 300, 888); i.move(1, 170, 302); const c = i.read(0.016, true); assert.equal(c.flip, -1); assert.equal(c.hold, false);
});
