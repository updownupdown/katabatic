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
