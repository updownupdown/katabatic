// node tools/sheet.mjs out.png a.png b.png ... : contact sheet, two across
import { createCanvas, loadImage } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs';
const [out, ...f] = process.argv.slice(2), w = 888, h = 400, cv = createCanvas(w * 2 + 8, Math.ceil(f.length / 2) * (h + 8)), c = cv.getContext('2d');
for (let i = 0; i < f.length; i++) c.drawImage(await loadImage(f[i]), (i % 2) * (w + 8), Math.floor(i / 2) * (h + 8), w, h);
writeFileSync(out, cv.toBuffer('image/png'));
