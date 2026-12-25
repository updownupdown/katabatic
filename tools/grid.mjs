// node tools/grid.mjs <out> <columns> <width> a.png b.png ... : pictures side by side
import { createCanvas, loadImage } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs';
const [out, n, w, ...files] = process.argv.slice(2), im = await Promise.all(files.map(f => loadImage(f))), W = +w, H = Math.round(W * im[0].height / im[0].width), cv = createCanvas(W * n, H * Math.ceil(im.length / n)), c = cv.getContext('2d'); im.forEach((q, i) => c.drawImage(q, (i % n) * W, Math.floor(i / n) * H, W - 4, H - 4)); writeFileSync(out, cv.toBuffer('image/png'));
