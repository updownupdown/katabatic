// Northern lights on their own, for judging. Pass a file name of a reference picture to put beside them.
import { createCanvas } from './dom.mjs'; import { writeFileSync } from 'node:fs'; import { makeSky } from '../src/sky.js'; import { LEVELS } from '../src/levels.js';
const pick = [[2, 0.05, 3], [2, 0.6, 20], [2, 1, 60], [7, 1, 30], [0, 1, 30], [1, 0.9, 50], [4, 1, 90], [5, 1, 10]], W = 888, H = 400, cv = createCanvas(W * 2, H * 4), c = cv.getContext('2d');
pick.forEach(([i, f, t], n) => { const s = makeSky(LEVELS[i].look); s.resize(W, H, 1); c.save(); c.translate((n % 2) * W, Math.floor(n / 2) * H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); for (let k = 0; k < 60; k++) s.draw(c, 0.1, t + k * 0.02, 500 * n, f); s.ridges(c, 100, 0); c.restore(); });
writeFileSync('shots/lights.png', cv.toBuffer('image/png'));
