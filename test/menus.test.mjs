import test from 'node:test';
import assert from 'node:assert/strict';
import { openGame } from '../tools/play.mjs';

const PAGES = ['crossings', 'moves', 'kites', 'finds', 'settings'];
for (const w of [560, 640, 888]) test(`the side rail always wins, however far a list has been moved (${w} wide)`, async () => {
  const g = await openGame({ w, h: 400, dpr: 1 }); g.frames(10); g.tap('crossings'); g.frames(20);
  for (const page of PAGES) for (const pull of [0, 60, 130, 210, 330, 700]) for (const to of [...PAGES, 'back']) {
    if (to === page) continue; if (g.s.screen !== page) { if (g.s.screen === 'title') g.tap(page); else g.tap(page); g.frames(12); } assert.equal(g.s.screen, page);
    const rail = g.s.hits.find(h => h.id === to), x = rail.x + 43, y = rail.y + rail.h / 2;
    // slide the list, a finger's worth at a time
    if (pull) { const X = page === 'moves' ? 130 : w - 60; g.touch('down', 7, X, 230); for (let d = 0; d < pull; d += 30) { g.frames(1); g.touch('move', 7, page === 'moves' ? 110 + 20 : X - d, page === 'moves' ? 230 - d : 230); } g.touch('up', 7, 0, 0); g.frames(30); }
    assert.equal(g.s.screen, page, 'a slide is not a tap'); g.touch('down', 8, x, y); g.touch('up', 8, x, y); g.frames(3);
    assert.equal(g.s.screen, to === 'back' ? 'title' : to, `${page} moved by ${pull}, tapped ${to}`);
  }
});
test('a page nobody touches is not drawn again, and wakes at a touch', async () => {
  const g = await openGame({ w: 915, h: 412, dpr: 1 }); g.frames(60);
  for (const page of ['title', 'crossings', 'kites', 'finds', 'settings']) { if (page !== 'title') g.tap(page); g.frames(120); const n = g.s.paints; g.frames(300); assert.equal(g.s.paints, n, `${page} was drawn while standing still`); const X = page === 'title' ? 200 : 600; g.touch('down', 3, X, 120); g.touch('up', 3, X, 120); if (g.s.screen === page) { g.frames(2); assert.ok(g.s.paints > n, `${page} did not answer a touch`); } else { g.tap('pause'); g.frames(3); g.tap('leave'); g.frames(3); } }
  g.tap('back'); g.tap('play'); g.frames(60); g.tap('pause'); g.frames(60); const n = g.s.paints; g.frames(200); assert.equal(g.s.paints, n, 'pause');
});
test('the names in the side rail fit their buttons', async () => {
  const g = await openGame({ w: 888, h: 400, dpr: 1 }), c = document.createElement('canvas').getContext('2d'); g.frames(5); g.tap('crossings'); g.frames(5); const w = g.s.hits.find(h => h.id === 'kites').w; c.font = '600 13px Archivo'; for (const n of ['Crossings', 'Settings', 'Moves', 'Kites', 'Finds']) assert.ok(c.measureText(n).width < w - 18, n);
});
