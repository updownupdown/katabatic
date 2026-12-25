import test from 'node:test';
import assert from 'node:assert/strict';
import { openGame } from '../tools/play.mjs';
import { LEVELS } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, DT } from '../src/sim.js';
import { makeRecorder, unpack } from '../src/ghost.js';
import { makeBot, strewLights } from '../src/bot.js';

/** End the ride now, `at` metres along. */
const end = (g, at, won) => { const s = g.s.sim; s.x = at; s.y = s.course.land(at); s.done = true; s.won = !!won; g.frames(140); assert.equal(g.s.screen, 'result'); };

test('the game never leaves full screen by itself, and asks for it back on the next tap', async () => {
  const g = await openGame({ w: 915, h: 412, dpr: 1 }); g.frames(5); assert.equal(g.full, false); g.tap('play'); g.frames(30); assert.equal(g.full, true);
  g.tap('pause'); g.frames(5); g.tap('leave'); g.frames(20); assert.equal(g.s.screen, 'crossings'); assert.equal(g.full, true); assert.equal(g.exits, 0);
  g.tap('go:1'); g.frames(60); end(g, 900); assert.equal(g.full, true); g.frames(60); g.tap('leave'); g.frames(10); g.tap('moves'); g.frames(10); g.tap('back'); g.frames(10); assert.equal(g.s.screen, 'title'); assert.equal(g.full, true); assert.equal(g.exits, 0);
  document.fullscreenElement = null; g.tap('kites'); assert.equal(g.full, true, 'back in full screen after one tap');
  assert.ok(g.steps <= 2, 'one step of history, however many rides');
});

test('the back gesture pauses a ride and closes a page, and nothing freezes', async () => {
  const g = await openGame({ w: 915, h: 412, dpr: 1 }); g.frames(5); const alive = () => { g.frames(40); assert.ok(g.s.flat && g.K.back.moving, 'the landscape still moves'); g.tap('kites'); assert.equal(g.s.screen, 'kites', 'and the page still answers'); g.tap('back'); };
  for (const full of [true, false]) {
    g.tap('play'); g.frames(40); if (!full) document.fullscreenElement = null; g.back(); g.frames(5); assert.equal(g.s.screen, 'ride'); assert.equal(g.s.paused, true);
    g.tap('leave'); g.frames(5); if (!full) document.fullscreenElement = null; g.back(); g.frames(5); assert.equal(g.s.screen, 'title'); alive();
    g.tap('play'); g.frames(40); end(g, 1200); if (!full) document.fullscreenElement = null; g.back(); g.frames(5); assert.equal(g.s.screen, 'title', 'from the result'); alive();
    g.tap('moves'); g.frames(5); if (!full) document.fullscreenElement = null; g.back(); g.frames(5); assert.equal(g.s.screen, 'title'); alive();
  }
  // paused, then the guide, then back: the ride is still there
  g.tap('play'); g.frames(40); g.tap('pause'); g.frames(3); const sim = g.s.sim; g.tap('moves'); g.frames(5); g.back(); g.frames(5); assert.equal(g.s.sim, sim); assert.equal(g.s.paused, true);
});

test('after a pause the ride waits for the kite thumb', async () => {
  const g = await openGame({ w: 915, h: 412, dpr: 1 }); g.frames(5); g.tap('play'); g.frames(60); g.tap('pause'); g.frames(5); const t = g.s.sim.t; g.tap('resume'); g.frames(60); assert.equal(g.s.paused, false); assert.equal(g.s.sim.t, t);
  g.touch('down', 4, 760, 230); g.frames(30); assert.ok(g.s.sim.t > t);
  g.tap('pause'); g.frames(3); g.tap('resume'); const u = g.s.sim.t; g.frames(60 * 9); assert.ok(g.s.sim.t > u, 'and it does not wait for ever');
});

