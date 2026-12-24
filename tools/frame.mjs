// node tools/frame.mjs : what a whole frame costs to paint on each crossing, piece by piece (ms, painted in software, so mostly a measure of pixels touched)
import { createCanvas } from './dom.mjs'; import { LEVELS } from '../src/levels.js'; import { buildCourse } from '../src/course.js'; import { makeSim, DT } from '../src/sim.js'; import { makeBot, strewLights } from '../src/bot.js'; import { PEOPLE } from './riders.mjs'; import { makeView } from '../src/view.js';
const only = +process.argv[2] || 0;
LEVELS.forEach((def, i) => {
  if (only && only !== i + 1) return; const s = makeSim(strewLights(buildCourse(def))), b = makeBot(s, PEOPLE.expert, 2), v = makeView(s, def.look), k = 1.62, cv = createCanvas(888 * k, 400 * k), c = cv.getContext('2d'); v.resize(888, 400, k); let n = 0, all = 0, sky = 0; const calls = {}; for (const f of ['drawImage', 'fill', 'stroke', 'fillRect', 'fillText']) { const o = c[f].bind(c); c[f] = (...a) => { calls[f] = (calls[f] || 0) + 1; return o(...a); }; }
  const d = v.sky.draw, r = v.sky.ridges; let t0; v.sky.draw = (...a) => { t0 = performance.now(); d(...a); c.getImageData(0, 0, 1, 1); sky += performance.now() - t0; };
  for (let f = 0; f < 420; f++) { for (let q = 0; q < 2; q++) { s.step(DT, b(DT)); s.events.forEach(v.react); s.events.length = 0; } c.setTransform(k, 0, 0, k, 0, 0); if (f < 60) { v.draw(c, DT * 2); continue; } if (f % 6) { v.draw(c, DT * 2); continue; } sky = f === 60 ? 0 : sky; const t = performance.now(); v.draw(c, DT * 2); c.getImageData(0, 0, 1, 1); all += performance.now() - t; n++; }
  console.log(def.id.padEnd(12), 'frame', (all / n).toFixed(1), 'ms | calls per frame', Object.entries(calls).map(([a, q]) => a + ' ' + (q / 420).toFixed(0)).join(', '));
});
