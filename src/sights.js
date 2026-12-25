// One thing to look at in the distance on each crossing, passed slowly in the quiet stretches.
import { alpha, clamp, mix, TAU } from './util.js';

const line = (c, pts) => { c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); };
const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

const SIGHTS = {
  /** A whale, blowing and rolling a long way out. */
  whale(c, t, col, lit) {
    const u = (t * 0.09) % 1, up = Math.sin(Math.PI * clamp(u * 2.2, 0, 1)), tail = clamp((u - 0.42) * 7, 0, 1) * clamp((0.7 - u) * 7, 0, 1); c.save(); c.beginPath(); c.rect(-200, -200, 400, 202); c.clip(); c.fillStyle = col;
    c.beginPath(); c.ellipse(-20 + u * 40, 22 - up * 20, 62, 20, -0.05, 0, TAU); c.fill(); line(c, [[26 + u * 40, 6 - up * 20], [36 + u * 40, -8 - up * 20], [44 + u * 40, 8 - up * 20]]); c.fill();
    if (up > 0.6) { c.strokeStyle = alpha(lit, 0.6 * (up - 0.6) * 2.5); c.lineCap = 'round'; c.lineWidth = 3; for (const q of [-10, -4, 3]) { c.beginPath(); c.moveTo(-62 + u * 40, -2); c.quadraticCurveTo(-62 + u * 40 + q * 0.4, -22, -62 + u * 40 + q * 1.6, -34 - Math.abs(q)); c.stroke(); } }
    if (tail > 0) { const y = 10 - tail * 40; c.beginPath(); c.moveTo(76, 6); c.quadraticCurveTo(84, y + 26, 82, y + 8); c.quadraticCurveTo(62, y - 8, 52, y + 2); c.quadraticCurveTo(66, y - 18, 86, y - 2); c.quadraticCurveTo(108, y - 18, 120, y + 2); c.quadraticCurveTo(108, y - 8, 91, y + 8); c.quadraticCurveTo(94, y + 26, 100, 6); c.fill(); }
    c.restore();
  },
  /** Radar domes. */
  domes(c, t, col, lit) { c.fillStyle = col; for (const [x, r] of [[-24, 19], [18, 26], [54, 13]]) { c.beginPath(); c.arc(x, -r * 0.75, r, 0, TAU); c.fill(); } c.strokeStyle = alpha(lit, 0.35); c.lineWidth = 1; for (const [x, r] of [[-24, 19], [18, 26], [54, 13]]) { c.beginPath(); c.arc(x, -r * 0.75, r - 0.5, -2.7, -0.6); c.stroke(); } c.fillStyle = lit; for (const x of [-44, -4, 40]) c.fillRect(x, -6, 3, 3); },
  /** A ship held fast in the ice since some other century. */
  ship(c, t, col, lit) {
    c.save(); c.rotate(-0.09); c.fillStyle = col; line(c, [[-62, -20], [-52, 4], [46, 4], [66, -26], [40, -17], [-40, -15]]); c.fill(); c.strokeStyle = col; c.lineWidth = 2.4;
    for (const [x, h] of [[-34, 66], [0, 82], [30, 62]]) { line(c, [[x, -14], [x, -h]]); c.stroke(); c.lineWidth = 1.5; for (const q of [0.5, 0.75]) { line(c, [[x - 14, -h * q], [x + 14, -h * q]]); c.stroke(); } c.lineWidth = 2.4; }
    c.lineWidth = 0.8; line(c, [[66, -26], [30, -62], [0, -82], [-34, -66], [-62, -20]]); c.stroke(); line(c, [[46, -20], [78, -38]]); c.lineWidth = 1.8; c.stroke();
    glow(c, -50, -18, 18, '#ffd98c', 0.5 + 0.15 * Math.sin(t * 3)); c.fillStyle = lit; c.fillRect(-52, -20, 4, 4); c.restore();
  },
  /** Wind turbines, the only thing out here that likes this weather. */
  turbines(c, t, col) { c.strokeStyle = col; for (const [x, h, o] of [[-40, 74, 0], [8, 96, 1.2], [52, 66, 2.3]]) { c.lineWidth = 3; line(c, [[x, 4], [x, -h]]); c.stroke(); c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 1.5 + o + i * TAU / 3; c.moveTo(x, -h); c.lineTo(x + Math.cos(a) * h * 0.4, -h + Math.sin(a) * h * 0.4); } c.stroke(); } },
  /** A lighthouse at the edge of the fog. */
  lighthouse(c, t, col, lit) {
    const a = Math.sin(t * 0.7), w = 190 * a; c.fillStyle = alpha('#fff1cf', 0.2 * Math.abs(a)); line(c, [[0, -88], [w, -108], [w, -62]]); c.fill();
    c.fillStyle = col; line(c, [[-13, 6], [-7, -80], [7, -80], [13, 6]]); c.fill(); c.fillRect(-10, -84, 20, 5); c.fillRect(-6, -98, 12, 16); line(c, [[-9, -97], [0, -107], [9, -97]]); c.fill(); c.fillRect(13, -12, 26, 18);
    glow(c, 0, -90, 26, '#fff1cf', 0.7 - 0.4 * Math.abs(a)); c.fillStyle = lit; c.fillRect(-3.5, -94, 7, 8); c.fillRect(24, -6, 4, 4);
  },
  /** A camp, lit from inside. */
  camp(c, t, col, lit) { for (const [x, s, o] of [[-44, 1, 0], [-6, 1.35, 1], [42, 0.9, 2]]) { glow(c, x, -9 * s, 34 * s, '#ffc874', 0.34 + 0.05 * Math.sin(t * 2.4 + o)); c.fillStyle = '#f0a95c'; c.beginPath(); c.moveTo(x - 19 * s, 4); c.quadraticCurveTo(x - 13 * s, -22 * s, x, -23 * s); c.quadraticCurveTo(x + 13 * s, -22 * s, x + 19 * s, 4); c.fill(); c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, -23 * s); c.quadraticCurveTo(x + 5 * s, -10 * s, x + 6 * s, 4); c.stroke(); } c.strokeStyle = col; c.lineWidth = 1.6; line(c, [[68, 4], [68, -46]]); c.stroke(); c.fillStyle = lit; line(c, [[68, -46], [84, -41 + Math.sin(t * 8) * 2], [68, -35]]); c.fill(); },
  /** A radio mast, still blinking. */
  mast(c, t, col) { c.strokeStyle = col; c.lineWidth = 2; line(c, [[-7, 4], [0, -128], [7, 4]]); c.stroke(); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 9; i++) { const y = -i * 13, w = 7 * (1 + y / 132); c.moveTo(-w, y); c.lineTo(w * 0.9, y - 13); c.moveTo(w, y); c.lineTo(-w * 0.9, y - 13); } c.moveTo(0, -110); c.lineTo(-56, 4); c.moveTo(0, -110); c.lineTo(56, 4); c.stroke(); const b = Math.max(0, Math.sin(t * 2.2)); glow(c, 0, -129, 22, '#ff4a3a', 0.85 * b); c.fillStyle = b > 0.3 ? '#ffb0a0' : '#7a2a26'; c.beginPath(); c.arc(0, -129, 2.4, 0, TAU); c.fill(); c.fillStyle = col; c.fillRect(22, -12, 30, 16); },
  /** An observatory with its roof open. */
  observatory(c, t, col, lit) { c.fillStyle = col; c.fillRect(-26, -30, 52, 36); c.beginPath(); c.arc(0, -30, 28, Math.PI, 0); c.fill(); c.save(); c.translate(0, -34); c.rotate(-0.9 + 0.14 * Math.sin(t * 0.2)); c.fillStyle = lit; c.globalAlpha = 0.85; c.fillRect(6, -4.5, 34, 9); c.restore(); c.fillStyle = '#ffcf9a'; c.fillRect(-6, -10, 7, 13); c.fillStyle = col; c.fillRect(26, -14, 34, 20); c.fillStyle = '#ffcf9a'; c.fillRect(38, -8, 5, 5); c.fillRect(48, -8, 5, 5); },
};

