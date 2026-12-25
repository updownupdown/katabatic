// The skier and the kite, drawn in one place: the ride, the menus, the posters and the app icon all use these.
import { clamp, lerp, mix, TAU } from './util.js';
import { LINE, HAND } from './course.js';

export const CORAL = '#ff5a43', CREAM = '#ffe9cf', INK = '#04100f';
/** The rider's own colour, for scarf and helmet: never the kite's, never the skis', and clear of the sky it is seen against. The skis stay coral, so one end of the body is always up and the other down. */
const TEAL = '#1fe0d0', GOLDEN = '#ffd83d', ROSE = '#ff7fd0';
export const scarfFor = (kite, look) => (look?.scarf === 'gold' ? (kite === 'albatross' ? ROSE : GOLDEN) : TEAL);
export const WINGS = {
  ember: { top: '#ffb39a', main: '#ff5a43', dull: '#8a4a44', rib: '#6f231c' },
  tern: { top: '#ffffff', main: '#dfe9ea', dull: '#8b9c9c', rib: '#3c4f52' },
  albatross: { top: '#ffd98c', main: '#f2a32c', dull: '#8a6c3b', rib: '#6a4210' },
  gale: { top: '#d3b8ff', main: '#8c62e8', dull: '#5a4b7c', rib: '#33206b' },
};
/** How big the skier is drawn when a metre is k wide: smaller views shrink the figure less than the land. */
export const figureSize = k => k / 11 * 1.42 * Math.pow(9.3 / k, 0.42);
export const kiteSize = (k, on = 1, g = 0, kick = 0) => k * 3.5 * Math.pow(9.3 / k, 0.3) * (0.8 + 0.22 * on + 0.1 * g * on + 0.1 * kick);

/**
 * The skier, standing at (X, Y). rot: the skis' tilt on screen. squat 0 to 1, lean: how far back the body hangs.
 * th: where the kite is. fwd: a forward tuck. vx, vy: which way the air goes past the scarf. spin: turn about the hips.
 * Gives back where the hands are.
 */
export function drawSkier(c, o) {
  const { X, Y, s, rot, squat, lean, th, t, vx, vy = 0, fwd = 0, spin = 0, look, kite } = o, ink = look.ink || INK, SCARF = scarfFor(kite, look), edge = mix(SCARF, '#04100f', 0.72);
  c.save(); c.translate(X, Y); if (spin > 0) c.translate(0, -13 * s); c.rotate(rot); if (spin > 0) c.translate(0, 13 * s); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  const a0 = c.globalAlpha; c.beginPath(); c.moveTo(-17, -1.5); c.lineTo(15, -1.5); c.quadraticCurveTo(20, -2, 23, -6); c.globalAlpha = 0.6 * a0; c.strokeStyle = ink; c.lineWidth = 5; c.stroke(); c.globalAlpha = a0; c.strokeStyle = CORAL; c.lineWidth = 3.2; c.stroke();
  const leg = 15.5 * (1 - 0.46 * squat), hip = [1 - Math.sin(lean) * leg - squat * 2, -3 - Math.cos(lean) * leg], bend = Math.sqrt(Math.max(1, 68 - leg * leg / 4)), knee = [(1 + hip[0]) / 2 + Math.cos(lean) * bend, (hip[1] - 3) / 2 - Math.sin(lean) * bend * 0.6];
  const back = lean * 0.75 - squat * 0.5 - fwd * 0.55, sh = [hip[0] - Math.sin(back) * 14, hip[1] - Math.cos(back) * 14], head = [sh[0] + 1.5 - Math.sin(back) * 4, sh[1] - 6.3];
  const reach = th + rot, ha = [sh[0] + Math.cos(reach) * 12.5, sh[1] + 2 - Math.sin(reach) * 12.5];
  const limbs = w => { c.lineWidth = 6 + w; c.beginPath(); c.moveTo(1, -3); c.lineTo(knee[0], knee[1]); c.lineTo(hip[0], hip[1]); c.stroke(); c.lineWidth = 8.5 + w; c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0], sh[1]); c.stroke(); c.lineWidth = 4 + w; c.beginPath(); c.moveTo(sh[0], sh[1] + 1); c.lineTo(ha[0], ha[1]); c.stroke(); };
  // The scarf streams from the neck: two tails, wide at the knot and thin at the end, with a dark edge so it shows on any sky.
  const wave = (f, q) => Math.sin(t * 17 - f * 5.5 + q) * f, fl = 10 + vx * 0.72, nx = sh[0] - 0.5, ny = sh[1] - 1.5;
  // It trails the way the air goes past, whichever way up the body is.
  const sp = Math.max(1, Math.hypot(vx, vy)), ax = -vx / sp, ay = vy / sp, cr = Math.cos(rot), sr = Math.sin(rot), dx = ax * cr + ay * sr, dy = ay * cr - ax * sr;
  const tail = (len, q0, drop, w) => { c.beginPath(); for (let i = -6; i <= 6; i++) { const f = 1 - Math.abs(i) / 6, q = drop * f + wave(f, q0) * 5 + Math.sign(i || 1) * w * (1 - f * 0.55); c.lineTo(nx + dx * f * len + dy * q, ny + dy * f * len - dx * q); } c.closePath(); };
  c.lineWidth = 1.5; c.strokeStyle = edge; tail(fl * 0.72, 1.7, 5, 1.9); c.fillStyle = mix(SCARF, '#04100f', 0.28); c.stroke(); c.fill(); tail(fl, 0, -1, 2.3); c.fillStyle = SCARF; c.stroke(); c.fill();
  if (look.rim) { c.strokeStyle = look.rim; limbs(2.4); } c.strokeStyle = ink; limbs(0);
  c.strokeStyle = look.snow[0]; c.lineWidth = 1.3; c.beginPath(); c.moveTo(hip[0] - 4, hip[1]); c.lineTo(sh[0] - 4, sh[1]); c.stroke();
  c.fillStyle = edge; c.beginPath(); c.arc(head[0], head[1], 5.9, 0, TAU); c.fill(); c.fillStyle = SCARF; c.beginPath(); c.arc(head[0], head[1], 5.1, 0, TAU); c.fill(); c.fillStyle = ink; c.beginPath(); c.roundRect(head[0] + 0.6, head[1] - 2, 5, 3.4, 1.4); c.fill();
  c.strokeStyle = SCARF; c.lineWidth = 3.4; c.beginPath(); c.moveTo(sh[0] - 2.6, sh[1] - 1.4); c.lineTo(sh[0] + 3, sh[1] - 0.6); c.stroke();
  c.restore();
  const off = spin > 0 ? -13 * s : 0, cb = Math.cos(rot), sb = Math.sin(rot), hx = ha[0] * s, hy = ha[1] * s - off;
  return [X + hx * cb - hy * sb, Y + off + hx * sb + hy * cb];
}

