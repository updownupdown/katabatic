// node tools/cost.mjs <crossing number> [src folder] : time spent on the sky, the ice and the rest, per frame
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path'; import { createCanvas } from './dom.mjs'; import { writeFileSync } from 'node:fs';
const [n = 8, dir = 'src', shot] = process.argv.slice(2), d = pathToFileURL(resolve(dir) + '/').href, { LEVELS } = await import(d + 'levels.js'), { makeSky } = await import(d + 'sky.js');
const look = LEVELS[n - 1].look, sky = makeSky(look), cv = createCanvas(1332, 600), c = cv.getContext('2d'); sky.resize(888, 400, 1.5); c.scale(1.5, 1.5);
let js = 0, all = 0, worst = 0; for (let i = 0; i < 420; i++) { const t = performance.now(); sky.draw(c, 1 / 60, i / 60, i * 0.5, 0.9); const a = performance.now() - t; c.getImageData(0, 0, 1, 1); if (i >= 180) { js += a; const b = performance.now() - t; all += b; worst = Math.max(worst, a); } }
console.log(`crossing ${n} ${dir}: sky ${(js / 240).toFixed(2)} ms of code (worst ${worst.toFixed(1)}), ${(all / 240).toFixed(2)} ms with drawing`); if (shot) writeFileSync(shot, cv.toBuffer('image/png'));