/**
 * Whatever stands near here, a long way back. It belongs to the painted country: out at sea it is on the water between the two rows of icebergs, on land it is on the flat
 * in front of the last hills. It slides and rises exactly as anything at that distance does, so it never seems to float.
 */
export function drawSights(c, v, course, look, lift) {
  const s = course.def.sight; if (!s || !SIGHTS[s]) return; const u = v.H / 400, far = look.land[look.land.length - 2], near = look.land[look.land.length - 1], sea = near.kind === 'bergs';
  const par = sea ? (far.par + near.par) / 2 : near.par * 1.12, Y = sea ? (far.base + near.base) / 2 * u : (near.base + 9 - (look.knoll || 0)) * u + lift * (0.2 + 0.25 * near.par);
  for (const [a, b] of course.sightsAt) {
    const X = v.W * 0.6 + ((a + b) / 2 - v.camX) * par; if (X < -160 || X > v.W + 200) continue; c.save(); c.translate(X, Y); c.scale(0.92 * u, 0.92 * u);
    const col = s === 'domes' ? mix(look.ridges[2], look.ridges[0], 0.55) : s === 'ship' ? mix(look.ridges[0], look.snow[1], 0.6) : look.ridges[2];
    if (sea && s !== 'whale') { // a low black skerry with the swell breaking on it, and its shadow on the water
      c.fillStyle = alpha(col, 0.28); for (let i = 0; i < 7; i++) c.fillRect(-46 + 9 * Math.sin(i * 2.6 + v.t * 0.9) + i * 3, 8 + i * 4.2, 100 - i * 9, 1.6);
      c.fillStyle = col; line(c, [[-64, 7], [-52, 0], [-34, -3], [-22, -1], [-8, -7], [30, -7], [44, -2], [58, 1], [76, 7]]); c.fill(); c.fillStyle = alpha(look.snow[0], 0.75); for (const [x, w] of [[-66, 26], [-18, 34], [38, 40]]) c.fillRect(x + 2 * Math.sin(v.t * 0.8 + x), 6, w, 1.6);
      c.translate(8, -8);
    } else if (!sea) { c.fillStyle = mix(near.mist, look.snow[1], 0.22); c.beginPath(); c.moveTo(-150, 9); c.bezierCurveTo(-90, 7, -70, 0, 0, 0); c.bezierCurveTo(80, 0, 100, 7, 170, 9); c.fill();
      if (look.knoll) { const h = look.knoll + 40; c.beginPath(); c.moveTo(-420, h); c.bezierCurveTo(-250, h * 0.5, -170, 0, 0, 0); c.bezierCurveTo(170, 0, 260, h * 0.5, 440, h); c.fill(); } }
    SIGHTS[s](c, v.t, col, look.snow[0]); c.restore();
  }
}
