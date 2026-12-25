// Draws the ice, the skier and the kite, and decides how far back the camera stands.
import { clamp, lerp, ease, hash, smooth, mix, alpha, wrapAngle, TAU } from './util.js';
import { LINE, HAND, STEP } from './course.js';
import { flight, springOf, HOME } from './sim.js';
import { makeSky } from './sky.js';
import { makeWeather } from './weather.js';
import { drawSights } from './sights.js';
import { makeDrama } from './drama.js';
import { CORAL, CREAM, INK, WINGS, scarfFor, figureSize, kiteSize, drawSkier, drawKite } from './figure.js';

export { CORAL, CREAM, INK, WINGS, scarfFor };
const WIDE = 112;                 // metres across the screen on easy ground
const LEVEL = 0.7, SKIER_AT = 0.25; // where the ground line and the skier sit, as shares of the screen

export function makeView(sim, look, opt = {}) {
  let { course } = sim, { land } = course; let base = opt.at ?? SKIER_AT, stand = base, drama = makeDrama(course, look), chasing = 0, big = null; let wide = opt.wide ?? WIDE; const level = opt.level ?? LEVEL;
  const sky = makeSky(look), weather = makeWeather(look), wing = WINGS[opt.kite] || WINGS.ember, SCARF = scarfFor(opt.kite, look);
  const S = look.snow, streakCol = look.streak || CREAM, MARK = look.mark || CREAM, TEXT = look.hud || CREAM;
  // Colours of light: the northern lights where there are any, otherwise the sun's or the moon's.
  const GLOW = look.aurora.colours.length ? look.aurora.colours : [[look.light, look.bloom.colour, S[1]], [look.bloom.colour, look.light, S[1]]];
  const v = { W: 890, H: 400, k: 9, camX: 0, camY: 0, x0: 0, x1: 0, t: 0, px: null, py: null, wx: null };
  let span = opt.span || wide, spanV = 0, camY = course.even(0), shake = 0, kick = 0, glow = sim.flow, live = 1, pathT = 0, trailT = 0, dustT = 0, veil = 0, lag = 0, was = sim.vx, squash = 0;
  const plumes = [], dust = [], chips = [], sparks = [], words = [], trail = []; let land1 = null;
  // The points the ground is drawn through. They belong to the land, not to the screen: close together on steep faces, wider
  // apart elsewhere, and the same ones whatever the zoom. Points that slid along with the view made every cliff edge shiver.
  let spots = null, spotH = null, spotFrom = 0;
  const survey = () => {
    if (spotFrom === course) return; spotFrom = course; const x0 = course.x0, n = Math.floor((course.end - x0) / STEP), xs = [];
    for (let i = 0; i <= n; i++) { const x = x0 + i * STEP, a = land(x); if (i % 3 === 0 || Math.abs(land(x + STEP) - a) > 0.28 || Math.abs(a - land(x - STEP)) > 0.28) xs.push(x); }
    spots = Float32Array.from(xs); spotH = Float32Array.from(xs, land);
  };
  /** The first of those points at or after x. */
  const spotAt = x => { let a = 0, b = spots.length; while (a < b) { const m = (a + b) >> 1; if (spots[m] < x) a = m + 1; else b = m; } return a; };

  v.wx = X => v.camX + (X - v.W * stand) / v.k;
  v.px = x => v.W * stand + (x - v.camX) * v.k;
  v.py = y => v.H * level - (y - v.camY) * v.k;

  const say = (text, big) => { if (opt.quiet) return; words.length = 0; words.push({ text, t: 0, big }); };
  const puff = (n, vy, r = 1) => { for (let i = 0; i < n && dust.length < 110; i++) { const a = Math.random(), b = Math.random(); dust.push({ x: sim.x - 1 - a * 1.6, y: sim.y + 0.15, vx: sim.vx * (0.25 + 0.35 * b), vy: 0.8 + b * vy, l: 0.35 + a * 0.45, r }); } };

  // The camera has some weight: a landing pushes it down and it comes back up. Clean ones throw a low, fast fan of snow.
  let dip = 0, dipV = 0; const bump = v => { dipV -= Math.min(26, v) * 0.75; };
  const spray = v => { for (let i = 0; i < 16 && dust.length < 110; i++) { const a = Math.random(), b = Math.random(); dust.push({ x: sim.x - 0.5 - a, y: sim.y + 0.1, vx: sim.vx * (0.75 + 0.5 * b), vy: 1 + a * (3 + v * 0.5), l: 0.3 + b * 0.4, r: 0.6 + 0.4 * a }); } };
  /** Turn what the physics reported into snow, sparks and words. */
  function react(e) {
    switch (e.type) {
      case 'pop': puff(6 + e.v * 4, 5 + e.v * 2); if (e.v === 2) kick = Math.max(kick, 0.6); break;
      case 'loop': kick = 1; shake = Math.max(shake, 0.25); break;
      case 'silk': bump(e.v * 0.55 + 3); spray(e.v); plumes.push({ x: sim.x + 1, v: 9 + e.v * 0.6, t: 0 }); kick = Math.max(kick, 0.7); say(sim.streak > 1 ? `Clean ×${sim.streak}` : 'Clean'); break;
      case 'moment': if (e.v.kind === 'shower') sky.shower(26); if (!opt.quiet) big = { text: e.v.title, t: 0 }; break;
      case 'close': say('Just made it'); kick = 1; puff(16, 9); break;
      case 'relic': kick = 1; big = { text: drama.name(e.v) || '', t: 0, find: true }; for (let i = 0; i < 22; i++) sparks.push({ x: e.x, y: e.y, vx: sim.vx * 0.7 + (Math.random() - 0.5) * 26, vy: (Math.random() - 0.3) * 22, l: 0.9 }); break;
      case 'land': bump(e.v * 0.7); puff(clamp(e.v * 0.7, 3, 14), 6); shake = Math.max(shake, clamp(e.v * 0.012, 0, 0.3)); break;
      case 'heavy': bump(20); plumes.push({ x: sim.x + 0.5, v: 24, t: 0 }); puff(22, 10, 1.3); shake = Math.max(shake, 0.6); break;
      case 'sloppy': puff(18, 8, 1.2); shake = Math.max(shake, 0.45); break;
      case 'round': kick = Math.max(kick, 0.8); say(e.v > 1 ? `${e.v} turns` : 'Full turn'); break;
      case 'flipped': say(e.v > 1 ? e.v + ' flips' : 'Flip'); kick = 1; break;
      case 'crash': puff(28, 10, 1.4); shake = 1; say({ tumble: 'Tumbled', hard: 'Too hard', ice: 'Into the ice', tips: 'Tips caught' }[e.v]); break;
      case 'ledge': puff(14, 7); shake = Math.max(shake, 0.3 + e.v * 0.15); say(e.v ? 'Lower ledge' : 'Just short'); break;
      case 'skipped': say(e.v > 1 ? 'Over ' + e.v + ' hills' : 'Over the hill'); break; case 'float': puff(4, 2); break;
      case 'snag': shake = 0.6; say('Kite caught'); break; case 'under': say('Under'); break; case 'near': kick = Math.max(kick, 0.4); break;
      case 'rope': say('+1 heart'); break; case 'back': tracks.length = dust.length = chips.length = trail.length = 0; camY = course.even(sim.x); veil = 1; break;
      case 'home': sky.surge(); if (!opt.quiet) for (const [i, col] of [wing.main, look.light, SCARF, wing.main].entries()) flares.push({ t: -0.1 - i * 0.42, x: [0.3, 0.14, 0.4, 0.22][i], y: [0.2, 0.3, 0.34, 0.16][i], col }); break;
      case 'full': sky.surge(); break;
      case 'light': for (let i = 0; i < 5; i++) sparks.push({ x: e.x, y: e.y, vx: sim.vx * 0.6 + (Math.random() - 0.5) * 14, vy: (Math.random() - 0.3) * 12, l: 0.5 }); break;
      case 'smash': case 'clip': case 'ice': {
        const b = e.v, y = b.y ?? land(b.x), n = e.type === 'clip' ? 8 : 18;
        for (let i = 0; i < n; i++) chips.push({ x: b.x + Math.random() * 2 - 1, y: y + Math.random() * b.h, vx: sim.vx * (0.4 + Math.random() * 0.8), vy: 3 + Math.random() * 11, l: 0.8 + Math.random() * 0.5, r: 3 + Math.random() * 5, a: Math.random() * 6 });
        shake = 0.5; if (e.type === 'smash') say('Smashed'); break;
      }
    }
  }

  /** How much ground should be in view: more when fast, far more when a big jump is coming. */
  function wantSpan() {
    const { x } = sim, speed = Math.hypot(sim.vx, sim.vy);
    let want = wide + clamp((speed - 24) * 1.5, 0, 26), sure = 0;
    for (const g of course.big) {
      if (g.far + 30 < x) continue;
      const from = 75 + speed * 5.6; if (g.lip - x > from) break;
      // Have the whole jump on screen, landing included, well before the lip.
      const need = (g.far + 24 - Math.min(x, g.lip)) / (1 - stand) * 1.04, near = smooth(from, 40 + speed * (g.far - g.lip > 60 ? 3.6 : 2.6), g.lip - x);
      const w = lerp(want, clamp(need, want, 206), near);
      if (w > want) { want = w; sure = near; }
    }
    const high = sim.y - course.even(x);
    if (high > 6) want = Math.max(want, Math.min(210, wide + (high - 6) * 4.2));
    return { want, sure };
  }

  function camera(dt) {
    const { want } = wantSpan(), rate = want > span ? 1.9 + 0.8 * clamp((want - span - 12) / 40, 0, 1) : 1.05;
    // A critically damped spring: it starts and stops softly, so you never notice it move.
    spanV += ((want - span) * rate * rate - 2 * rate * spanV) * dt; span += spanV * dt;
    v.k = v.W / span;
    const ahead = lerp(course.even(sim.x + 14), course.even(sim.x + span * 0.38), 0.4), high = sim.y - course.even(sim.x);
    const pit = sim.lost ? 0 : high < -2 ? high * 0.4 : 0;
    // The camera is on a soft line of its own: it falls behind when the kite hauls, and catches up when you coast.
    if (dt > 0.001) { const push = sim.lost || sim.down ? 0 : clamp((sim.vx - was) / dt, -14, 14); lag = lerp(lag, push * 0.42, ease(2.6, dt)); was = sim.vx; }
    const goal = lerp(ahead, course.even(sim.x), 0.5) + (sim.lost ? 0 : clamp(high, 0, 40) * 0.5 + (sim.th - 0.45) * 2.4) + pit;
    camY = lerp(camY, goal, ease(high > 0 ? 6 : 4, dt));
    v.camX = sim.lost ? sim.lostAt + (sim.x - sim.lostAt) * 0.4 : sim.x - lag; dipV += (-dip * 130 - dipV * 15) * dt; dip += dipV * dt; v.camY = camY + dip + v.H * -0.02 / v.k;
    v.x0 = v.wx(-10); v.x1 = v.wx(v.W + 10);
  }

  function step(dt) {
    v.t += dt; ranT = sim.done && sim.won && sim.vx < 6 ? ranT + dt : 0; if (big && (big.t += dt) > 3) big = null;
    { const q = sim.chase && !sim.chase.out && !sim.lost ? 1 : 0; chasing = lerp(chasing, q, ease(1.1, dt)); stand = base + 0.13 * chasing; if (q) shake = Math.max(shake, 0.55 * clamp(1 - (sim.x - sim.chase.x - 8) / 42, 0, 1)); }
    shake = Math.max(0, shake - dt * 2.6); kick = Math.max(0, kick - dt * 2.8);
    glow = lerp(glow, sim.flow, ease(1.6, dt)); live = lerp(live, sim.snag > 0 || sim.lost ? 0 : 1, ease(9, dt)); veil = Math.max(0, veil - dt * 2.2);
    if (sim.ground && (dustT += dt) > 0.02) { dustT = 0; const deep = course.within(course.powder, sim.x); if (sim.vx > 15 || deep) { const w = clamp(sim.weight, 0, 2), dig = Math.max(0, -sim.lean); if (w * sim.vx > 9 || deep) puff(deep || dig > 0.4 || w * sim.vx > 33 ? 2 : 1, 1 + sim.vx * 0.16 * w + (deep ? 4 : 0) + dig * 9, 0.55 + 0.5 * w + dig * 0.5); } }
    for (const l of [dust, chips, sparks]) for (let i = l.length; i--;) { const p = l[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= (l === sparks ? 5 : 16) * dt; if (p.l < 0) l.splice(i, 1); }
    if (sim.ground && !sim.deck && !sim.lost) { const q = tracks[tracks.length - 1]; if (q && sim.x >= q[1] && sim.x - q[1] < 3) q[1] = sim.x; else { tracks.push([sim.x, sim.x]); if (tracks.length > 14) tracks.shift(); } }
    for (let i = plumes.length; i--;) if ((plumes[i].t += dt) > 0.75) plumes.splice(i, 1);
    for (let i = words.length; i--;) if ((words[i].t += dt) > 1.1) words.splice(i, 1);
  }

  const kiteAt = (x, y, a) => [x + LINE * Math.cos(a), y + HAND + LINE * Math.sin(a)];

  /** The ice wall across a chasm: slabs turned to and from the light, old melt lines, and the dark below. Painted once. */
  let wallT = null;
  function wall() {
    if (wallT) return wallT; const s = 10, W = 64, H = 32, P = look.pit; wallT = document.createElement('canvas'); wallT.width = W * s; wallT.height = H * s; const c = wallT.getContext('2d'); c.scale(s, s);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(P[0], P[2], 0.3)); g.addColorStop(0.5, P[0]); g.addColorStop(1, P[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const xs = []; for (let x = 0, i = 0; x < W - 2; i++) { xs.push(x); x += 2.4 + 4.6 * hash(i * 7 + 3); }
    const at = (i, j) => { const n = xs.length, o = Math.floor(i / n) * W, a = ((i % n) + n) % n; return xs[a] + o + (j ? (hash(a * 13 + j * 5) - 0.5) * 2.6 + (hash(a * 3) - 0.5) * j * 0.8 : 0); };
    for (let i = -2; i < xs.length + 2; i++) { const h = hash((((i % xs.length) + xs.length) % xs.length) * 11 + 1); c.fillStyle = h > 0.5 ? alpha(P[2], (h - 0.5) * 0.75) : alpha(P[1], (0.5 - h) * 0.7); c.beginPath(); for (let j = 0; j <= 6; j++) c.lineTo(at(i, j), j * H / 6); for (let j = 6; j >= 0; j--) c.lineTo(at(i + 1, j), j * H / 6); c.fill(); }
    // melt lines: bands that swell and thin out as they cross the slabs
    c.fillStyle = alpha(look.ice[0], 0.2); for (let b = 0; b < 4; b++) { const y = 4 + b * 5.4, q = x => Math.sin(x / W * TAU + b * 2) * 0.9 + Math.sin(x / W * TAU * 3 + b) * 0.4; c.beginPath(); for (let x = 0; x <= W; x += 2) c.lineTo(x, y + q(x)); for (let x = W; x >= 0; x -= 2) c.lineTo(x, y + q(x) + 0.12 + 0.75 * Math.max(0, Math.sin(x / W * TAU * 2 + b * 1.7))); c.fill(); }
    const d = c.createLinearGradient(0, 0, 0, H); d.addColorStop(0, alpha(P[1], 0)); d.addColorStop(0.62, alpha(P[1], 0.88)); d.addColorStop(1, P[1]); c.fillStyle = d; c.fillRect(0, 0, W, H); return wallT;
  }

  /** What is in the ice below: clear lenses, old cracks, and now and then something that never got across. */
  const LOST = ['M1 12c4-6 11-6 15 0l6-4.500v9l-6-4.500c-4 6-11 6-15 0zM5.500 11h1.500v1.500H5.500z', 'M3 20V11c0-5 5-7 8-6 2-3 8-3 9 2 1 4 0 7 3 8-2 2-5 1-5-3l-1 1v7h-3v-5H8v5z', 'M1 13h21l-3 6H5zM10 12V2l8 10zM8.500 12V5l-5 7z', 'M2 6h20v13H2zM4 8v8l12-8zM20 9 8 17h12z'].map(d => new Path2D(d));
  const lens = mix(S[3], S[4], 0.45), crack = mix(S[4], look.ink || INK, 0.4), shape = mix(S[3], S[4], 0.62), tracks = [];
  function inside(c) {
    const { k, px, py, x0, x1, t } = v, solid = (q, w) => q > 6 && !course.gapAt(q - w) && !course.gapAt(q + w) && !course.gapAt(q), cells = [];
    for (let i = Math.floor((x0 - 16) / 17) - 1; i * 17 < x1 + 16; i++) { const q = i * 17 + 9 * hash(i * 3 + 1); if (solid(q, 7)) cells.push([i, q]); }
    c.fillStyle = lens; c.beginPath(); for (const [i, q] of cells) if (hash(i * 5) > 0.35) { const w = 3 + 4 * hash(i * 7), d = 11.6 + 7 * hash(i * 9), h = 0.35 + 0.6 * hash(i * 11), Y = o => py(land(q + o) * 0.55 + course.even(q + o) * 0.45 - d); c.moveTo(px(q - w), Y(-w)); c.quadraticCurveTo(px(q - w * 0.2), Y(0) - h * 2 * k, px(q + w), Y(w)); c.quadraticCurveTo(px(q + w * 0.2), Y(0) + h * k, px(q - w), Y(-w)); } c.fill();
    if (look.vein) {
      // Under the volcano: each crack is wide and bright below, and closes to nothing on the way up.
      for (const [grow, col] of [[1, mix(S[4], look.vein, 0.5)], [0.42, '#ffa65c']]) { c.fillStyle = col; c.beginPath(); for (const [i, q] of cells) if (hash(i * 13) > 0.62) { const top = land(q) - 10.8 - 2 * hash(i), n = 5, L = [], R = []; let X = q; for (let j = 0; j <= n; j++) { const y = top - j * 5, w = (0.1 + j * 0.4) * grow; L.push([X - w, y]); R.push([X + w * 0.8, y]); X += (hash(i * 17 + j) - 0.45) * 4; } c.moveTo(px(q), py(top + 1)); for (const p of R) c.lineTo(px(p[0]), py(p[1])); for (const p of L.reverse()) c.lineTo(px(p[0]), py(p[1])); } c.fill(); }
    } else { c.fillStyle = crack; c.beginPath(); for (const [i, q] of cells) if (hash(i * 13) > 0.6) { const h = 5 + 6 * hash(i * 3), w = 0.5 + 0.5 * hash(i), o = (hash(i * 7) - 0.5) * 5, y = land(q) - 10.4; c.moveTo(px(q - w), py(y)); c.lineTo(px(q + o * 0.5 - w * 0.2), py(y - h * 0.5)); c.lineTo(px(q + o), py(y - h)); c.lineTo(px(q + o * 0.5 + w * 0.7), py(y - h * 0.45)); c.lineTo(px(q + w), py(y)); } c.fill(); }
    for (let i = Math.floor(x0 / 370); i * 370 < x1; i++) { const q = i * 370 + 120 + 200 * hash(i * 5 + course.def.seed); if (q < x0 - 8 || q > x1 + 8 || !solid(q, 9) || !solid(q, 5)) continue; const s = 8.5 * k / 24; c.save(); c.translate(px(q), py(land(q) - 15.5)); c.rotate(-0.35 + 0.7 * hash(i * 9)); c.scale(s, s); c.translate(-12, -12); c.fillStyle = shape; c.fill(LOST[Math.floor(hash(i * 3 + course.def.seed) * 4)], 'evenodd'); c.restore(); }
  }

  function ground(c) {
    survey(); const { W, H, k, x0, x1, px, py } = v, i0 = Math.max(0, spotAt(x0) - 1), i1 = Math.min(spots.length - 1, spotAt(x1) + 1);
    // the far wall of each chasm, seen behind the drop
    const far = mix(S[1], look.pit[0], 0.35);
    for (const g of course.gaps) if (g.lip < x1 && g.far > x0) {
      const yt = Math.min(py(g.top), py(g.y)), low = H + 30, m = Math.max(9, Math.round((g.far - g.lip) / 5)), rim = [];
      for (let j = 0; j <= m; j++) { const e = Math.sin(Math.PI * j / m); rim.push(px(lerp(g.lip, g.far, j / m)) + (j ? j === m ? 1 : 0 : -1), py(lerp(g.top, g.y, j / m)) + 2 + e * ((j % 2 ? 0.95 : 0.3) + hash(g.lip + j) * 1.1) * k); }
      const edge = () => { c.beginPath(); for (let j = 0; j < rim.length; j += 2) c.lineTo(rim[j], rim[j + 1]); };
      c.save(); edge(); c.lineTo(px(g.far), low); c.lineTo(px(g.lip), low); c.closePath(); c.fillStyle = look.pit[1]; c.fill(); c.clip();
      // It stands further off than the edge you ride, so it slides by a little slower.
      const T = wall(), slip = v.camX * 0.16, tw = 64, top = yt - 1.5 * k; for (let q = Math.floor((Math.max(g.lip, x0) - slip) / tw) * tw + slip; q < Math.min(g.far, x1); q += tw) c.drawImage(T, px(q), top, tw * k + 0.7, 32 * k);
      c.restore(); edge(); c.strokeStyle = far; c.lineWidth = Math.max(1.6, 0.42 * k); c.lineJoin = 'round'; c.stroke();
    }
    const crest = mix(S[0], GLOW[0][0], glow * 0.3);
    const depth = [0, 0.6, 2.4, 5.6, 10], wob = [0, 0, 0.3, 0.7, 1.1];
    for (let b = 0; b < 5; b++) {
      if (b === 4) { const g = c.createLinearGradient(0, H * 0.62, 0, H); g.addColorStop(0, S[4]); g.addColorStop(1, look.vein ? mix(S[4], look.vein, 0.2 + 0.05 * Math.sin(v.t * 1.1)) : mix(S[4], look.ink || INK, 0.55)); c.fillStyle = g; } else c.fillStyle = b === 0 ? crest : b === 1 ? mix(S[1], GLOW[0][1], glow * 0.26) : S[b]; c.beginPath(); if (b === 4) c.moveTo(px(spots[i0]), H + 20);   // each layer is only a strip: what lies under the next one is never painted
      for (let i = i0; i <= i1; i++) { const x = spots[i]; c.lineTo(px(x), py(spotH[i] - depth[b] - (wob[b] ? wob[b] * Math.sin(x / 9 + b * 2) : 0))); }
      if (b === 4) c.lineTo(px(spots[i1]), H + 20); else for (let i = i1; i >= i0; i--) c.lineTo(px(spots[i]), py(spotH[i] - depth[b + 1] - 1.6)); c.fill();
    }
    inside(c);
    const line = (a, b, d = 0) => { const s0 = Math.max(a, x0), s1 = Math.min(b, x1); if (s1 <= s0) return false; c.beginPath(); c.moveTo(px(s0), py(land(s0) - d)); for (let i = spotAt(s0 + 0.01); spots[i] < s1; i++) c.lineTo(px(spots[i]), py(spotH[i] - d)); c.lineTo(px(s1), py(land(s1) - d)); return true; };
    c.lineJoin = 'round'; c.lineCap = 'butt';
    for (const [a, b] of course.glaze) { if (line(a, b, 0.24)) { c.strokeStyle = look.ice[1]; c.lineWidth = 0.52 * k; c.stroke(); } if (line(a, b, 0.02)) { c.strokeStyle = '#f2fdff'; c.lineWidth = 1.5; c.stroke(); } }
    for (const [a, b] of course.powder) if (b > x0 && a < x1) quilt(c, a, b);
    // the two grooves your skis have cut
    c.strokeStyle = mix(S[1], S[2], 0.55); c.lineWidth = Math.max(1.1, 0.13 * k); c.beginPath(); for (const [a, b] of tracks) { const s0 = Math.max(a, x0), s1 = Math.min(b, sim.x - 0.8, x1); if (s1 > s0) for (const d of [0.32, 0.62]) { c.moveTo(px(s0), py(land(s0) - d)); for (let i = spotAt(s0 + 0.01); spots[i] < s1; i++) c.lineTo(px(spots[i]), py(spotH[i] - d)); } } c.stroke();
    // the landing curve of each chasm, and the edge you jump from
    for (const [a, b] of course.black) pool(c, a, b);
    for (const g of course.gaps) if (g.size !== 'slot' && line(g.far - 0.6, g.far + 30, 0.1)) { c.strokeStyle = streakCol; c.globalAlpha = 0.85; c.lineWidth = Math.max(2, 0.26 * k); c.stroke(); c.globalAlpha = 1; }
    for (const l of course.lips) if (l.kind !== 'roll' && l.kind !== 'hill' && !l.flat && line(l.x - 7, l.x - 0.7, 0.12)) { c.strokeStyle = CORAL; c.lineWidth = Math.max(2.4, 0.3 * k); c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt'; }
    // ledge edges catch the light
    for (const g of course.gaps) if (g.lip < x1 && g.far > x0) for (const q of g.shelves) if (line(q - 1.5, q + 5, 0.08)) { c.strokeStyle = crest; c.lineWidth = Math.max(1.5, 0.2 * k); c.stroke(); }
    // Small wind-packed lumps, here and there: something for the eye to judge speed by.
    c.fillStyle = crest; c.beginPath(); for (let q = Math.floor(x0 / 13) * 13; q < x1; q += 13) { const n = hash(q + 7), x = q + 9 * n, w = 1 + 1.5 * hash(q + 2); if (n < 0.3 || course.gapAt(x - 1) || course.gapAt(x + w + 1) || course.within(course.black, x + 1) || course.within(course.glaze, x + 1) || Math.abs(course.slope(x)) > 0.5) continue; c.moveTo(px(x - w), py(land(x - w) - 0.1)); c.quadraticCurveTo(px(x - 0.1 * w), py(land(x) + 0.1 + 0.42 * n), px(x + w * 0.55), py(land(x + w * 0.55) + 0.16)); c.lineTo(px(x + w), py(land(x + w) - 0.1)); } c.fill();
  }

  /** Black ice: a frozen pool set into the snow. It thins out to nothing at both ends, so it lies in the slope and not on it. */
  const POOL = mix(S[2], look.pit[0], 0.85), POOLS = mix(S[1], S[2], 0.75), SHEEN = mix(look.ice[1], POOL, 0.35);
  function pool(c, a, b) {
    const { k, px, py } = v, s0 = Math.max(a, v.x0 - 2), s1 = Math.min(b, v.x1 + 2); if (s1 <= s0) return; const e = x => smooth(0, 13, x - a) * smooth(0, 13, b - x);
    const lens = (col, top, deep) => { c.fillStyle = col; c.beginPath(); for (let x = s0; x < s1 + 1.9; x += 2) c.lineTo(px(Math.min(x, s1)), py(land(Math.min(x, s1)) - top * e(Math.min(x, s1)))); for (let x = s1; x > s0 - 1.9; x -= 2) { const q = Math.max(x, s0); c.lineTo(px(q), py(land(q) - (deep + 0.22 * Math.sin(q * 0.4)) * e(q))); } c.fill(); };
    lens(POOLS, 0, 2.1); lens(POOL, 0, 1.5); lens(SHEEN, 0, 0.26);
    // the sky lying in it: a few soft patches of light
    c.fillStyle = alpha(look.ice[1], 0.3); for (let x = Math.ceil((s0 + 6) / 11) * 11; x < s1 - 6; x += 11) { const n = hash(x), q = x + 4 * n, w = (2 + 3 * n) * k, y = py(land(q) - 0.62 - 0.35 * hash(x + 1)); if (q > b - 9 || q < a + 9) continue; c.save(); c.translate(px(q), y); c.rotate(-Math.atan(course.slope(q))); c.beginPath(); c.ellipse(0, 0, w, 0.13 * k, 0, 0, TAU); c.fill(); c.restore(); }
  }

  /** Ice overhead: bridges you can ride over or under, and arches you can only go under. */
  function decks(c, behind) {
    const { px, py, k, x0, x1 } = v;
    for (const d of course.decks) {
      if (d.kind === 'cave') continue; if (d.x1 < x0 - 12 || d.x0 > x1 + 12) continue; const L = px(d.x0), R = px(d.x1), tl = py(d.top(d.x0)), tr = py(d.top(d.x1)), th = d.thick * k, at = (f, dy) => [lerp(L, R, f), lerp(tl, tr, f) + dy];
      if (behind) {
        // legs, standing on the far side of the track
        c.fillStyle = mix(look.snow[2], look.pit[0], 0.45);
        for (const [f, s] of d.kind === 'arch' ? [[0, -1], [1, 1]] : [[0.06, -1], [0.94, 1]]) { const [X, Y] = at(f, th * 0.5), gx = lerp(d.x0, d.x1, f), gy = py(land(gx)) + 8, w = (d.kind === 'arch' ? 1.5 : 2.4) * k; c.beginPath(); c.moveTo(X - w, Y); c.quadraticCurveTo(X - w * 0.5, (Y + gy) / 2, X - w * 1.5 + s * w * 0.6, gy); c.lineTo(X + w * 1.5 + s * w * 0.6, gy); c.quadraticCurveTo(X + w * 0.5, (Y + gy) / 2, X + w, Y); c.fill(); }
        continue;
      }
      const n = Math.max(3, Math.round((d.x1 - d.x0) / 4)); c.fillStyle = look.snow[2]; c.beginPath(); c.moveTo(L - 0.8 * k, tl + th * 0.35); c.quadraticCurveTo(L - 0.4 * k, tl, L + 0.6 * k, tl); c.lineTo(R - 0.6 * k, tr); c.quadraticCurveTo(R + 0.4 * k, tr, R + 0.8 * k, tr + th * 0.35);
      for (let i = n; i >= 0; i--) { const [X, Y] = at(i / n, th * (0.82 + 0.22 * Math.sin(i * 2.4 + d.x0))); c.lineTo(X, Y); } c.fill();
      c.strokeStyle = look.snow[1]; c.lineWidth = th * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(...at(0.004, th * 0.24)); c.lineTo(...at(0.996, th * 0.24)); c.stroke();
      c.strokeStyle = look.snow[0]; c.lineWidth = Math.max(2.4, 0.4 * k); c.beginPath(); c.moveTo(L, tl + 0.2 * k); c.lineTo(R, tr + 0.2 * k); c.stroke();
      // icicles: the reason to keep the kite down
      c.fillStyle = look.ice[1]; c.beginPath(); for (let i = 0; i < n * 2; i++) { const f = (i + 0.3 + 0.5 * hash(i + d.x0)) / (n * 2), [X, Y] = at(f, th * 0.86), l = (0.5 + 1.3 * hash(i * 3 + d.x0)) * k; c.moveTo(X - 0.28 * k, Y); c.lineTo(X, Y + l); c.lineTo(X + 0.28 * k, Y); } c.fill();
    }
  }

  /** Wind-cut drifts: a long back and a sharp lee side, each with its own shadow. */
  function quilt(c, a, b) {
    const { x0, x1, k, px, py } = v, s0 = Math.max(a, x0), s1 = Math.min(b, x1), lit = mix(S[0], '#ffffff', 0.6), shade = mix(S[0], S[1], 0.5);
    c.fillStyle = lit; c.beginPath(); c.moveTo(px(s0), py(land(s0) + 0.15));
    const g0 = a + Math.ceil((s0 - a) / 1.5) * 1.5, g1 = a + Math.floor((s1 - a) / 1.5) * 1.5; for (let q = g0; q < s1; q += 1.5) c.lineTo(px(q), py(land(q) + 0.18)); c.lineTo(px(s1), py(land(s1) + 0.15));
    for (let q = g1; q > s0; q -= 1.5) c.lineTo(px(q), py(land(q) - 1.5)); c.fill();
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

  let landings = [], landOf = null;
  function things(c) {
    if (landOf !== course) { landOf = course; landings = [...course.gaps.filter(g => g.size === 'L' || g.size === 'XL' || g.size === 'rift').map(g => g.far + 9), ...course.drops.filter(d => d.h >= 16).map(d => d.x + 40)]; }
    const { x0, x1, k, px, py, t } = v;
    // A flag where you come down from a wide chasm or a high cliff, leaning the way to lean. Nothing marks the rest.
    const fh = Math.max(20, 3 * k); for (const x of landings) { if (x < x0 - 4 || x > x1 + 4) continue; const X = px(x), Y = py(land(x)), a = Math.atan(-course.slope(x)) + 0.16, sx = Math.sin(a), sy = -Math.cos(a), at = (up, along) => [X + sx * fh * up - sy * fh * along, Y + sy * fh * up + sx * fh * along], w = q => 0.045 * Math.sin(t * 7 - q * 4);
      c.strokeStyle = look.ink || INK; c.lineCap = 'round'; c.lineWidth = Math.max(1.6, 0.24 * k); c.beginPath(); c.moveTo(...at(-0.05, 0)); c.lineTo(...at(1, 0)); c.stroke(); c.fillStyle = CORAL; c.beginPath(); c.moveTo(...at(1, 0)); c.quadraticCurveTo(...at(1.04 + w(0.5), 0.3), ...at(0.9 + w(1), 0.62)); c.lineTo(...at(0.76 + w(0.8), 0.42)); c.lineTo(...at(0.62 + w(1), 0.6)); c.quadraticCurveTo(...at(0.66 + w(0.5), 0.3), ...at(0.58, 0)); c.fill(); }
    // An edge to jump from: chevrons painted up the ramp, brighter as it nears, and an arrow sign where you let go.
    for (const l of course.lips) if (l.kind !== 'roll' && l.kind !== 'hill' && !l.flat && l.x > x0 - 5 && l.x - 26 < x1) {
      const big = l.kind === 'gap' && l.size !== 'slot'; c.strokeStyle = CORAL; c.lineCap = c.lineJoin = 'round'; c.lineWidth = Math.max(2, 0.34 * k);
      for (let i = 0; i < (big ? 5 : 2); i++) { const q = l.x - 3.4 - i * 3.6, a = Math.atan(course.slope(q)), X = px(q), Y = py(land(q) - 1.35), s = 0.72 * k, C = Math.cos(a) * s, N = Math.sin(a) * s, beat = 0.75 + 0.25 * Math.sin(t * 5 + i * 1.1); c.globalAlpha = (1 - i * 0.15) * beat; c.beginPath(); c.moveTo(X - 0.55 * C - 0.8 * N, Y + 0.55 * N - 0.8 * C); c.lineTo(X + 0.45 * C, Y - 0.45 * N); c.lineTo(X - 0.55 * C + 0.8 * N, Y + 0.55 * N + 0.8 * C); c.stroke(); }
      c.globalAlpha = 1; const X = px(l.x - 0.3), Y = py(land(l.x - 0.3)), f = Math.max(17, 2.6 * k), r = f * 0.33, sy0 = Y - f - r * 0.6, wide = { M: 2, L: 3, XL: 3, rift: 3 }[l.size] || 1; c.strokeStyle = look.ink || INK; c.lineWidth = Math.max(1.4, 0.2 * k); c.beginPath(); c.moveTo(X, Y); c.lineTo(X, sy0); c.stroke();
      // one arrow for a hop, two or three for the wide ones: how much speed and lift to bring
      for (let i = 0; i < wide; i++) { const sy = sy0 - i * r * 2.05; c.fillStyle = CORAL; c.beginPath(); c.moveTo(X, sy - r * 1.3); c.lineTo(X + r * 1.3, sy); c.lineTo(X, sy + r * 1.3); c.lineTo(X - r * 1.3, sy); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, r * 0.24); c.beginPath(); c.moveTo(X, sy + r * 0.55); c.lineTo(X, sy - r * 0.55); c.moveTo(X - r * 0.42, sy - r * 0.1); c.lineTo(X, sy - r * 0.58); c.lineTo(X + r * 0.42, sy - r * 0.1); c.stroke(); }
    }
    for (const b of course.ice) {
      if (b.broken || b.x < x0 - 3 || b.x > x1 + 3) continue;
      const X = px(b.x), Y = py(land(b.x)) + 3, s = k * b.h / 3.1, w = k * 1.05, m = b.seed % 2 ? 1 : -1;
      const P = [[-1.3, 0], [-1.05, 2], [-0.2, 3.1], [0.85, 2.5], [1.35, 0]].map(([a, h]) => [X + a * w * m, Y - h * s]);
      const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); for (const q of pts) c.lineTo(q[0], q[1]); c.fill(); };
      const mid = [X + 0.05 * w * m, Y - 1.9 * s], foot = [X + 0.15 * w * m, Y];
      poly(look.ice[0], P); poly('#d9fbff', [P[1], P[2], P[3], mid]); poly(look.ice[1], [mid, P[3], P[4], foot]);
    }
    shelters(c); hut(c, course.len + HOME + 22);
  }

  const glowAt = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const WARM = '#ffcf7a', CANVAS = '#f0953f';
  /** A shelter: a small tent whose lamp comes on as you pass. Fall, and this is where you start again. */
  function shelters(c) {
    const { x0, x1, k, px, py, t } = v, ink = look.ink || INK;
    for (const [a] of course.rests) {
      const q = a + 9; if (q < x0 - 6 || q > x1 + 6 || a < 150 || a > course.len - 220) continue; const s = Math.max(0.62, k / 10), lit = clamp((sim.x - a + 26) / 22, 0, 1), sl = Math.atan(course.slope(q));
      c.save(); c.translate(px(q), py(land(q)) + 2); c.rotate(-sl); c.scale(s, s); if (lit > 0) glowAt(c, 0, -14, 62, WARM, 0.5 * lit * (0.92 + 0.08 * Math.sin(t * 7)));
      c.fillStyle = mix(mix(CANVAS, ink, 0.45), CANVAS, lit); c.beginPath(); c.moveTo(-27, 2); c.quadraticCurveTo(-21, -31, 0, -32); c.quadraticCurveTo(21, -31, 27, 2); c.fill();
      c.fillStyle = mix(mix(CANVAS, ink, 0.6), mix(CANVAS, '#b8432e', 0.5), lit); c.beginPath(); c.moveTo(3, -32); c.quadraticCurveTo(21, -31, 27, 2); c.lineTo(12, 2); c.quadraticCurveTo(12, -20, 0, -32); c.fill();
      c.fillStyle = mix(ink, '#ffe9b4', lit); c.beginPath(); c.moveTo(-15, 2); c.quadraticCurveTo(-11, -17, -5, -20); c.quadraticCurveTo(1, -14, 2, 2); c.fill();
      c.fillStyle = S[0]; c.beginPath(); c.moveTo(-34, 4); c.quadraticCurveTo(-27, -7, -19, 2); c.lineTo(17, 2); c.quadraticCurveTo(27, -8, 36, 4); c.fill();
      c.strokeStyle = ink; c.lineWidth = 1.8; c.beginPath(); c.moveTo(35, 2); c.lineTo(35, -44); c.stroke(); c.fillStyle = CANVAS; c.beginPath(); c.moveTo(35, -44); c.quadraticCurveTo(45, -45 + 3 * Math.sin(t * 8), 54, -39 + 3 * Math.sin(t * 8 - 1)); c.lineTo(35, -32); c.fill(); c.restore();
    }
  }

  /** The hut at the end: a lit path, a fire inside, a flag in your kite's colour, and the dog. */
  function hut(c, x) {
    const { px, py, k, t } = v, X = px(x), ink = look.ink || INK, s = Math.max(0.78, k / 9); if (X > v.W + 900 || X < -260) return;
    // lamps along the last stretch, each lit as you come near
    for (let i = 1; i < 7; i++) { const q = x - 12 - i * 13, Q = px(q), Y = py(land(q)); if (Q < -20 || Q > v.W + 20) continue; const on = clamp((sim.x - q + 34) / 12, 0, 1); if (on) glowAt(c, Q, Y - 21 * s, 24 * s, WARM, 0.6 * on); c.strokeStyle = ink; c.lineWidth = 1.7 * s; c.beginPath(); c.moveTo(Q, Y); c.lineTo(Q, Y - 18 * s); c.stroke(); c.fillStyle = on ? '#fff0c8' : ink; c.beginPath(); c.arc(Q, Y - 21 * s, 3.2 * s, 0, TAU); c.fill(); }
    if (X > v.W + 170) return; const Y = py(land(x)), home = clamp((sim.x - x + 70) / 50, 0, 1);
    c.save(); c.translate(X, Y); c.scale(s, s); glowAt(c, 0, -28, 130, WARM, 0.34);
    c.fillStyle = S[0]; c.globalAlpha = 0.32; for (let i = 0; i < 6; i++) { const u = (t * 0.2 + i / 6) % 1; c.beginPath(); c.arc(31 + u * u * 70 + 4 * Math.sin(u * 7 + i), -82 - u * 52, 4 + u * 13, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const wood = mix(ink, S[4], 0.3), plank = mix(ink, S[4], 0.12); c.fillStyle = ink; c.fillRect(24, -84, 13, 34); c.fillStyle = wood; c.beginPath(); c.moveTo(-48, 8); c.lineTo(-48, -36); c.lineTo(0, -66); c.lineTo(48, -36); c.lineTo(48, 8); c.fill();
    c.fillStyle = plank; for (let i = 0; i < 5; i++) c.fillRect(-48, -30 + i * 8, 96, 2.2);
    // the door stands open once you are close
    c.fillStyle = '#ffe2a0'; c.fillRect(-12, -27, 21, 35); c.fillStyle = mix(ink, '#7a3a24', 0.5); c.fillRect(-12, -27, 21 * (1 - 0.8 * home), 35); c.fillStyle = '#ffd78c'; for (const w of [-39, 20]) { c.fillRect(w, -25, 17, 15); } c.fillStyle = plank; for (const w of [-31.5, 27.5]) c.fillRect(w, -25, 2, 15); c.fillRect(-39, -18.5, 17, 1.8); c.fillRect(20, -18.5, 17, 1.8);
    c.fillStyle = S[1]; c.beginPath(); c.moveTo(-60, -29); c.lineTo(0, -70); c.lineTo(60, -29); c.lineTo(55, -24); c.lineTo(0, -60); c.lineTo(-55, -24); c.fill(); c.fillStyle = S[0]; c.beginPath(); c.moveTo(-60, -30); c.quadraticCurveTo(-34, -56, -3, -77); c.quadraticCurveTo(3, -78, 9, -74); c.quadraticCurveTo(38, -55, 60, -30); c.quadraticCurveTo(50, -31, 44, -38); c.quadraticCurveTo(20, -52, 0, -65); c.quadraticCurveTo(-22, -52, -44, -38); c.quadraticCurveTo(-52, -31, -60, -30); c.fill(); c.fillRect(22, -88, 17, 5);
    c.fillStyle = S[0]; c.beginPath(); c.moveTo(-70, 10); c.quadraticCurveTo(-54, -7, -34, 5); c.lineTo(-14, 9); c.lineTo(12, 9); c.quadraticCurveTo(38, -6, 74, 10); c.fill();
    c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-66, 6); c.lineTo(-66, -76); c.stroke(); c.fillStyle = wing.main; c.beginPath(); c.moveTo(-66, -76); c.quadraticCurveTo(-52, -80 + 3 * Math.sin(t * 6), -36, -73 + 4 * Math.sin(t * 6 - 1.2)); c.lineTo(-37, -60 + 4 * Math.sin(t * 6 - 1.2)); c.quadraticCurveTo(-52, -65 + 3 * Math.sin(t * 6), -66, -61); c.fill();
    c.restore(); dog(c, X, Y, s, home, ink);
  }

  /**
   * The dog, who has been waiting. It stands watching the trail, gets excited as you come near, and when you stop it runs over and greets you: front paws down, tail going, then up again.
   * It is feet that move it: they step while it runs and stay put while it plays.
   */
  let ranT = 0;
  function dog(c, X, Y, s, home, ink) {
    const { t } = v, w = sim.done && sim.won ? ranT : 0, run = clamp((w - 0.45) / 1.15, 0, 1), go = run * run * (3 - 2 * run), far = 44, stride = w > 0.45 && run < 1 ? Math.sin(Math.PI * run) ** 0.5 : 0, ph = go * far / 21 * TAU;
    const play = run >= 1 ? (w - 1.6) % 2.1 : -1, bow = play >= 0 ? smooth(0.15, 0.4, play) * (1 - smooth(0.95, 1.2, play)) : 0.45 * smooth(0, 0.25, w) * (1 - smooth(0.35, 0.5, w)), wag = Math.sin(t * (w ? 19 : home ? 13 : 3.2)) * (w ? 1 : home ? 0.8 : 0.35);
    c.save(); c.translate(X + (-92 - go * far) * s, Y + 1); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = ink;
    const lift = 2.2 * stride * Math.max(0, Math.sin(ph)), rock = 0.13 * stride * Math.cos(ph), hip = [8, -12 - lift + rock * 16], sh = [-7, -12.5 - lift - rock * 16 + bow * 6.5];
    // legs: a thigh and a shin, the foot on the ground unless it is its turn to step
    const leg = (p, o, back) => { const a = ph + o, fx = p[0] + (back ? 1.5 : -bow * 5) + 7 * stride * Math.cos(a), fy = -3.4 * stride * Math.max(0, Math.sin(a)), kx = (p[0] + fx) / 2 + (back ? 2.4 : -1.2 + bow * 3.4), ky = (p[1] + fy) / 2; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(kx, ky, fx, fy); c.lineTo(fx - 1.8, fy); c.stroke(); };
    c.lineWidth = 2.5; c.globalAlpha = 0.75; leg([hip[0] - 1.5, hip[1]], 2.6, 1); leg([sh[0] + 1.5, sh[1]], 5.6, 0); c.globalAlpha = 1; c.lineWidth = 2.9; leg(hip, 3.3, 1); leg(sh, 0, 0);
    c.lineWidth = 3; c.beginPath(); c.moveTo(hip[0] + 2, hip[1] - 2); c.quadraticCurveTo(hip[0] + 9, hip[1] - 5, hip[0] + 9 + 4 * wag, hip[1] - 13 + 1.5 * Math.abs(wag)); c.stroke();
    c.lineWidth = 9; c.beginPath(); c.moveTo(hip[0] - 1, hip[1]); c.quadraticCurveTo(0, (hip[1] + sh[1]) / 2 + 0.6, sh[0] + 1, sh[1]); c.stroke(); c.lineWidth = 10.500; c.beginPath(); c.moveTo(sh[0] + 1.500, sh[1] + 0.4); c.lineTo(sh[0] + 0.500, sh[1]); c.stroke();
    // head up to look at you, ears back when it runs
    const nod = 0.12 * Math.sin(t * 2.1) - 0.22 * bow - 0.1 * (home && !stride ? 1 : 0), hd = [sh[0] - 6 - stride, sh[1] - 8.5 + stride * 2]; c.lineWidth = 6; c.beginPath(); c.moveTo(sh[0], sh[1] - 1); c.lineTo(hd[0] + 1.500, hd[1] + 1); c.stroke();
    c.save(); c.translate(hd[0], hd[1]); c.rotate(nod); c.beginPath(); c.arc(0, 0, 4.9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-2, -3.500); c.quadraticCurveTo(-8, -2, -10.500, 0.4); c.quadraticCurveTo(-10.500, 3, -7, 3.2); c.lineTo(-1, 4.4); c.fill(); c.beginPath(); c.moveTo(-1.500, -3.600); c.lineTo(1.4 + 3 * stride, -10 + 3 * stride); c.lineTo(4.4, -2); c.fill(); c.restore();
    c.strokeStyle = SCARF; c.lineWidth = 3; c.beginPath(); c.moveTo(sh[0] - 5.2, sh[1] - 3.2); c.lineTo(sh[0] + 0.4, sh[1] - 5.8); c.stroke();
    c.restore();
  }

  /** Signal flares, when you come in. */
  const flares = [];
  function sparksUp(c, dt) {
    for (let i = flares.length; i--;) {
      const f = flares[i]; f.t += dt; if (f.t < 0) continue; if (f.t > 3) { flares.splice(i, 1); continue; } const X = f.x * v.W, top = f.y * v.H, up = clamp(f.t / 0.75, 0, 1), Y = lerp(v.H * 0.72, top, 1 - (1 - up) ** 2); c.lineCap = 'round'; c.strokeStyle = f.col;
      if (up < 1) { c.globalAlpha = 0.9; c.lineWidth = 2.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 5, Y + 34 * (1 - up) + 8); c.stroke(); } else { const u = (f.t - 0.75) / 2.25, r = 84 * (1 - (1 - u) ** 3), fall = 30 * u * u, a = (1 - u) ** 1.3; glowAt(c, X, top + fall, 70, f.col, 0.4 * a); c.globalAlpha = a; c.lineWidth = 3; c.strokeStyle = f.col; c.beginPath(); for (let j = 0; j < 22; j++) { const q = j / 22 * TAU * 2 + f.x * 9, R = r * (j % 2 ? 1 : 0.55) * (0.85 + 0.15 * hash(j)); c.moveTo(X + Math.cos(q) * R * 0.72, top + fall * 0.8 + Math.sin(q) * R * 0.72); c.lineTo(X + Math.cos(q) * R, top + fall + Math.sin(q) * R); } c.stroke(); }
      c.globalAlpha = 1;
    }
  }

  function lights(c) {
    const { x0, x1, k, px, py, t } = v, r = Math.max(2.3, 0.34 * k), a = look.light, solid = !!look.lightCore;
    for (const pass of [0, 1]) {
      c.fillStyle = pass ? look.lightCore || '#ffffff' : a; c.globalAlpha = pass ? 0.95 : solid ? 0.9 : 0.32; c.beginPath();
      for (const l of course.lights) { if (l.got || l.x < x0) continue; if (l.x > x1) break; const X = px(l.x), Y = py(l.y), q = (pass ? (solid ? 0.62 : 0.8) : solid ? 1.35 : 2.3) * r * (1 + 0.12 * Math.sin(t * 4 + l.x)); c.moveTo(X + q, Y); c.arc(X, Y, q, 0, TAU); }
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** Where you would come down with the kite where it is now: the lean hint and the low-ice arrows go by it. All that shows is a thin line on the snow, in the last moment, where your skis will meet it. */
  function ahead(c, dt) {
    if (sim.lost || sim.done) { land1 = null; return; }
    if ((pathT -= dt) <= 0) {
      pathT = 0.06; land1 = null; const lip = course.lips.find(l => l.x > sim.x - 0.5), near = sim.ground && !sim.deck && sim.load > 0.1 && lip && lip.kind !== 'roll' && lip.x - sim.x < sim.vx * 0.9;
      if (!sim.ground && sim.air > 0.12) land1 = flight(course, sim.x, sim.y, sim.vx, sim.vy, sim.want, sim.K, null, sim.th);
      else if (near) { const m = course.slope(lip.x - 1), vx = sim.vx, L = Math.min(1, sim.load + 0.3); land1 = flight(course, lip.x, land(lip.x - 0.4), vx, vx * m + 1 + springOf(L, sim.lean, sim.line), sim.want, sim.K, null, sim.th); }
    }
    if (!land1 || land1.lost || sim.ground || land1.t < 0.35 || land1.t > 1.5) return;
    const { px, py, k } = v, a = Math.atan(land1.slope), off = Math.abs(sim.pitch - a), X = px(land1.x), Y = py(land1.y + 0.2), l = 2.1 * k; c.lineCap = 'round'; c.strokeStyle = off > 0.68 ? CORAL : MARK; c.globalAlpha = (off < 0.3 ? 0.5 : 0.3) * clamp((1.5 - land1.t) * 2.5, 0, 1); c.lineWidth = Math.max(1.3, 0.16 * k);
    c.beginPath(); c.moveTo(X - Math.cos(a) * l, Y + Math.sin(a) * l); c.lineTo(X + Math.cos(a) * l, Y - Math.sin(a) * l); c.stroke(); c.globalAlpha = 1;
  }

  /** Which way to lean: a small chevron by the skier. It is only there while you are not yet doing it, and wears off as you learn. */
  let hintA = 0, hintD = 1;
  function hint(c, body) {
    const strong = opt.cue ?? 1; let d = 0;
    if (!sim.lost && !sim.done && !sim.down && strong > 0.02) {
      if (sim.ground) { d = course.leanAt(sim.x + sim.vx * 0.12); if (d > 0 && course.within(course.powder, sim.x + 6)) d = 0; if (sim.lean * d > 0.3) d = 0; }
      else if (land1 && !land1.lost && land1.t < 1.7 && sim.air > 0.25) { const off = wrapAngle(sim.pitch - Math.atan(land1.slope)); d = Math.abs(off) > 0.3 && sim.lean * off < 0.3 ? Math.sign(off) : 0; }
    }
    hintA = lerp(hintA, d ? strong : 0, 0.12); if (d) hintD = d; if (hintA < 0.03) return;
    const { X, Y, s } = body, x = X + hintD * (27 + 2.5 * Math.sin(v.t * 6)) * s, y = Y - 26 * s, q = 5.5 * s; c.strokeStyle = MARK; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 2.4 * s; c.globalAlpha = 0.75 * hintA; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + hintD * q, y); c.lineTo(x, y + q); c.stroke(); c.globalAlpha = 1;
  }

  /** Low ice ahead and the kite too high for it: a red chevron under the kite, pointing the way it has to go. */
  let lowA = 0;
  function tooHigh(c, K) {
    const D = sim.lost || sim.done || sim.snag > 0 ? null : course.decks.find(d => d.x1 > sim.x + 4 && d.x0 < sim.x + 16 + sim.vx * 1.7);
    let on = false; if (D && sim.deck !== D && !(land1 && land1.deck === D) && !(D.kind === 'bridge' && sim.x < D.x0 - 21)) for (const f of [0.02, 0.5, 0.95]) { const x = Math.max(sim.x, lerp(D.x0, D.x1, f)); if (x > D.x1 || x - sim.x > 16 + sim.vx * 1.7) continue; const under = D.top(x) - D.thick, foot = sim.ground ? land(x) : Math.min(sim.y, land1 ? Math.max(land1.y, land(x)) : sim.y); if (foot < under - 3 && foot + HAND + LINE * Math.sin(Math.max(sim.want, 0.12)) + 0.5 > under + 1.2 && sim.want > 0.3) on = true; }
    lowA = lerp(lowA, on ? 1 : 0, on ? 0.2 : 0.12); if (lowA < 0.03) return;
    const q = 8, x = K[0], y = K[1] + v.k * 3.2 * Math.pow(9.3 / v.k, 0.3) + 12 + 3 * Math.sin(v.t * 9); c.strokeStyle = CORAL; c.lineWidth = 3.6; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = lowA; c.beginPath(); for (const o of [0, 8]) { c.moveTo(x - q, y + o); c.lineTo(x, y + o + q * 0.8); c.lineTo(x + q, y + o); } c.stroke(); c.globalAlpha = 1;
  }

  /** The kite leaves light behind it once you are in flow, in its own colours. */
  function wake(c) {
    if (trail.length < 3) return;
    const cols = [[wing.main, wing.top], [wing.top, wing.main], [wing.main, wing.top]], { px, py, k } = v;
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let j = 0; j < 3; j++) {
      const on = clamp(glow * 3.2 - 0.35 - j * 0.75, 0, 1); if (on <= 0) continue;
      const cs = cols[Math.min(j, cols.length - 1)], w = k * (0.55 + 0.35 * j) * (1 + 0.9 * sim.boost);
      c.strokeStyle = cs[j === 1 ? 1 : 0]; c.lineWidth = w;
      const o = (j - 1) * k * 0.8, m = trail.length, chunk = 6;
      for (let i = 0; i < m - 1; i += chunk) {
        const u = i / m; c.globalAlpha = on * 0.4 * u * u * (1 - smooth(0.9, 1, u) * 0.5); c.beginPath();
        for (let q = i; q <= Math.min(m - 1, i + chunk); q++) c.lineTo(px(trail[q][0]), py(trail[q][1]) + o * (0.4 + 0.6 * (1 - q / m)) + Math.sin(trail[q][0] * 0.16 + j * 2 + v.t * 2) * k * 0.35 * (1 - q / m));
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  function skier(c) {
    const { k, px, py, t } = v, X = px(sim.x), Y = py(sim.y), s = figureSize(k), tumble = sim.down > 0.35;
    const fwd = Math.max(0, sim.lean), dig = Math.max(0, -sim.lean), air = !sim.ground, g = 25;
    // The body answers the forces: sat back against a low kite, squashed in a dip, stretched out and swinging under a high one.
    squash = lerp(squash, air ? 0.04 : clamp((sim.weight - 0.35) * 0.3, 0, 0.75), 0.25);
    const squat = clamp(squash + sim.crouch * (air ? 0.55 : 0.6) + fwd * 0.12 + kick * 0.1, 0, 1), lean = air ? clamp(sim.sway * 1.5, -0.45, 0.7) + dig * 0.15 - fwd * 0.2 : clamp(Math.atan2(sim.pull, g * Math.max(0.5, sim.weight)) * 1.3, 0, 0.85) + dig * 0.3 - fwd * 0.5;
    const hand = drawSkier(c, { X, Y, s, rot: -sim.pitch + (tumble ? Math.sin(t * 20) * 0.45 * sim.down : 0), squat, lean, th: sim.th, t, vx: sim.vx, vy: sim.vy, fwd, spin: air && Math.abs(sim.turned) > 0.7 ? 1 : 0, look, kite: opt.kite });
    return { hand, s, X, Y };
  }

  function kite(c, body) {
    const { k, px, py, t } = v, { hand } = body, th = sim.th - (1 - live) * 0.5 * Math.sin(t * 7), on = live, load = clamp(sim.line / 30, 0, 1.3), g = clamp(sim.lift / 28, 0, 1), hum = clamp(sim.surge * 1.6 + (load - 0.9), 0, 1);
    let [wx, wy] = kiteAt(sim.x, sim.y, th), turn = 0;
    if (sim.loop > 0) { const u = 1 - sim.loop / 0.55; turn = sim.loopDir * u * TAU; const r = 3.4; wx += Math.cos(th) * r - Math.cos(th - turn) * r; wy += Math.sin(th) * r - Math.sin(th - turn) * r; }
    const KX = px(wx), KY = py(wy);
    if ((trailT += 1) % 2 === 0) { const q = trail[trail.length - 1]; if (!q || Math.hypot(wx - q[0], wy - q[1]) > 40) trail.push([wx, wy]); else if (Math.hypot(wx - q[0], wy - q[1]) > 0.7) trail.push([lerp(q[0], wx, 0.75), lerp(q[1], wy, 0.55)]); if (trail.length > 54) trail.shift(); }
    const r = kiteSize(k, on, g, kick); drawKite(c, { x: KX, y: KY, r, q0: -th + (1 - on) * Math.sin(t * 40) * 0.13 + sim.tv * 0.02 + turn, hand, look, kite: opt.kite, on, load, hum, t });
    if (kick > 0.05) { c.strokeStyle = CREAM; c.globalAlpha = kick * 0.6; c.lineWidth = 2.5 * kick; c.beginPath(); c.arc(KX, KY, r * (1.2 + (1 - kick) * 1.5), 0, TAU); c.stroke(); c.globalAlpha = 1; }
  }

  /** A soft edge round words, so they read on any sky. */
  const shade = (c, s, x, y) => { c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = look.hud ? alpha(S[0], 0.55) : alpha(look.ink || INK, 0.4); c.strokeText(s, x, y); };
  /** Your fastest ride: the same skier and kite as yours, gone pale. Drawn aside first, so that it fades as one figure. */
  let pale = null;
  function ghost(c) {
    const g = opt.ghost; if (!g || sim.done) return; const o = g.at(sim.t); if (o.end || o.x < v.x0 - 5 || o.x > v.x1 + 20) return; const { x, y, th, pitch } = o, b = g.at(Math.max(0, sim.t - 0.2)), vx = (x - b.x) / 0.2, vy = (y - b.y) / 0.2;
    const { k, px, py } = v, s = figureSize(k), r = kiteSize(k, 1, th * 0.5), L = LINE * k + r + 14, B = Math.ceil(60 * s + 14), q = 1.5, w = Math.ceil((L + B) * q), h = Math.ceil((L + HAND * k + B) * q), air = y > land(x) + 0.8, ox = B, oy = h / q - B;
    pale ||= document.createElement('canvas'); if (pale.width < w || pale.height < h) { pale.width = Math.max(pale.width, w); pale.height = Math.max(pale.height, h); } const p = pale.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, w, h); p.setTransform(q, 0, 0, q, 0, 0);
    const hand = drawSkier(p, { X: ox, Y: oy, s, rot: -pitch, squat: air ? 0.05 : 0.22, lean: clamp(0.62 - th * 0.45, 0, 0.6), th, t: sim.t, vx, vy, look, kite: opt.kite });
    drawKite(p, { x: ox + LINE * Math.cos(th) * k, y: oy - (HAND + LINE * Math.sin(th)) * k, r, q0: -th, hand, look, kite: opt.kite, t: sim.t });
    p.globalCompositeOperation = 'source-atop'; p.globalAlpha = 0.62; p.fillStyle = look.hud || '#ffffff'; p.fillRect(0, 0, w / q, h / q); p.globalAlpha = 1;
    c.globalAlpha = 0.5 * clamp(Math.abs(x - sim.x) / 9, 0.16, 1); c.drawImage(pale, 0, 0, w, h, px(x) - ox, py(y) - oy, w / q, h / q); c.globalAlpha = 1;
  }

  function specks(c, body) {
    const { k, px, py, t } = v;
    // Snow thrown up by a landing: a crown of tongues that opens forward and falls back.
    c.fillStyle = S[0]; for (const p of plumes) { const u = p.t / 0.75, up = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)); c.globalAlpha = 0.92 * (1 - u * u); c.beginPath(); for (let j = 0; j < 7; j++) { const f = (j - 2.2) / 4, q = p.x + sim.vx * p.t * 0.78 + f * (2 + 6 * u), h = p.v * 0.27 * up * (1 - 0.55 * Math.abs(f)) * (0.7 + 0.5 * hash(j + p.v)), w = 0.75 - 0.2 * u, Y = py(land(q)) + 2; c.moveTo(px(q - w), Y); c.quadraticCurveTo(px(q - w * 0.2 + f * 1.4), py(land(q) + h * 0.6), px(q + f * 3.4), py(land(q) + h)); c.quadraticCurveTo(px(q + w * 0.6 + f * 1.8), py(land(q) + h * 0.45), px(q + w), Y); } c.fill(); } c.globalAlpha = 1;
    c.fillStyle = S[0]; for (const [lo, hi, a] of [[0, 0.16, 0.16], [0.16, 0.34, 0.45], [0.34, 9, 0.8]]) { c.globalAlpha = a; c.beginPath(); for (const p of dust) if (p.l >= lo && p.l < hi) { const X = px(p.x), Y = py(p.y), r = (1.4 + (0.8 - p.l) * 8) * p.r * k / 10; c.moveTo(X + r, Y); c.arc(X, Y, Math.max(0.1, r), 0, TAU); } c.fill(); }
    c.fillStyle = look.light; for (const p of sparks) { c.globalAlpha = p.l * 1.8; c.fillRect(px(p.x) - 1.2, py(p.y) - 1.2, 2.4, 2.4); }
    c.globalAlpha = 1; c.fillStyle = look.ice[1]; for (const p of chips) { const X = px(p.x), Y = py(p.y), q = t * 9 + p.a; c.beginPath(); for (const j of [0, 2.2, 4]) c.lineTo(X + Math.cos(q + j) * p.r, Y + Math.sin(q + j) * p.r); c.fill(); }
    // crouching winds up a ring; full means let go
    if (sim.load > 0.08 && sim.ground && course.lips.some(l => l.x > sim.x - 2 && l.x < sim.x + 45) && !sim.lost) { c.strokeStyle = CREAM; c.lineCap = 'round'; c.globalAlpha = 0.25 + 0.6 * sim.load; c.lineWidth = 2.4; c.beginPath(); c.arc(body.X, body.Y - 13 * body.s, 25 * body.s, -Math.PI / 2, -Math.PI / 2 + Math.min(1, sim.load / 1.5) * TAU); c.stroke(); c.globalAlpha = 1; }
    c.textAlign = 'center'; c.fillStyle = TEXT;
    for (const w of words) { c.globalAlpha = clamp(w.t * 8, 0, 1) * clamp((1.1 - w.t) * 2.4, 0, 1) * 0.92; c.font = '600 15px Archivo, sans-serif'; shade(c, w.text, body.X, body.Y - 46 * body.s - 10 - w.t * 16); c.fillText(w.text, body.X, body.Y - 46 * body.s - 10 - w.t * 16); }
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
    ghostAt: t => { const o = opt.ghost?.at(t); return o ? o.x : null; },
    get span() { return span; }, get glow() { return glow; },
    /** Cut to a new ride over the same sky. */
    recast(s, o = {}) { flares.length = plumes.length = 0; sim = s; course = s.course; land = course.land; drama = makeDrama(course, look); big = null; base = o.at ?? base; wide = o.wide ?? wide; tracks.length = dust.length = chips.length = sparks.length = words.length = trail.length = 0; land1 = null; camY = course.even(s.x); span = wide; spanV = lag = 0; was = s.vx; veil = 1; },
    resize(w, h, scale) { v.W = w; v.H = h; sky.resize(w, h, scale); v.k = w / span; },
    draw(c, dt) {
      step(dt); camera(dt);
      const j = shake * shake * 7; v.camX += Math.sin(v.t * 57) * j / v.k; v.camY += Math.cos(v.t * 43) * j / v.k;
      let low = 0; for (let i = 0; i <= 12; i++) { const x = lerp(v.x0, v.x1, i / 12), g = course.gapAt(x); low = Math.max(low, v.py(g ? Math.min(g.top, g.y) : land(x))); } const seen = drama.lost(sim) > v.x0 ? v.H : low + 40; const ice = drama.sealed(v); if (!ice) sky.draw(c, dt, v.t, v.camX, sim.flow, opt.saver, seen);
      const lift = clamp((v.camY + course.def.fall * v.camX) * 1.4, -24, 40);
      if (!ice) sky.ridges(c, v.camX, lift, () => drawSights(c, v, course, look, lift), seen);
      weather.fog(c, v, 0); drama.advance(sim, v, dt); 
      drama.behind(c, v); decks(c, true);
      const cut = drama.lost(sim), broken = cut > v.x0; if (broken) { c.save(); drama.edge(c, v); c.clip(); }
      ground(c); weather.wind(c, v, dt, sim); things(c); if (broken) c.restore(); drama.chase(c, v, sim); decks(c, false); drama.roof(c, v); lights(c); drama.relics(c, v, sim, opt.found);
      wake(c); if (!opt.quiet) ahead(c, dt);
      if (flares.length) sparksUp(c, dt); ghost(c); const body = skier(c); kite(c, body); if (!opt.quiet) { hint(c, body); if (!sim.lost) { const [a, b] = kiteAt(sim.x, sim.y, sim.th); tooHigh(c, [v.px(a), v.py(b)]); } } specks(c, body);
      weather.fog(c, v, 1); weather.front(c, v, dt, sim); whiteout(c);
      if (big) { const a = clamp(big.t * 2.5, 0, 1) * clamp((3 - big.t) * 1.4, 0, 1); c.globalAlpha = a; c.textAlign = 'center'; c.fillStyle = TEXT; c.font = `700 ${big.find ? 20 : 27}px Archivo, sans-serif`; shade(c, big.text, v.W / 2, 88 - 4 * big.t); c.fillText(big.text, v.W / 2, 88 - 4 * big.t); if (big.find) { c.font = '400 14px Archivo, sans-serif'; shade(c, 'Left by the Vesper party', v.W / 2, 108 - 4 * big.t); c.fillText('Left by the Vesper party', v.W / 2, 108 - 4 * big.t); } c.globalAlpha = 1; }
      const dark = Math.max(veil, sim.lost ? clamp(1 - sim.lost / 0.4, 0, sim.dead ? 0.7 : 1) : 0); if (dark > 0) { c.globalAlpha = dark; c.fillStyle = look.ink || INK; c.fillRect(0, 0, v.W, v.H); c.globalAlpha = 1; }
      return body;
    },
  };
}
