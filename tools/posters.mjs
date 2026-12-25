// node tools/posters.mjs : paints the picture on each crossing's card, once, into posters/. Run it again when a look changes.
import { createCanvas } from './dom.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
import { LEVELS } from '../src/levels.js'; import { LOOKS } from '../src/looks.js'; import { makeSky } from '../src/sky.js'; import { drawRider } from '../src/figure.js'; import { hash, alpha, clamp } from '../src/util.js';
const w = 196, h = 368, s = 2; mkdirSync('posters', { recursive: true });
function poster(look, seed, name) {
  const cv = createCanvas(w * s, h * s), c = cv.getContext('2d'), sky = makeSky(look), S = look.snow, k = h / 330, W = w / k, H = 330, dk = look.ink || '#04100f'; c.scale(s, s); c.beginPath(); c.roundRect(0, 0, w, h, 16); c.clip();
  c.save(); c.scale(k, k); sky.resize(W, H * 0.92, s * k); sky.picture(c, 0.4); const l = sky.lights(clamp(look.aurora.base + 0.5, 0, 1.1), 40 + hash(seed) * 90); if (l) c.drawImage(l, 0, 0, W, H * 0.92 * 0.8); sky.ridges(c, seed * 40, -14);
  const y = (x, b) => H - 134 + 15 * Math.sin(x / 62 + seed + b * 0.12) + 5 * Math.sin(x / 25 + seed * 2);
  [0, 3, 14, 32, 58].forEach((d, b) => { c.fillStyle = S[b]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) c.lineTo(x, y(x, b) + d); c.lineTo(W + 4, H); c.fill(); });
  const X = W * 0.3, m = -(y(X + 4, 0) - y(X - 4, 0)) / 8; drawRider(c, { x: X, y: y(X, 0) + 0.5, k: 7.4, th: 0.72, look, slope: m, t: 0.4, line: 11 }); c.restore();
  const g = c.createLinearGradient(0, h - 150, 0, h); g.addColorStop(0, alpha(dk, 0)); g.addColorStop(0.5, alpha(dk, 0.7)); g.addColorStop(1, alpha(dk, 0.9)); c.fillStyle = g; c.fillRect(0, h - 150, w, 150);
  const b = cv.toBuffer('image/webp', 84); writeFileSync(`posters/${name}.webp`, b); return b.length;
}
let n = 0; for (const d of LEVELS) n += poster(d.look, d.seed, d.id); for (const k of Object.keys(LOOKS)) n += poster(LOOKS[k], 91, 'night-' + k); console.log(`${(n / 1024).toFixed(0)} KB of posters`);
