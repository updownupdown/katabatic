// Draws the ice, the skier and the kite, and decides how far back the camera stands.
import { clamp, lerp, ease, hash, smooth, mix, alpha, TAU } from './util.js';
import { LINE } from './course.js';
import { makeSky } from './sky.js';
import { makeWeather } from './weather.js';
import { drawSights } from './sights.js';

export const CORAL = '#ff5a43', CREAM = '#ffe9cf', INK = '#04100f';
const WIDE = 108;                 // metres across the screen on easy ground
const LEVEL = 0.7;               // height of the ground line on screen, from the top
const SKIER_AT = 0.25;           // where he stands, as a share of the width

export const WINGS = {
  ember: { top: '#ffb39a', main: '#ff5a43', dull: '#8a4a44', rib: '#6f231c' },
  tern: { top: '#ffffff', main: '#dfe9ea', dull: '#8b9c9c', rib: '#3c4f52' },
  albatross: { top: '#ffd98c', main: '#f2a32c', dull: '#8a6c3b', rib: '#6a4210' },
  gale: { top: '#d3b8ff', main: '#8c62e8', dull: '#5a4b7c', rib: '#33206b' },
};

export function makeView(sim, look, opt = {}) {
  const { course } = sim, { land, windA, windS } = course;
  const sky = makeSky(look), weather = makeWeather(look), wing = WINGS[opt.kite] || WINGS.ember;
  const S = look.snow, streakCol = look.streak || CREAM;
  const v = { W: 890, H: 400, k: 9, camX: 0, camY: 0, x0: 0, x1: 0, t: 0, px: null, py: null, wx: null };
  let span = opt.span || WIDE, spanV = 0, camY = course.even(0), shake = 0, kick = 0, glow = sim.flow, ribbonOn = 0, trailT = 0, dustT = 0;
  const dust = [], chips = [], sparks = [], words = [], trail = [];
  let hs = new Float32Array(400);

  v.wx = X => v.camX + (X - v.W * SKIER_AT) / v.k;
  v.px = x => v.W * SKIER_AT + (x - v.camX) * v.k;
  v.py = y => v.H * LEVEL - (y - v.camY) * v.k;

  const say = (text, big) => { if (opt.quiet) return; words.length = 0; words.push({ text, t: 0, big }); };
  const puff = (n, vy, r = 1) => { for (let i = 0; i < n && dust.length < 110; i++) { const a = Math.random(), b = Math.random(); dust.push({ x: sim.x - 1 - a * 1.6, y: sim.y + 0.15, vx: sim.vx * (0.25 + 0.35 * b), vy: 0.8 + b * vy, l: 0.35 + a * 0.45, r }); } };

  /** Turn what the physics reported into snow, sparks and words. */
  function react(e) {
    switch (e.type) {
      case 'pop': puff(6 + e.v * 4, 5 + e.v * 2); if (e.v === 2) kick = Math.max(kick, 0.6); break;
      case 'loop': kick = 1; shake = Math.max(shake, 0.25); break;
      case 'silk': puff(12, 4); kick = Math.max(kick, 0.7); say('Clean'); break;
      case 'land': puff(clamp(e.v * 0.7, 3, 14), 6); shake = Math.max(shake, clamp(e.v * 0.012, 0, 0.3)); break;
      case 'heavy': puff(22, 10, 1.3); shake = Math.max(shake, 0.6); break;
      case 'flipped': say(e.v > 1 ? e.v + ' flips' : 'Flip'); kick = 1; break;
      case 'tumble': puff(24, 9, 1.3); shake = 1; say('Tumbled'); break;
      case 'ledge': puff(14, 7); shake = Math.max(shake, 0.25 + e.v * 0.12); say(['Just short', 'Upper ledge', 'Second ledge', 'Third ledge', 'Lower ledge', 'The bottom'][Math.min(e.v, 5)]); break;
      case 'full': sky.surge(); break;
      case 'light': for (let i = 0; i < 5; i++) sparks.push({ x: e.x, y: e.y, vx: sim.vx * 0.6 + (Math.random() - 0.5) * 14, vy: (Math.random() - 0.3) * 12, l: 0.5 }); break;
      case 'smash': case 'clip': case 'crash': {
        const b = e.v, y = land(b.x), n = e.type === 'clip' ? 8 : 18;
        for (let i = 0; i < n; i++) chips.push({ x: b.x + Math.random() * 2 - 1, y: y + Math.random() * b.h, vx: sim.vx * (0.4 + Math.random() * 0.8), vy: 3 + Math.random() * 11, l: 0.8 + Math.random() * 0.5, r: 3 + Math.random() * 5, a: Math.random() * 6 });
        shake = e.type === 'crash' ? 1 : 0.5; say(e.type === 'smash' ? 'Smashed' : e.type === 'clip' ? 'Clipped it' : 'Into the ice'); break;
      }
    }
  }

  /** How much ground should be in view: more when fast, far more when a big jump is coming. */
  function wantSpan() {
    const { x } = sim, speed = Math.hypot(sim.vx, sim.vy);
    let want = WIDE + clamp((speed - 24) * 1.5, 0, 26), sure = 0;
    for (const g of course.gaps) {
      if (g.far + 30 < x) continue;
      if (g.lip - x > 75 + speed * 4.4) break;
      // Have the whole jump on screen, landing included, well before the lip.
      const need = (g.far + 26 - Math.min(x, g.lip)) / (1 - SKIER_AT) * 1.04, near = smooth(75 + speed * 4.4, 30 + speed * 2.5, g.lip - x);
      const w = lerp(want, clamp(need, want, 206), near);
      if (w > want) { want = w; sure = near; }
    }
    const high = sim.y - course.even(x);
    if (high > 6) want = Math.max(want, Math.min(210, WIDE + (high - 6) * 4.2));
    return { want, sure };
  }

  function camera(dt) {
    const { want } = wantSpan(), rate = want > span ? 1.9 : 1.05;
    // A critically damped spring: it starts and stops softly, so you never notice it move.
    spanV += ((want - span) * rate * rate - 2 * rate * spanV) * dt; span += spanV * dt;
    v.k = v.W / span;
    const ahead = lerp(course.even(sim.x + 14), course.even(sim.x + span * 0.38), 0.4), high = sim.y - course.even(sim.x);
    const pit = course.gapAt(sim.x) && high < -2 ? high * 0.55 : 0;
    const goal = lerp(ahead, course.even(sim.x), 0.5) + clamp(high, 0, 40) * 0.52 + pit;
    camY = lerp(camY, goal, ease(high > 0 ? 6 : 4, dt));
    v.camX = sim.x; v.camY = camY + v.H * -0.02 / v.k;
    v.x0 = v.wx(-10); v.x1 = v.wx(v.W + 10);
  }

  function step(dt) {
    v.t += dt; shake = Math.max(0, shake - dt * 2.6); kick = Math.max(0, kick - dt * 2.8);
    glow = lerp(glow, sim.flow, ease(1.6, dt)); ribbonOn = lerp(ribbonOn, clamp((sim.match - 0.35) / 0.5, 0, 1), ease(7, dt));
    if (sim.ground && (dustT += dt) > 0.02) { dustT = 0; const deep = course.within(course.powder, sim.x); if (sim.vx > 15 || deep) puff(deep ? 2 : 1, 2 + sim.vx * 0.12 + (deep ? 4 : 0) + sim.crouch * 2); }
    for (const l of [dust, chips, sparks]) for (let i = l.length; i--;) { const p = l[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= (l === sparks ? 5 : 16) * dt; if (p.l < 0) l.splice(i, 1); }
    for (let i = words.length; i--;) if ((words[i].t += dt) > 1.1) words.splice(i, 1);
  }

  const kiteAt = (x, y, a) => [x + LINE * Math.cos(a), y + 1.7 + LINE * Math.sin(a)];

  function ground(c) {
    const { W, H, k, x0, x1, px, py } = v, st = 1.0 * Math.max(1, 7.5 / k), i0 = Math.floor(x0 / st), n = Math.ceil(x1 / st) - i0 + 2;
    if (hs.length < n) hs = new Float32Array(n + 50);
    for (let i = 0; i < n; i++) hs[i] = land((i0 + i) * st);
    // the far wall of each chasm, seen behind the drop
    for (const g of course.gaps) if (g.lip < x1 && g.far > x0) {
      const yt = Math.min(py(g.top), py(g.y)), yb = py(g.top - g.depth), q = c.createLinearGradient(0, yt, 0, yb + 10);
      q.addColorStop(0, look.pit[0]); q.addColorStop(1, look.pit[1]);
      c.fillStyle = q; c.beginPath(); c.moveTo(px(g.lip) - 1, py(g.top) + 2);
      const m = 9; for (let j = 1; j < m; j++) c.lineTo(px(lerp(g.lip, g.far, j / m)), py(lerp(g.top, g.y, j / m)) + (j % 2 ? 0.95 : 0.3) * k + hash(g.lip + j) * k * 1.1 * Math.sin(Math.PI * j / m));
      c.lineTo(px(g.far) + 1, py(g.y) + 2); c.lineTo(px(g.far), yb + 30); c.lineTo(px(g.lip), yb + 30); c.fill();
      c.strokeStyle = look.pit[2]; c.lineWidth = 1; c.globalAlpha = 0.5; c.beginPath();
      for (let j = 1; j < 5; j++) { const f = j / 5, y = lerp(yt + 2.4 * k, yb, f); c.moveTo(px(g.lip + 1.5), y); c.quadraticCurveTo(px(lerp(g.lip, g.far, 0.4)), y + 5 * Math.sin(j * 3), px(lerp(g.lip, g.far, 0.95 - f * 0.55)), y - 3); }
      c.stroke(); c.globalAlpha = 1;
    }
    const crest = mix(S[0], sky.look.aurora.colours[0][0], glow * 0.3);
    const depth = [0, 0.6, 2.4, 5.6, 10], wob = [0, 0, 0.3, 0.7, 1.1];
    for (let b = 0; b < 5; b++) {
      c.fillStyle = b === 0 ? crest : b === 1 ? mix(S[1], sky.look.aurora.colours[0][1], glow * 0.26) : S[b]; c.beginPath(); c.moveTo(px(i0 * st), H + 20);
      for (let i = 0; i < n; i++) { const x = (i0 + i) * st; c.lineTo(px(x), py(hs[i] - depth[b] - (wob[b] ? wob[b] * Math.sin(x / 9 + b * 2) : 0))); }
      c.lineTo(px((i0 + n - 1) * st), H + 20); c.fill();
    }
    const line = (a, b, d = 0) => { const s0 = Math.max(a, x0), s1 = Math.min(b, x1); if (s1 <= s0) return false; c.beginPath(); c.moveTo(px(s0), py(land(s0) - d)); for (let q = s0 + st; q < s1; q += st) c.lineTo(px(q), py(land(q) - d)); c.lineTo(px(s1), py(land(s1) - d)); return true; };
    c.lineJoin = 'round'; c.lineCap = 'butt';
    for (const [a, b] of course.glaze) { if (line(a, b, 0.24)) { c.strokeStyle = look.ice[1]; c.lineWidth = 0.52 * k; c.stroke(); } if (line(a, b, 0.02)) { c.strokeStyle = '#f2fdff'; c.lineWidth = 1.5; c.stroke(); } }
    for (const [a, b] of course.powder) if (b > x0 && a < x1) quilt(c, a, b);
    // the landing curve of each chasm, and the edge you jump from
    for (const g of course.gaps) if (line(g.far - 0.6, g.far + 22 + g.shelves.length * 8, 0.1)) { c.strokeStyle = streakCol; c.globalAlpha = 0.85; c.lineWidth = Math.max(2, 0.26 * k); c.stroke(); c.globalAlpha = 1; }
    for (const l of course.lips) if (l.kind !== 'roll' && line(l.x - 7, l.x, 0.12)) { c.strokeStyle = CORAL; c.lineWidth = Math.max(2.4, 0.3 * k); c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt'; }
    // ledge edges catch the light
    for (const g of course.gaps) if (g.lip < x1 && g.far > x0) for (const q of g.shelves) if (line(q - 1.5, q + 5, 0.08)) { c.strokeStyle = crest; c.lineWidth = Math.max(1.5, 0.2 * k); c.stroke(); }
    c.strokeStyle = S[1]; c.lineWidth = 1.1; c.globalAlpha = 0.65; c.beginPath();
    for (let q = Math.ceil(x0 / 7) * 7; q < x1; q += 7) if (!course.gapAt(q) && !course.gapAt(q + 3)) { const d = 1.1 + hash(q) * 0.7; c.moveTo(px(q), py(land(q) - d)); c.lineTo(px(q + 1.6 + hash(q + 1) * 2), py(land(q + 2) - d)); }
    c.strokeStyle = mix(S[1], S[0], 0.5); c.stroke(); c.globalAlpha = 1;
  }

  /** Wind-cut drifts: a long back and a sharp lee side, each with its own shadow. */
  function quilt(c, a, b) {
    const { x0, x1, k, px, py } = v, s0 = Math.max(a, x0), s1 = Math.min(b, x1), lit = mix(S[0], '#ffffff', 0.6), shade = mix(S[0], S[1], 0.5);
    c.fillStyle = lit; c.beginPath(); c.moveTo(px(s0), py(land(s0) + 0.15));
    for (let q = s0; q < s1; q += 1.5) c.lineTo(px(q), py(land(q) + 0.18)); c.lineTo(px(s1), py(land(s1) + 0.15));
    for (let q = s1; q > s0; q -= 1.5) c.lineTo(px(q), py(land(q) - 1.5)); c.fill();
    for (let q = a, j = 0; q < b - 3; j++) {
      const w = 7 + hash(a + j) * 7, u = q + w, hh = 0.7 + hash(a + j * 3);
      if (u > x0 - 2 && q < x1 + 2) {
        const T = [px(q + w * 0.78), py(land(q + w * 0.78) + hh)], E = [px(u) + 2, py(land(u)) + 3], M = [px(q + w * 0.84), py(land(q + w * 0.9) + hh * 0.15)];
        c.fillStyle = lit; c.beginPath(); c.moveTo(px(q) - 2, py(land(q)) + 3); c.quadraticCurveTo(px(q + w * 0.55), py(land(q + w * 0.55) + hh * 0.7), T[0], T[1]); c.quadraticCurveTo(M[0], M[1], E[0], E[1]); c.fill();
        c.fillStyle = shade; c.beginPath(); c.moveTo(T[0], T[1]); c.quadraticCurveTo(M[0], M[1], E[0], E[1]); c.quadraticCurveTo(px(q + w * 0.7), py(land(q + w * 0.7) - 0.1), T[0], T[1]); c.fill();
      }
      q = u;
    }
  }

  function things(c) {
    const { x0, x1, k, px, py, t } = v;
    // marker poles: the eye reads speed off them
    const ph = Math.max(11, 1.5 * k);
    c.strokeStyle = look.ink || INK; c.lineWidth = Math.max(1.2, 0.18 * k); c.beginPath();
    for (let q = Math.ceil(x0 / 26) * 26; q < x1; q += 26) if (q > 0 && !course.gaps.some(g => q > g.lip - 30 && q < g.far + 4)) { c.moveTo(px(q), py(land(q))); c.lineTo(px(q), py(land(q)) - ph); }
    c.stroke();
    for (const l of course.lips) if (l.kind !== 'roll' && l.x > x0 - 5 && l.x - 9 < x1) for (const o of l.kind === 'gap' ? [-26, -13, 0] : [0]) {
      const X = px(l.x + o - 0.3), Y = py(land(l.x + o - 0.3)), f = Math.max(17, 2.7 * k);
      c.strokeStyle = look.ink || INK; c.lineWidth = Math.max(1.4, 0.2 * k); c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - f); c.stroke();
      c.fillStyle = CORAL; c.beginPath(); c.moveTo(X, Y - f); c.quadraticCurveTo(X + f * 0.3, Y - f * 1.04 + Math.sin(t * 9 + o) * 2, X + f * 0.66, Y - f * 0.8 + Math.sin(t * 9 + 1 + o) * 2); c.lineTo(X, Y - f * 0.56); c.fill();
    }
    for (const b of course.ice) {
      if (b.broken || b.x < x0 - 3 || b.x > x1 + 3) continue;
      const X = px(b.x), Y = py(land(b.x)) + 3, s = k * b.h / 3.1, w = k * 1.05, m = b.seed % 2 ? 1 : -1;
      const P = [[-1.3, 0], [-1.05, 2], [-0.2, 3.1], [0.85, 2.5], [1.35, 0]].map(([a, h]) => [X + a * w * m, Y - h * s]);
      const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); for (const q of pts) c.lineTo(q[0], q[1]); c.fill(); };
      const mid = [X + 0.05 * w * m, Y - 1.9 * s], foot = [X + 0.15 * w * m, Y];
      poly(look.ice[0], P); poly('#d9fbff', [P[1], P[2], P[3], mid]); poly(look.ice[1], [mid, P[3], P[4], foot]);
    }
    hut(c, course.len + 8);
  }

  function hut(c, x) {
    const { px, py, k, t } = v, X = px(x), Y = py(land(x)); if (X > v.W + 200 || X < -200) return;
    const s = Math.max(0.72, k / 9.5), ink = look.ink || INK;
    c.save(); c.translate(X, Y); c.scale(s, s);
    c.fillStyle = CREAM; c.globalAlpha = 0.14; c.beginPath(); c.moveTo(-26, -32); c.lineTo(-160, 0); c.lineTo(-120, 12); c.lineTo(-26, -19); c.fill(); c.globalAlpha = 1;
    c.fillStyle = ink; c.beginPath(); c.moveTo(-44, 6); c.lineTo(-40, -42); c.lineTo(0, -70); c.lineTo(46, -42); c.lineTo(48, 6); c.fill();
    c.fillStyle = S[0]; c.beginPath(); c.moveTo(-47, -38); c.quadraticCurveTo(-10, -78, 0, -76); c.quadraticCurveTo(20, -74, 53, -38); c.lineTo(0, -66); c.fill();
    c.fillStyle = CREAM; c.fillRect(-26, -32, 15, 13); c.fillRect(12, -32, 15, 13);
    c.fillStyle = S[0]; c.globalAlpha = 0.35; for (let i = 0; i < 4; i++) { const u = (t * 0.35 + i / 4) % 1; c.beginPath(); c.arc(26 + u * 46, -66 - u * 34, 3 + u * 9, 0, TAU); c.fill(); }
    c.restore();
  }

  function lights(c) {
    const { x0, x1, k, px, py, t } = v, r = Math.max(2.3, 0.34 * k), a = look.aurora.colours[0][0];
    for (const pass of [0, 1]) {
      c.fillStyle = pass ? '#ffffff' : a; c.globalAlpha = pass ? 0.95 : 0.3; c.beginPath();
      for (const l of course.lights) { if (l.got || l.x < x0) continue; if (l.x > x1) break; const X = px(l.x), Y = py(l.y), q = (pass ? 0.8 : 2.3) * r * (1 + 0.12 * Math.sin(t * 4 + l.x)); c.moveTo(X + q, Y); c.arc(X, Y, q, 0, TAU); }
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** The wind line: where the kite wants to be, now and for the next few seconds. */
  function ribbon(c, hand) {
    const { px, py, k } = v, lead = sim.y + 1.7 - (course.even(sim.x) + 1.7), n = 34, reach = Math.min(74, span * 0.62);
    const P = [];
    for (let i = 0; i <= n; i++) {
      const d = -3 + (reach + 3) * i / n, x = sim.x + d, w = windA(x), y = course.even(x) + 1.7 + lead * Math.exp(-Math.max(0, d) / 22);
      P.push([px(x + LINE * Math.cos(w)), py(y + LINE * Math.sin(w)), windS(x), d]);
    }
    const col = mix(streakCol, look.aurora.colours[0][0], glow);
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < n; i += 3) {
      const p = P[i], fade = smooth(reach, reach * 0.45, p[3]) * smooth(-3, 1, p[3]);
      if (fade < 0.02) continue;
      const seg = () => { c.beginPath(); c.moveTo(p[0], p[1]); for (let j = 1; j <= 3 && i + j <= n; j++) c.lineTo(P[i + j][0], P[i + j][1]); c.stroke(); };
      c.globalAlpha = (0.07 + 0.06 * ribbonOn) * fade; c.lineWidth = Math.max(5, k * (0.9 + 1.7 * clamp(p[2] - 0.9, 0, 0.7))); c.lineCap = 'butt'; seg();
      c.globalAlpha = (0.34 + 0.22 * ribbonOn) * fade; c.lineWidth = 1.5; c.lineCap = 'round'; seg();
    }
    c.globalAlpha = 1;
  }

  /** The kite leaves light behind it once you are in flow. */
  function wake(c) {
    if (trail.length < 3) return;
    const cols = look.aurora.colours, { px, py, k } = v;
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let j = 0; j < 3; j++) {
      const on = clamp(glow * 3.2 - 0.35 - j * 0.75, 0, 1); if (on <= 0) continue;
      const cs = cols[Math.min(j, cols.length - 1)], w = k * (0.55 + 0.35 * j);
      c.strokeStyle = cs[j === 1 ? 1 : 0]; c.lineWidth = w;
      const o = (j - 1) * k * 0.8, m = trail.length, chunk = 2;
      for (let i = 0; i < m - 1; i += chunk) {
        const u = i / m; c.globalAlpha = on * 0.5 * u * u; c.beginPath();
        for (let q = i; q <= Math.min(m - 1, i + chunk); q++) c.lineTo(px(trail[q][0]), py(trail[q][1]) + o * (0.4 + 0.6 * (1 - q / m)) + Math.sin(trail[q][0] * 0.16 + j * 2 + v.t * 2) * k * 0.35 * (1 - q / m));
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  function skier(c) {
    const { k, px, py, t } = v, X = px(sim.x), Y = py(sim.y), s = k / 11 * 1.42 * Math.pow(9.3 / k, 0.42), tumble = sim.down > 0.3;
    const squat = clamp(sim.crouch * 0.95 + kick * 0.15 + sim.dive * 0.2, 0, 1), th = sim.th, back = clamp(sim.pull * 0.026 * Math.max(0.2, Math.cos(th)) - sim.dive * 0.7, -0.4, 0.9);
    const u = sim.flip, spin = u > 0 ? sim.flipDir * TAU * (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)) : 0, rot = -sim.body + spin + (tumble ? Math.sin(t * 22) * 0.4 : 0);
    c.save(); c.translate(X, Y); if (u > 0) c.translate(0, -13 * s); c.rotate(rot); if (u > 0) c.translate(0, 13 * s); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
    const ink = look.ink || INK;
    c.strokeStyle = CORAL; c.lineWidth = 3; c.beginPath(); c.moveTo(-17, -1.5); c.lineTo(15, -1.5); c.quadraticCurveTo(20, -2, 23, -6); c.stroke();
    const hip = [-3 - squat * 5 - back * 6, -15 + squat * 6], knee = [5 + squat * 3 - Math.max(0, back), -10 + squat * 2], sh = [hip[0] - 1 - back * 10 + squat * 6, hip[1] - 13 + Math.max(0, back) * 5 + squat * 2.5], head = [sh[0] + 1.5, sh[1] - 6.5];
    c.strokeStyle = ink; c.lineWidth = 6; c.beginPath(); c.moveTo(1, -3); c.lineTo(knee[0], knee[1]); c.lineTo(hip[0], hip[1]); c.stroke(); c.lineWidth = 8.5; c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0], sh[1]); c.stroke();
    c.strokeStyle = S[0]; c.lineWidth = 1.3; c.beginPath(); c.moveTo(hip[0] - 4, hip[1]); c.lineTo(sh[0] - 4, sh[1]); c.stroke();
    const ha = [sh[0] + 12, sh[1] + 5 - Math.sin(th) * 9]; c.strokeStyle = ink; c.lineWidth = 4; c.beginPath(); c.moveTo(sh[0], sh[1] + 1); c.lineTo(ha[0], ha[1]); c.stroke();
    c.fillStyle = CORAL; c.beginPath(); c.arc(head[0], head[1], 4.6, 0, TAU); c.fill(); c.fillStyle = CREAM; c.fillRect(head[0] + 1.6, head[1] - 1.8, 3.4, 3);
    const fl = 8 + sim.vx * 0.7; c.strokeStyle = CORAL; c.lineWidth = 2.6; c.beginPath(); c.moveTo(sh[0] - 1, sh[1] - 1); c.quadraticCurveTo(sh[0] - fl * 0.5, sh[1] - 2 + Math.sin(t * 19) * 3, sh[0] - fl, sh[1] + 1 + Math.sin(t * 19 + 1.4) * 4); c.stroke();
    c.restore();
    const off = u > 0 ? -13 * s : 0, cb = Math.cos(rot), sb = Math.sin(rot), hx = ha[0] * s, hy = ha[1] * s - off;
    return { hand: [X + hx * cb - hy * sb, Y + off + hx * sb + hy * cb], s, X, Y };
  }

  function kite(c, body) {
    const { k, px, py, t } = v, { hand } = body, th = sim.th, on = clamp((sim.match - 0.3) / 0.5, 0, 1), g = clamp((sim.amp - 1) / 0.5, 0, 1);
    let [wx, wy] = kiteAt(sim.x, sim.y, th), turn = 0;
    if (sim.loop > 0) { const u = 1 - sim.loop / 0.55; turn = sim.loopDir * u * TAU; const r = 3.4; wx += Math.cos(th) * r - Math.cos(th - turn) * r; wy += Math.sin(th) * r - Math.sin(th - turn) * r; }
    const KX = px(wx), KY = py(wy);
    if ((trailT += 1) % 2 === 0) { trail.push([wx, wy]); if (trail.length > 54) trail.shift(); }
    const flap = (1 - on) * Math.sin(t * 40) * 0.13, q0 = -th + flap + sim.om * 0.02 + turn, cq = Math.cos(q0), sq = Math.sin(q0);
    const r = k * 3.5 * Math.pow(9.3 / k, 0.3) * (0.8 + 0.22 * on + 0.1 * g * on + 0.1 * kick), deep = 0.5 + 0.4 * on, loc = (a, b) => [KX + a * cq - b * sq, KY + a * sq + b * cq], A = [-r * 0.45, -r * 1.02], B = [-r * 0.45, r * 1.02];
    c.strokeStyle = on > 0.5 ? CREAM : mix(CREAM, look.ridges[0], 0.45); c.lineWidth = 0.8 + on + (sim.burst > 0 ? 1.2 : 0); c.globalAlpha = 0.45 + 0.5 * on; c.beginPath();
    for (const p of [A, B]) { const e = loc(...p); c.moveTo(hand[0], hand[1]); c.quadraticCurveTo((hand[0] + e[0]) / 2, (hand[1] + e[1]) / 2 + (1 - on) * 22, e[0], e[1]); } c.stroke(); c.globalAlpha = 1;
    const draw = (o, i, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(...loc(...A)); c.bezierCurveTo(...loc(r * o, -r * 0.95), ...loc(r * o, r * 0.95), ...loc(...B)); c.bezierCurveTo(...loc(r * i, r * 0.72), ...loc(r * i, -r * 0.72), ...loc(...A)); c.fill(); };
    draw(deep * 0.88, 0.02, mix(wing.dull, wing.main, on)); draw(deep * 0.88, deep * 0.6, mix(wing.dull, wing.top, 0.35 + 0.65 * on));
    c.strokeStyle = wing.rib; c.lineWidth = 1.2; c.beginPath(); for (const f of [-0.55, -0.2, 0.2, 0.55]) { const b = 1 - f * f; c.moveTo(...loc(r * (deep * 0.58 * b - 0.02), r * f)); c.lineTo(...loc(r * 0.02 * b - r * 0.3 * f * f, r * f * 0.86)); } c.stroke();
    if (kick > 0.05) { c.strokeStyle = CREAM; c.globalAlpha = kick * 0.6; c.lineWidth = 2.5 * kick; c.beginPath(); c.arc(KX, KY, r * (1.2 + (1 - kick) * 1.5), 0, TAU); c.stroke(); c.globalAlpha = 1; }
  }

  function specks(c, body) {
    const { k, px, py, t } = v;
    c.fillStyle = S[0]; for (const p of dust) { c.globalAlpha = Math.min(0.85, p.l * 1.8); c.beginPath(); c.arc(px(p.x), py(p.y), (1.4 + (0.8 - p.l) * 8) * p.r * k / 10, 0, TAU); c.fill(); }
    c.fillStyle = look.aurora.colours[0][0]; for (const p of sparks) { c.globalAlpha = p.l * 1.8; c.fillRect(px(p.x) - 1.2, py(p.y) - 1.2, 2.4, 2.4); }
    c.globalAlpha = 1; c.fillStyle = look.ice[1]; for (const p of chips) { const X = px(p.x), Y = py(p.y), q = t * 9 + p.a; c.beginPath(); for (const j of [0, 2.2, 4]) c.lineTo(X + Math.cos(q + j) * p.r, Y + Math.sin(q + j) * p.r); c.fill(); }
    // crouching winds up a ring; full means let go
    if (sim.load > 0.08 && sim.ground && course.lips.some(l => l.x > sim.x - 2 && l.x < sim.x + 45)) { c.strokeStyle = CREAM; c.lineCap = 'round'; c.globalAlpha = 0.25 + 0.6 * sim.load; c.lineWidth = 2.4; c.beginPath(); c.arc(body.X, body.Y - 13 * body.s, 25 * body.s, -Math.PI / 2, -Math.PI / 2 + sim.load * TAU); c.stroke(); c.globalAlpha = 1; }
    c.textAlign = 'center'; c.fillStyle = CREAM;
    for (const w of words) { c.globalAlpha = clamp(w.t * 8, 0, 1) * clamp((1.1 - w.t) * 2.4, 0, 1) * 0.92; c.font = '600 15px Archivo, sans-serif'; c.fillText(w.text, body.X, body.Y - 46 * body.s - 10 - w.t * 16); }
    c.globalAlpha = 1;
  }

  /** The whiteout chasing you, on the crossings that have one. */
  function whiteout(c) {
    if (!course.def.storm) return;
    const { W, H, t, px } = v, X = px(sim.storm);
    if (X > -110) for (const [o, col, r] of [[40, 0, 58], [10, 1, 66], [-26, 2, 78]]) { c.fillStyle = look.storm[col]; c.globalAlpha = col === 0 ? 0.75 : 1; c.beginPath(); c.moveTo(-10, -10); c.lineTo(X + o - 40, -10); for (let i = 0; i < 6; i++) c.arc(X + o - 46 + Math.sin(t * 1.3 + i * 2 + o) * 10 + hash(i + o) * 26, i * 82, r, -Math.PI / 2, Math.PI / 2); c.lineTo(-10, H + 10); c.fill(); }
    const q = clamp(sim.taken / 1.2, 0, 1); c.globalAlpha = q; if (q > 0) { c.fillStyle = look.storm[2]; c.fillRect(0, 0, W, H); } c.globalAlpha = 1;
  }

  return {
    v, sky, look, react, say,
    get span() { return span; }, get glow() { return glow; },
    resize(w, h, scale) { v.W = w; v.H = h; sky.resize(w, h, scale); v.k = w / span; },
    draw(c, dt) {
      step(dt); camera(dt);
      const j = shake * shake * 7; v.camX += Math.sin(v.t * 57) * j / v.k; v.camY += Math.cos(v.t * 43) * j / v.k;
      sky.draw(c, dt, v.t, v.camX, sim.flow, opt.saver);
      const lift = clamp((v.camY + course.def.fall * v.camX) * 1.4, -24, 40);
      sky.ridges(c, v.camX, lift, () => drawSights(c, v, course, look, dt));
      weather.fog(c, v, 0); weather.streaks(c, v, dt, sim);
      ground(c); weather.ground(c, v, dt, sim); things(c); lights(c);
      wake(c);
      if (!opt.noRibbon) ribbon(c);
      const body = skier(c); kite(c, body); specks(c, body);
      weather.fog(c, v, 1); weather.front(c, v, dt, sim); whiteout(c);
      return body;
    },
  };
}
