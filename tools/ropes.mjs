// node tools/ropes.mjs <before dir> <after dir> <out> : the rider close up, before and after
import { createCanvas, loadImage } from '@napi-rs/canvas'; import { readdirSync, writeFileSync } from 'node:fs';
const [a, b, out] = process.argv.slice(2), A = readdirSync(a).filter(f => f.endsWith('.png')).sort(), B = readdirSync(b).filter(f => f.endsWith('.png')).sort(), w = 330, h = 210, cv = createCanvas(w * 4, h * 4), c = cv.getContext('2d');
for (let i = 0; i < 8; i++) for (const [j, f] of [`${a}/${A[i]}`, `${b}/${B[i]}`].entries()) { const im = await loadImage(f), k = im.width / 915; c.drawImage(im, 170 * k, 110 * k, w * k, h * k, (i % 2) * 2 * w + j * w, (i >> 1) * h, w - 3, h - 3); }
writeFileSync(out, cv.toBuffer('image/png'));
