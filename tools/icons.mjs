// Draws the app icons.
import { createCanvas } from './dom.mjs';
import { writeFileSync } from 'node:fs';
import { makeSky } from '../src/sky.js'; import { LEVELS } from '../src/levels.js';
function icon(n, zoom, name) {
  const cv = createCanvas(n, n), c = cv.getContext("2d"), look = { ...LEVELS[2].look, stars: 0.1 }, sky = makeSky(look), S = look.snow; c.scale(n / 100, n / 100);
  sky.resize(100, 128, n / 100); for (let i = 0; i < 40; i++) sky.draw(c, 0.2, 61, 500, 1);
  c.translate(50, 50); c.scale(zoom, zoom); c.translate(-50, -50);
  [0, 5, 14, 25].forEach((d, i) => { c.fillStyle = S[i]; c.beginPath(); c.moveTo(-40, 170); for (let x = -40; x <= 140; x += 2) c.lineTo(x, 74 + d + 5 * Math.sin((x + 8) / 15 + i * 0.15)); c.lineTo(140, 170); c.fill(); });
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#ffe9cf'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(42, 21); c.lineTo(29, 61); c.lineTo(80, 50); c.stroke();
  const wing = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(41, 19); c.bezierCurveTo(66, 8, 90, 26, 81, 52); c.bezierCurveTo(k, 40, 60, k - 40, 41, 19); c.fill(); }; wing(75, '#ff5a43');
  c.fillStyle = '#ffb39a'; c.beginPath(); c.moveTo(41, 19); c.bezierCurveTo(66, 8, 90, 26, 81, 52); c.bezierCurveTo(83, 34, 64, 17, 41, 19); c.fill();
  c.strokeStyle = '#04100f'; c.lineWidth = 5; c.beginPath(); c.moveTo(25, 76); c.lineTo(29, 71); c.lineTo(22, 67); c.lineTo(20, 59); c.stroke(); c.lineWidth = 3.4; c.beginPath(); c.moveTo(21, 59); c.lineTo(29, 61); c.stroke();
  c.fillStyle = '#ff5a43'; c.beginPath(); c.arc(21.5, 51.5, 4.4, 0, 7); c.fill(); c.strokeStyle = '#ff5a43'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(12, 78.5); c.lineTo(36, 77.5); c.stroke(); c.beginPath(); c.moveTo(19, 58); c.quadraticCurveTo(12, 56, 7, 59); c.stroke();
  writeFileSync(`icons/${name}.png`, cv.toBuffer('image/png'));
}
icon(192, 1, 'icon-192'); icon(512, 1, 'icon-512'); icon(512, 0.76, 'maskable-512');
