// node tools/lights.mjs <look or crossing> [out] : the sky of one crossing at rest, in flow, and over time
import { createCanvas } from './dom.mjs'; import { writeFileSync } from 'node:fs'; import { LEVELS } from '../src/levels.js'; import { makeSky } from '../src/sky.js';
const def = LEVELS.find(l => l.id === process.argv[2]), out = process.argv[3] || 'shots/lights.png', w = 888, h = 400, cv = createCanvas(w * 2, h * 2), c = cv.getContext('2d');
[[0.1, 20], [1, 30], [1, 34], [1, 90]].forEach(([flow, t0], i) => { const sky = makeSky(def.look); sky.resize(w, h, 1); c.save(); c.translate((i % 2) * w, Math.floor(i / 2) * h); c.beginPath(); c.rect(0, 0, w - 3, h - 3); c.clip(); for (let k = 0; k < 40; k++) sky.draw(c, 0.2, t0 + k * 0.05, 300, flow); sky.ridges(c, 300, 0); c.restore(); });
writeFileSync(out, cv.toBuffer('image/png'));
