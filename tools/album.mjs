// node tools/album.mjs <dir> <prefix> [n,n] : one full-size picture of each crossing at its best moment
import { createCanvas } from './dom.mjs'; import { writeFileSync } from 'node:fs'; import { LEVELS } from '../src/levels.js'; import { buildCourse } from '../src/course.js'; import { makeSim, DT } from '../src/sim.js'; import { makeBot, strewLights } from '../src/bot.js'; import { PEOPLE } from './riders.mjs'; import { makeView } from '../src/view.js';
const [dir, pre = '', only] = process.argv.slice(2), w = 915, h = 412, tc = createCanvas(45, 20).getContext('2d');
(only ? only.split(',').map(i => LEVELS[i - 1]) : LEVELS).forEach(def => {
  const co = strewLights(buildCourse(def)), sim = makeSim(co), bot = makeBot(sim, PEOPLE.practised, 2), view = makeView(sim, def.look), m = co.moments.filter(q => q.title), cave = co.decks.find(d => d.kind === 'cave'), rift = co.gaps.findLast(g => g.size === 'rift'), flight = co.gaps.filter(g => g.size === 'L').at(-1);
  const x = co.chases.length ? co.chases[0].x0 + 235 : cave ? co.moments.at(-1).x + 175 : rift ? rift.lip + 60 : flight.lip + 25; view.resize(w, h, 1);
  while (sim.x < x && !sim.done) { for (let k = 0; k < 2; k++) { sim.step(DT, bot(DT)); sim.events.forEach(view.react); sim.events.length = 0; } tc.setTransform(0.05, 0, 0, 0.05, 0, 0); view.draw(tc, DT * 2); }
  const cv = createCanvas(w * 1.5, h * 1.5), c = cv.getContext('2d'); view.resize(w, h, 1.5); c.setTransform(1.5, 0, 0, 1.5, 0, 0); for (let i = 0; i < 14; i++) view.draw(c, i ? 1e-5 : DT); writeFileSync(`${dir}/${pre}${def.id}.png`, cv.toBuffer('image/png'));
});
