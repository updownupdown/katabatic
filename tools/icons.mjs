// Draws the app icons.
import { createCanvas } from './dom.mjs';
import { writeFileSync } from 'node:fs';
import { drawRider } from '../src/figure.js'; import { makeSky } from '../src/sky.js'; import { LEVELS } from '../src/levels.js';
const T = (process.argv[2] || '30,40,45').split(',').map(Number);
function icon(n, zoom, name) {
  const cv = createCanvas(n, n), c = cv.getContext("2d"), look = { ...LEVELS[2].look, stars: 0.1 }, sky = makeSky(look), S = look.snow; c.scale(n / 100, n / 100);
  sky.resize(600, 400, 2); c.save(); c.scale(0.27, 0.27); c.translate(-T[0], -T[1]); sky.picture(c); const l = sky.lights(1.1, T[2]); c.drawImage(l, 0, 0, 600, 320); c.restore();
  c.translate(50, 50); c.scale(zoom, zoom); c.translate(-50, -50);
  [0, 5, 14, 25].forEach((d, i) => { c.fillStyle = S[i]; c.beginPath(); c.moveTo(-40, 170); for (let x = -40; x <= 140; x += 2) c.lineTo(x, 74 + d + 5 * Math.sin((x + 8) / 15 + i * 0.15)); c.lineTo(140, 170); c.fill(); });
  const y = x => 74 + 5 * Math.sin((x + 8) / 15), m = -(y(27) - y(21)) / 6; drawRider(c, { x: 25, y: y(25) + 0.6, k: 4.1, th: 0.78, look, slope: m, t: 0.45, vx: 13, line: 10.6, size: 1.02 });
  writeFileSync(`icons/${name}.png`, cv.toBuffer('image/png'));
}
icon(192, 1, 'icon-192'); icon(512, 1, 'icon-512'); icon(512, 0.76, 'maskable-512');
