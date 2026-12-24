// node tools/pages.mjs [width] : the pages that show finds, with a few found
import { createCanvas } from './dom.mjs'; import { writeFileSync } from 'node:fs'; import { makeUI } from '../src/ui.js'; import { LEVELS } from '../src/levels.js';
const W = +process.argv[2] || 888, H = 400, cv = createCanvas(W * 2, H * 2), c = cv.getContext('2d');
const st = { flags: 7, set: {}, kite: 'ember', finds: { 'first-light': [1, 1], moonrise: [0, 1, 1], 'green-road': [1, 1, 1] }, budget: 20, scale: 1, now: 1, next: 'Moonrise', known: {}, cards: LEVELS.map((def, i) => ({ def, open: true, km: 4000, flags: [1, i < 3], finds: i < 3 ? [1, i > 0, i > 1] : [], best: '' })) };
['finds', 'crossings', 'title', 'settings'].forEach((p, i) => { const ui = makeUI(); c.save(); c.translate((i % 2) * W, (i >> 1) * H); c.beginPath(); c.rect(0, 0, W - 2, H - 2); c.clip(); c.fillStyle = '#6b7fa8'; c.fillRect(0, 0, W, H); for (let j = 0; j < 3; j++) { ui.begin(0, LEVELS[i].look); if (j === 2) { c.fillStyle = '#6b7fa8'; c.fillRect(0, 0, W, H); } ui[p](c, W, H, 1, st); } c.restore(); });
writeFileSync('shots/pages.png', cv.toBuffer('image/png'));