test('after a ride that ends early you can go on from the last shelter, but medals and times need the whole way', async () => {
  const store = {}, g = await openGame({ w: 915, h: 412, dpr: 1, store }); g.frames(5); g.tap('crossings'); g.frames(5); g.tap('go:0'); g.frames(30); const c = g.s.sim.course, at = c.rests.map(r => r[0]).filter(a => a < 2000).at(-1);
  end(g, 2000); assert.equal(Math.round(g.s.result.shelter), Math.round(at + 2)); g.frames(60); g.tap('shelter'); g.frames(3); assert.equal(g.s.screen, 'ride'); assert.ok(Math.abs(g.s.sim.x - at) < 12); assert.equal(g.s.sim.ropes, 3);
  end(g, c.len + 1, true); assert.deepEqual(g.s.result.goals.map(q => q[2]), [false, false, false]); assert.ok(!(JSON.parse(store['katabatic.v2']).best['first-light']?.t), 'no time'); assert.equal(store['katabatic.ghost.first-light'], undefined);
  g.frames(60); g.tap('again'); g.frames(3); assert.ok(g.s.sim.x < 20, 'and the whole way starts at the start');
  end(g, 120); assert.equal(g.s.result.shelter, 0, 'nothing to go back to yet');
});

test('every shelter can be ridden on from', () => {
  for (const def of LEVELS) { const c = strewLights(buildCourse(def)); for (const [a] of c.rests) if (a > 150 && a < c.len - 220) { const s = makeSim(c, { from: a + 2 }), b = makeBot(s, { lag: 0.05, wob: 0.03, time: 0.02, miss: 0, blur: 1, flip: 1 }, 3); for (let i = 0; i < 6 / DT; i++) { s.step(DT, b(DT)); s.events.length = 0; } assert.ok(s.x > a + 80 && s.falls === 0 && !s.taken, `${def.id} from ${Math.round(a)}: ${Math.round(s.x)}, ${s.falls} falls`); } }
});

test('the ghost knows when it passed a place', () => {
  const c = strewLights(buildCourse(LEVELS[0])), s = makeSim(c), b = makeBot(s, { lag: 0.05, wob: 0.03, time: 0.02, miss: 0, blur: 1, flip: 1 }, 3), r = makeRecorder(); let half = 0; while (!s.done) { s.step(DT, b(DT)); s.events.length = 0; r.add(s); if (!half && s.x >= c.len / 2) half = s.t; }
  const g = unpack(r.pack()); assert.ok(Math.abs(g.when(c.len / 2) - half) < 0.12); assert.equal(g.when(c.len * 2), null);
});

test('looking up a move after a ride brings you back to its result', async () => {
  const g = await openGame({ w: 915, h: 412, dpr: 1 }); g.frames(5); g.tap('crossings'); g.frames(5); g.tap('go:1'); g.frames(30); g.s.sim.woes.fall = 2; end(g, 2000); g.frames(60); const r = g.s.result; assert.ok(r.tip && r.shelter);
  g.tap('learn'); g.frames(20); assert.equal(g.s.screen, 'moves'); g.tap('try'); g.frames(30); g.tap('pause'); g.frames(3); g.tap('leave'); g.frames(5); g.tap('back'); g.frames(60); assert.equal(g.s.screen, 'result'); assert.equal(g.s.result, r);
  g.tap('shelter'); g.frames(3); assert.equal(g.s.screen, 'ride'); assert.equal(g.s.sim.course.def.id, 'moonrise'); assert.ok(g.s.sim.x > 150);
});

test('the result fades in on its own: nothing of an older page shows first', async () => {
  const g = await openGame({ w: 915, h: 412, dpr: 1, search: '?auto' }); g.frames(5); g.tap('crossings'); g.frames(30); g.tap('go:0'); g.frames(5); const s = g.s.sim; s.x = s.course.len - 60; s.y = s.course.land(s.x);
  const mv = document.getElementById('menu'); let k = 0; while (g.s.screen === 'ride' && k++ < 3000) g.frames(1); assert.equal(g.s.screen, 'result'); let was = +mv.style.opacity; assert.ok(was < 0.05, 'starts unseen'); for (let i = 0; i < 90; i++) { g.frames(1); const q = +mv.style.opacity; assert.ok(q >= was && q - was < 0.09, 'an even fade'); was = q; } assert.equal(was, 1);
});
