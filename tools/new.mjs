// node tools/new.mjs : the pages a rider meets around a ride: ended early, waiting for the thumb, a gap to the ghost
import { openGame } from './play.mjs'; import { createCanvas, loadImage } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs';
import { LEVELS } from '../src/levels.js'; import { buildCourse } from '../src/course.js'; import { makeSim, DT } from '../src/sim.js'; import { makeBot, strewLights } from '../src/bot.js'; import { makeRecorder } from '../src/ghost.js'; import { PEOPLE } from './riders.mjs';
const c0 = strewLights(buildCourse(LEVELS[3])), s0 = makeSim(c0), b0 = makeBot(s0, PEOPLE.practised, 2), r0 = makeRecorder(); while (!s0.done) { s0.step(DT, b0(DT)); r0.add(s0); s0.events.length = 0; }
const im = [];
for (const w of [915, 560]) {
  const store = { 'katabatic.ghost.spindrift': r0.pack() }, g = await openGame({ w, h: 412, dpr: 1.5, store, search: '?auto' }); g.frames(5); g.tap('crossings'); g.frames(5); g.K.save.d.learned = { jump: 1, low: 1, high: 1, turn: 1, gap: 1, tuck: 1, dig: 1, loop: 1, thin: 1, under: 1, streak: 1 }; g.s.input; g.frames(2); g.tap('go:0'); g.frames(3); g.tap('pause'); g.frames(3); g.tap('leave'); g.frames(3);
  for (let k = 0; k < 30 && !g.s.hits.some(h => h.id === 'go:3' && h.w > 60); k++) { g.touch('down', 5, w - 60, 200); for (let i = 0; i < 6; i++) { g.frames(4); g.touch('move', 5, w - 60 - Math.min(40, i * 10), 200); } g.frames(20); g.touch('up', 5, 0, 0); g.frames(20); }
  g.tap('go:3'); while (g.s.sim.x < c0.len / 4 + 40) g.frames(3); g.shot(`e${w}-gap`); while (g.s.sim.x < 2000) g.frames(10); const s = g.s.sim; s.done = true; s.ropes = 0; s.falls = 3; s.woes = { fall: 3 }; g.frames(260); g.shot(`e${w}-ended`); im.push(`e${w}-gap`, `e${w}-ended`);
  const h = await openGame({ w, h: 412, dpr: 1.5 }); h.frames(5); h.tap('play'); h.touch('down', 3, 760 * w / 915, 230); h.frames(200); h.touch('up', 3, 0, 0); h.tap('pause'); h.frames(3); h.tap('resume'); h.frames(30); h.shot(`e${w}-wait`); im.push(`e${w}-wait`);
}
const q = await Promise.all(im.map(n => loadImage(`shots/${n}.png`))), k = q[0].width, H = q[0].height, cv = createCanvas(k * 2, H * 3), c = cv.getContext('2d'); q.forEach((p, i) => c.drawImage(p, Math.floor(i / 3) * k, (i % 3) * H)); writeFileSync('shots/new.png', cv.toBuffer('image/png'));