/** The kite at (x, y), r across, turned by q0, with its lines to the hands. on: 1 flying, 0 fallen slack. load: how hard it pulls. */
export function drawKite(c, o) {
  const { x, y, r, q0, hand, look, on = 1, load = 0.8, hum = 0, t = 0 } = o, wing = WINGS[o.kite] || WINGS.ember, cq = Math.cos(q0), sq = Math.sin(q0), a0 = c.globalAlpha;
  const deep = 0.5 + 0.4 * on, loc = (a, b) => [x + a * cq - b * sq, y + a * sq + b * cq], A = [-r * 0.45, -r * 1.02], B = [-r * 0.45, r * 1.02], rope = (0.7 + 0.55 * on * load) * (o.thin ?? 1); c.beginPath();
  for (const p of [A, B]) { const e = loc(...p); c.moveTo(hand[0], hand[1]); c.quadraticCurveTo((hand[0] + e[0]) / 2, (hand[1] + e[1]) / 2 + (1 - on) * 22 + Math.max(0, 0.75 - load) * 13 + Math.sin(t * 70 + p[1]) * 2.2 * hum, e[0], e[1]); }
  // Thin lines, so on a pale sky they get a faint dark edge to be seen by.
  if (look.hud) { c.strokeStyle = look.hud; c.globalAlpha = 0.3 * a0; c.lineWidth = rope + 1.3; c.stroke(); }
  c.strokeStyle = on > 0.5 ? CREAM : mix(CREAM, look.ridges[0], 0.45); c.globalAlpha = (0.6 + 0.2 * on + 0.2 * on * Math.min(1, load)) * a0; c.lineWidth = rope; c.stroke(); c.globalAlpha = a0;
  const draw = (q, i, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(...loc(...A)); c.bezierCurveTo(...loc(r * q, -r * 0.95), ...loc(r * q, r * 0.95), ...loc(...B)); c.bezierCurveTo(...loc(r * i, r * 0.72), ...loc(r * i, -r * 0.72), ...loc(...A)); c.fill(); };
  draw(deep * 0.88, 0.02, mix(wing.dull, wing.main, on)); draw(deep * 0.88, deep * 0.6, mix(wing.dull, wing.top, 0.35 + 0.65 * on));
  c.strokeStyle = wing.rib; c.lineWidth = 1.2 * (o.thin ?? 1); c.beginPath(); for (const f of [-0.55, -0.2, 0.2, 0.55]) { const b = 1 - f * f; c.moveTo(...loc(r * (deep * 0.58 * b - 0.02), r * f)); c.lineTo(...loc(r * 0.02 * b - r * 0.3 * f * f, r * f * 0.86)); } c.stroke();
}

/** Skier and kite together, just as they look in a ride when a metre is k wide. For still pictures and the menus. */
export function drawRider(c, { x, y, k, th = 0.5, look, kite = 'ember', slope = 0, vx = 30, t = 0, line = LINE, size = 1, air = false }) {
  const s = figureSize(k) * size, hand = drawSkier(c, { X: x, Y: y, s, rot: -Math.atan(slope), squat: air ? 0.05 : 0.22, lean: clamp(0.62 - th * 0.45, 0, 0.6), th, t, vx, look, kite });
  const kx = x + line * Math.cos(th) * k, ky = y - (HAND + line * Math.sin(th)) * k; drawKite(c, { x: kx, y: ky, r: kiteSize(k, 1, th * 0.5) * size, q0: -th, hand, look, kite, t }); return [kx, ky];
}
