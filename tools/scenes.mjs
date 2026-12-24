// node tools/scenes.mjs [out] : the big moment of every crossing, and one find, as a rider meets them
import { createCanvas } from './dom.mjs'; import { writeFileSync } from 'node:fs'; import { LEVELS } from '../src/levels.js'; import { buildCourse } from '../src/course.js'; import { makeSim, DT } from '../src/sim.js'; import { makeBot, strewLights } from '../src/bot.js'; import { PEOPLE } from './riders.mjs'; import { makeView } from '../src/view.js';
const [out = 'shots/scenes.png', only] = process.argv.slice(2), w = 888, h = 400, list = only ? only.split(',').map(i => LEVELS[i - 1]) : LEVELS, cv = createCanvas(w * 2, h * list.length), c = cv.getContext('2d'), tc = createCanvas(45, 20).getContext('2d');
list.forEach((def, i) => {
  const co = strewLights(buildCourse(def)), sim = makeSim(co), bot = makeBot(sim, PEOPLE.expert, 2), view = makeView(sim, def.look); view.resize(w, h, 1); const m = co.moments[co.moments.length - 1], cave = co.decks.find(d => d.kind === 'cave'), rift = co.gaps.find(g => g.size === 'rift');
  const at = [cave ? cave.x0 + 90 : def.id === 'solar-storm' ? rift.lip + 40 : (m?.x || 500) + (co.chases.length ? +(process.argv[4] || 190) : 110), co.relics[0].x - 14].map((x, j) => [x, j]).sort((a, b) => a[0] - b[0]);
  for (const [x, j] of at) { while (sim.x < x && !sim.done) { for (let k = 0; k < 2; k++) { sim.step(DT, bot(DT)); sim.events.forEach(view.react); sim.events.length = 0; } tc.setTransform(0.05, 0, 0, 0.05, 0, 0); view.draw(tc, DT * 2); } c.save(); c.translate(j * w, i * h); c.beginPath(); c.rect(0, 0, w - 3, h - 3); c.clip(); view.draw(c, DT); c.restore(); }
});
writeFileSync(out, cv.toBuffer('image/png'));
