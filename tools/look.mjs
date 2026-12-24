// node tools/look.mjs <level> <x,x,x> [rider] [seed] : pictures of a bot's run at given distances
import { createCanvas } from './dom.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { LEVELS } from '../src/levels.js';
import { buildCourse } from '../src/course.js';
import { makeSim, DT } from '../src/sim.js';
import { makeBot, strewLights } from '../src/bot.js';
import { PEOPLE } from './riders.mjs';
import { makeView } from '../src/view.js';
const [id, at, who = 'expert', seed = 1] = process.argv.slice(2);
const def = LEVELS.find(l => l.id === id), W = 888, H = 400, scale = 1.5;
const sim = makeSim(strewLights(buildCourse(def))), bot = makeBot(sim, PEOPLE[who], +seed), view = makeView(sim, def.look);
const cv = createCanvas(W * scale, H * scale), c = cv.getContext('2d');
view.resize(W, H, scale); const tc = createCanvas(45, 20).getContext('2d'); mkdirSync('shots', { recursive: true });
const want = at.split(',').map(Number); let n = 0;
while (want.length && !sim.done) {
  for (let i = 0; i < 2; i++) { sim.step(DT, bot(DT)); sim.events.forEach(view.react); sim.events.length = 0; }
  n++;
  const shot = sim.x >= want[0], C = shot ? c : tc, k = shot ? scale : 0.05; C.setTransform(k, 0, 0, k, 0, 0); view.draw(C, DT * 2);
  if (shot) writeFileSync(`shots/${id}-${want.shift()}.png`, cv.toBuffer('image/png'));
}
console.log(n, 'frames, flow', sim.flow.toFixed(2));
