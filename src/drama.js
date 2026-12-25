// The big moments: what comes down behind you, the cave, the columns of warm air, and the Vesper party's things.
import { clamp, lerp, hash, mix, alpha, smooth, TAU } from './util.js';
import { RELICS } from './relics.js';
import { drawIcon } from './icons.js';

export function makeDrama(course, look) {
  const { land, even } = course, S = look.snow, mine = RELICS[course.def.id] || [];
  const LIT = look.light; let shaft = null;
  /** A column of light, soft on every side, painted once. */
  const column = () => {
    if (shaft) return shaft; shaft = document.createElement('canvas'); shaft.width = 48; shaft.height = 96; const x = shaft.getContext('2d'), im = x.createImageData(48, 96), n = parseInt(LIT.slice(1, 7), 16);
    for (let j = 0; j < 96; j++) for (let i = 0; i < 48; i++) { const u = (i - 23.5) / 24, v = j / 95, o = (j * 48 + i) * 4, a = Math.max(0, 1 - u * u) ** 2 * smooth(0, 0.6, v); im.data[o] = n >> 16; im.data[o + 1] = (n >> 8) & 255; im.data[o + 2] = n & 255; im.data[o + 3] = 120 * a; }
    x.putImageData(im, 0, 0); return shaft;
  };

  // ---- the cave, painted once: the far wall, and four clusters of crystals
  const DEEP = look.cave || [S[4], S[3], S[2]], DAY = look.sky[look.sky.length - 1]; let cavernT = null, gemsT = null;
  /** A wall of blue ice, 90 metres of it, the same again at each end: big slabs, old layers, faint crystals deep inside. */
  const cavern = () => {
    if (cavernT) return cavernT; const W = 90, H = 46, z = 9, cv = cavernT = document.createElement('canvas'); cv.width = W * z; cv.height = H * z; const c = cv.getContext('2d'); c.scale(z, z);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, DEEP[0]); g.addColorStop(0.5, DEEP[1]); g.addColorStop(0.8, DEEP[2]); g.addColorStop(1, mix(DEEP[2], look.ice[1], 0.25)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const again = f => { for (const o of [-W, 0, W]) { c.save(); c.translate(o, 0); f(); c.restore(); } };
    // slabs, all leaning the way the glacier has pushed them, each a little to or from the light
    for (let i = 0; i < 30; i++) { const x = hash(i * 3) * W, y = hash(i * 7) * H, l = 7 + 12 * hash(i * 5), w = 1.6 + 4 * hash(i * 9), lit = hash(i * 11) > 0.5, e = -0.95 + 0.35 * hash(i * 13), dx = Math.cos(e) * l, dy = Math.sin(e) * l; again(() => { c.fillStyle = alpha(lit ? mix(DEEP[2], look.ice[1], 0.35) : DEEP[0], lit ? 0.17 : 0.24); c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x - dx * 0.2 + w, y - dy * 0.35 + w * 0.5); c.lineTo(x + dx, y + dy); c.lineTo(x + dx * 0.25 - w * 0.8, y + dy * 0.3 - w * 0.4); c.fill(); }); }
    c.fillStyle = alpha(look.ice[1], 0.13); for (let b = 0; b < 6; b++) { const y = 5 + b * 7.1, q = x => 1.5 * Math.sin(x / W * TAU + b * 2) + 0.7 * Math.sin(x / W * TAU * 3 + b); c.beginPath(); for (let x = 0; x <= W; x += 2) c.lineTo(x, y + q(x)); for (let x = W; x >= 0; x -= 2) c.lineTo(x, y + q(x) + 0.2 + 1.1 * Math.max(0, Math.sin(x / W * TAU * 2 + b * 1.7))); c.fill(); }
    for (let i = 0; i < 9; i++) { const x = (i + 0.5 * hash(i)) * 10, y = 34 + 9 * hash(i * 3), h = 6 + 10 * hash(i * 5); again(() => { for (let j = -1; j <= 1; j++) { const w = 1.4 + 1.2 * hash(i * 9 + j), l = h * (j ? 0.62 : 1), bx = x + j * 2.2, tx = bx + j * 1.6; c.fillStyle = alpha(look.ice[1], 0.13); c.beginPath(); for (const [p, q] of [[-w, 0], [-w * 0.9, 0.8], [0, 1], [w * 0.9, 0.74], [w, 0]]) c.lineTo(bx + (tx - bx) * q + p, y - l * q); c.fill(); } }); }
    return cv;
  };
  /** Clusters of clear crystal, standing up. Hung upside down they do for the roof. */
  const gems = () => gemsT ||= [0, 1, 2, 3].map(s => {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 180; cv.height = 180; const lit = mix(look.ice[1], DEEP[2], 0.7), dark = mix(look.ice[0], DEEP[1], 0.68), n = 4 + s % 3, list = Array.from({ length: n }, (_, i) => { const o = (i - (n - 1) / 2) / n * 2; return { o, h: 176 * (1 - 0.62 * Math.abs(o) - 0.16 * hash(s * 7 + i)), w: 15 + 10 * hash(s * 5 + i) }; }).sort((a, b) => a.h - b.h);
    for (const { o, h, w } of list) { const x = 90 + o * 50, tip = x + o * h * 0.34, at = (p, q) => [lerp(x, tip, q) + p * w, 180 - h * q], face = (col, pts) => { c.fillStyle = col; c.beginPath(); for (const p of pts) c.lineTo(...at(...p)); c.fill(); };
      face(mix(dark, S[3], 0.35), [[-1, 0], [-0.95, 0.76], [0, 1], [-0.1, 0.68], [-0.2, 0]]); face(mix(dark, lit, 0.45), [[-0.2, 0], [-0.1, 0.68], [0, 1], [0.35, 0.72], [0.4, 0]]); face(mix(dark, S[4], 0.3), [[0.4, 0], [0.35, 0.72], [0, 1], [0.95, 0.7], [1, 0]]); face(mix(lit, look.ice[1], 0.14), [[-0.95, 0.76], [0, 1], [-0.1, 0.68]]); c.strokeStyle = alpha(look.ice[1], 0.22); c.lineWidth = 1.6; c.beginPath(); c.moveTo(...at(-0.12, 0.08)); c.lineTo(...at(-0.1, 0.68)); c.lineTo(...at(0, 1)); c.stroke(); }
    // rooted in the ice: the feet fade into the wall
    c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 180, 0, 118); g.addColorStop(0, '#000000'); g.addColorStop(1, '#00000000'); c.globalAlpha = 0.55; c.fillStyle = g; c.fillRect(0, 0, 180, 180); return cv;
  });

  // Beside the volcano it is hot ash that comes down, lit from inside.
  const WALL = look.vein ? ['#e8743a', '#8c4150', '#5e2d45', '#ffa65c'] : [mix(S[0], S[1], 0.55), mix(S[0], S[1], 0.22), mix(S[0], '#ffffff', 0.5), mix(S[0], '#ffffff', 0.4)];
  /** A wall of falling snow, rolling over itself. */
  function avalanche(c, v, ch, fade) {
    const { px, py, k, t, x0, H } = v, X = ch.x; if (X < x0 - 14) return;
    c.globalAlpha = fade;
    for (const [back, col, r0, tall, sp] of [[0, WALL[0], 5.2, 13, 2.1], [6, WALL[1], 6.4, 21, 1.6], [15, WALL[2], 8, 27, 1.2]]) {
      const edge = X - back; if (edge < x0 - 12) continue; c.fillStyle = col; c.beginPath(); const n = 6, left = px(x0) - 40;
      c.moveTo(left, py(land(x0) - 1)); c.lineTo(left, py(even(edge) + tall + 10));
      for (let i = n; i >= 0; i--) { const u = i / n, x = edge - 13 * u * u + Math.sin(t * sp * 2 + i * 2.1 + back) * 0.9, y = even(edge) + u * tall + Math.sin(t * sp * 3 + i * 1.7) * 0.7, r = r0 * (0.75 + 0.35 * hash(i + back)) * k; c.lineTo(px(x), py(y)); c.moveTo(px(x) + r, py(y)); c.arc(px(x), py(y), r, 0, TAU); c.moveTo(px(x), py(y)); }
      c.lineTo(px(edge), py(land(edge) - 1)); c.fill();
      c.beginPath(); c.moveTo(left, py(even(edge) + tall)); c.lineTo(px(edge - 13), py(even(edge) + tall)); c.lineTo(px(edge), py(even(edge))); for (let x = edge; x > x0 - 4; x -= 3) c.lineTo(px(x), py(land(x) - 1.6 - 0.5 * Math.sin(x))); c.lineTo(left, py(land(x0 - 4) - 1.6)); c.fill();
    }
    // lumps thrown ahead of it
    c.fillStyle = WALL[3]; c.beginPath(); for (let i = 0; i < 16; i++) { const u = (t * (0.9 + hash(i) * 0.7) + hash(i * 3)) % 1, x = X + 1 + u * (4 + 9 * hash(i * 5)), y = land(x) + Math.sin(Math.PI * u) * (2 + 6 * hash(i * 7)), r = (0.25 + 0.5 * hash(i * 9)) * k * (1 - u * 0.5); c.moveTo(px(x) + r, py(y)); c.arc(px(x), py(y), r, 0, TAU); } c.fill(); c.globalAlpha = 1;
  }

  /** The ice letting go: slabs tip over and slide into black water. */
  function breaking(c, v, ch, fade) {
    const { px, py, k, t, x0, H } = v, X = ch.x; if (X < x0 - 14) return; const from = Math.max(x0 - 4, ch.start), size = 8.5, wet = look.pit;
    if (X > from) {
      const q = c.createLinearGradient(0, py(even(X)) - 6, 0, H); q.addColorStop(0, wet[0]); q.addColorStop(1, wet[1]); c.fillStyle = q; c.beginPath(); c.moveTo(px(X), py(land(X)) - 3);
      for (let x = X; x > from; x -= 3) c.lineTo(px(x), py(even(x) - 3.4 * smooth(0, 9, X - x)) + Math.sin(x * 0.9 + t * 2.4) * 0.12 * k - 2); c.lineTo(px(from), py(even(from) - 3.4)); c.lineTo(px(from), H + 30); c.lineTo(px(X) - 0.8 * k, H + 30); c.lineTo(px(X) - 0.8 * k, py(land(X) - 6)); c.fill();
      for (let i = Math.floor(X / size); i * size > from - size; i--) {
        const cx = i * size - 0.5, age = clamp((X - cx) / 24, 0, 3); if (age <= 0 || cx < ch.start) continue; const h = hash(i * 7 + 2), dir = h > 0.5 ? 1 : -1, tilt = dir * (0.15 + 0.85 * h) * smooth(0, 1.5, age) + 0.06 * Math.sin(t * 2 + i), sink = 0.4 + 3.6 * smooth(0, 1, age) + 1.6 * smooth(1.2, 3, age);
        const w = size * (0.42 + 0.12 * h), th = 2.3 + h, Y = py(even(cx) - sink + 0.25 * Math.sin(t * 1.7 + i * 2)), Q = px(cx), co = Math.cos(tilt), si = Math.sin(tilt), P = (a, b) => [Q + (a * co - b * si) * k, Y + (a * si + b * co) * k];
        c.fillStyle = look.ice[1]; c.beginPath(); for (const [a, b] of [[-w, 0], [w, 0], [w * 0.9, th], [w * 0.3, th * 1.25], [-w * 0.75, th * 0.95]]) c.lineTo(...P(a, b)); c.fill(); c.fillStyle = S[0]; c.beginPath(); for (const [a, b] of [[-w, 0], [w, 0], [w, 0.75], [-w * 0.98, 0.65]]) c.lineTo(...P(a, b)); c.fill();
      }
    }
    // spray at the edge, and cracks racing ahead of it
    c.globalAlpha = 0.85 * fade; c.fillStyle = S[0]; c.beginPath(); for (let i = 0; i < 18; i++) { const u = (t * (1 + hash(i)) + hash(i * 3)) % 1, x = X - 5 + 7 * hash(i * 5) + u * 2, y = even(X) - 1 + Math.sin(Math.PI * u) * (3 + 8 * hash(i * 7)), r = (0.2 + 0.42 * hash(i * 9)) * k * (1.15 - u); c.moveTo(px(x) + r, py(y)); c.arc(px(x), py(y), r, 0, TAU); } c.fill();
    if (!ch.out) { c.strokeStyle = wet[0]; c.lineWidth = Math.max(1.4, 0.2 * k); c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let j = 0; j < 3; j++) { let x = X + 1 + j * 5 + 2 * Math.sin(t * 3 + j); c.moveTo(px(x), py(land(x))); for (let i = 1; i < 5; i++) { x += (hash(j * 9 + i) - 0.2) * 1.5; c.lineTo(px(x), py(land(x) - i * 1.1)); } } c.stroke(); }
    c.globalAlpha = 1;
  }

  return {
    /** Where the ice has gone already, so there is nothing left to draw. */
    lost: sim => (sim.chase && sim.chase.kind !== 'avalanche' ? sim.chase.x : -1e9),
    /** Behind the ice: the inside of a cave, and warm air rising out of a rift. */
    behind(c, v) {
      const { px, py, k, t, x0, x1, H } = v;
      for (const d of course.decks) if (d.kind === 'cave' && d.x1 > x0 - 14 && d.x0 < x1 + 14) {
        // The far wall, cut to the shape of the cave. Everything on it is one picture sliding by at its own pace, so nothing on it can blink in or out.
        const a = Math.max(d.x0 - 1, x0 - 2), b = Math.min(d.x1 + 1, x1 + 2), at = f => clamp(f, d.x0, d.x1), T = cavern(), tw = 90, slip = v.camX * 0.42, mid = (a + b) / 2, up = py(d.roof(at(mid)) + 10), tall = 46 * k;
        if (b > a) {
          c.save(); c.beginPath(); c.moveTo(px(a), H + 20); for (let x = Math.floor(a / 4) * 4; x < b; x += 4) c.lineTo(px(Math.max(a, x)), py(d.roof(at(x)) + 3)); c.lineTo(px(b), py(d.roof(at(b)) + 3)); c.lineTo(px(b), H + 20); c.closePath(); c.clip();
          for (let q = Math.floor((a - slip) / tw) * tw + slip; q < b; q += tw) c.drawImage(T, px(q), up, tw * k + 0.8, tall); if (up > 0) { c.fillStyle = DEEP[0]; c.fillRect(0, 0, v.W, up + 1); } if (up + tall < H) { c.fillStyle = DEEP[2]; c.fillRect(0, up + tall - 1, v.W, H); }
          // Crystals, well back in the cave: they slide by slower than the track, they are the colour of the wall, and their feet are behind a rise of ice on the far side.
          const slide = v.camX * 0.2, far = x => land(at(x)) + 2.3 + 0.8 * Math.sin((x - slide) / 7.3) + 0.5 * Math.sin((x - slide) / 3.1);
          for (const roof of [1, 0]) for (let i = Math.floor((x0 - slide - 14) / 13); i * 13 < x1 - slide + 14; i++) { const n = hash(i * 5 + 1 + roof * 40); if (n < 0.36) continue; const X = i * 13 + 6 * hash(i * 9 + roof) + roof * 5 + slide, w = 8 + 5 * n, h = 6.5 + 7 * hash(i * 13 + roof); if (X < a - w || X > b + w) continue; const G = gems()[Math.floor(hash(i * 17 + roof) * 4)], Y = roof ? py(d.roof(at(X)) + 2) : py(far(X) - 2.4); c.save(); c.translate(px(X), Y); c.scale(hash(i * 3) > 0.5 ? 1 : -1, roof ? -1 : 1); c.drawImage(G, -w * k / 2, -h * k, w * k, h * k); c.restore();
            const glint = Math.sin(t * 1.1 + i * 2.3 + roof * 4); if (glint > 0.8) { const r = (glint - 0.8) * 2.4 * k, sx = px(X + (hash(i * 7) - 0.5) * 2), sy = Y + (roof ? 1 : -1) * h * k * 0.62; c.globalAlpha = 0.5; c.fillStyle = look.ice[1]; c.beginPath(); for (let q = 0; q < 8; q++) { const e = q * Math.PI / 4, z = q % 2 ? r * 0.16 : r; c.lineTo(sx + Math.cos(e) * z, sy + Math.sin(e) * z); } c.fill(); c.globalAlpha = 1; } }
          c.fillStyle = mix(DEEP[2], S[2], 0.3); c.beginPath(); for (let x = Math.floor(a / 2) * 2 - 2; x < b + 2; x += 2) c.lineTo(px(x), py(far(x))); c.lineTo(px(b), H + 20); c.lineTo(px(a), H + 20); c.fill();
          // Light falls through thin places in the roof, and comes in at both mouths.
          for (let i = Math.ceil((d.x0 + 26) / 41); i * 41 < d.x1 - 30; i++) { const X = i * 41 + 9 * hash(i), r = 2.4 + 2.6 * hash(i * 3); if (X < x0 - 24 || X > x1 + 8) continue; const y0 = py(d.roof(X) + 1), y1 = py(land(at(X + 6))), g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, alpha(look.ice[1], 0.34 + 0.06 * Math.sin(t * 0.8 + i))); g.addColorStop(1, alpha(look.ice[1], 0)); c.fillStyle = g; c.beginPath(); c.moveTo(px(X - r), y0); c.lineTo(px(X + r), y0); c.lineTo(px(X + r * 2.2 + 9), y1); c.lineTo(px(X - r * 0.8 + 7), y1); c.fill(); }
          for (const [m, s] of [[d.x0, 1], [d.x1, -1]]) { const X0 = px(m), X1 = px(m + 44 * s); if (Math.max(X0, X1) < 0 || Math.min(X0, X1) > v.W) continue; const g = c.createLinearGradient(X0, 0, X1, 0); g.addColorStop(0, alpha(DAY, 0.62)); g.addColorStop(0.35, alpha(DAY, 0.26)); g.addColorStop(1, alpha(DAY, 0)); c.fillStyle = g; c.fillRect(Math.min(X0, X1), 0, Math.abs(X1 - X0), H); }
          c.restore();
        }
        // Where the glacier comes down to the ground on the far side: a leg of ice at each mouth, so the cave has an edge you can believe.
        for (const [m, s] of [[d.x0, 1], [d.x1, -1]]) { if (m < x0 - 24 || m > x1 + 24) continue; const R = d.roof(m) + 4.6, G = land(m - 6 * s) - 2, y = f => py(lerp(G, R, f)), x = o => px(m + o * s), leg = (col, out, inn) => { c.fillStyle = col; c.beginPath(); out.forEach(([o, f]) => c.lineTo(x(o), y(f))); inn.slice().reverse().forEach(([o, f]) => c.lineTo(x(o), y(f))); c.fill(); };
          const out = [[-12, 0], [-8.6, 0.12], [-7.4, 0.3], [-5, 0.42], [-4.6, 0.62], [-2.6, 0.8], [-2.4, 1]], fold = [[-5, 0], [-3.6, 0.16], [-3.4, 0.34], [-0.8, 0.5], [-1, 0.68], [2.2, 0.86], [3, 1]], inn = [[7.5, 0], [4.6, 0.14], [3, 0.34], [2.8, 0.55], [4.4, 0.74], [8, 0.9], [13, 1]];
          leg(S[2], out, fold); leg(mix(S[3], S[2], 0.25), fold, inn); leg(mix(S[2], S[1], 0.55), out, out.map(([o, f], n) => [o + 0.7 + (n % 2) * 0.5, f])); leg(look.ice[1], inn.map(([o, f], n) => [o - 0.45 - (n % 2) * 0.35, f]), inn); }
      }
      for (const q of course.drafts) if (q.x1 > x0 && q.x0 < x1) {
        const L = px(q.x0 - 4), R = px(q.x1 + 4), T = py(q.top + 26), B = py(q.base); c.globalAlpha = 0.85 + 0.15 * Math.sin(t * 2 + q.x0); c.drawImage(column(), L, T, R - L, B - T); c.globalAlpha = 1;
        // Snow carried up on it, circling as it goes: near flakes are bigger, and pass in front.
        c.fillStyle = LIT; for (const near of [0, 1]) { c.globalAlpha = near ? 0.75 : 0.35; c.beginPath(); for (let i = near; i < 34; i += 2) { const u = (t * (0.24 + 0.16 * hash(i)) + hash(i * 3)) % 1, a = u * 9 + i * 2.4, z = Math.sin(a) > 0; if (z !== !!near) continue; const x = (q.x0 + q.x1) / 2 + Math.cos(a) * (q.x1 - q.x0) * (0.2 + 0.22 * hash(i * 7)), y = lerp(q.base, q.top + 8, u), r = (0.13 + 0.13 * hash(i * 5)) * k * (near ? 1.3 : 0.8) * Math.min(1, 5 * u, 5 * (1 - u)); c.moveTo(px(x) + r, py(y)); c.arc(px(x), py(y), r, 0, TAU); } c.fill(); } c.globalAlpha = 1;
      }
    },
    /** Is there nothing but ice on the screen? Then nobody need paint the sky. */
    sealed({ x0, x1, py }) { return course.decks.some(d => { if (d.kind !== 'cave' || x0 < d.x0 + 15 || x1 > d.x1 - 15) return false; for (let i = 0; i <= 8; i++) { const x = lerp(x0, x1, i / 8), e = Math.min(x - d.x0, d.x1 - x); if (py(d.roof(x) + 3 + 40 * (1 - Math.exp(-e / 21))) > -4) return false; } return true; }); },
    /** In front: the glacier you ride under. It starts as a snout and rises out of sight, with its icicles underneath. */
    roof(c, v) {
      const { px, py, k, x0, x1 } = v;
      for (const d of course.decks) if (d.kind === 'cave' && d.x1 > x0 - 20 && d.x0 < x1 + 20) {
        const a = Math.max(d.x0 - 3, x0 - 6), b = Math.min(d.x1 + 3, x1 + 6), at = f => clamp(f, d.x0, d.x1), jag = x => d.roof(at(x)) + 0.9 * hash(Math.round(x / 3)) + 3.2 * Math.max(0, d.x0 - x, x - d.x1) / 3, xs = [a]; for (let x = Math.ceil(a / 3) * 3; x < b; x += 3) if (x > a) xs.push(x); xs.push(b);
        // the top of the ice: steps of broken blocks, climbing away from each mouth
        const top = x => { const e = Math.max(0, Math.min(x - d.x0 + 3, d.x1 + 3 - x)), n = Math.floor(x / 4.5); return d.roof(at(x)) + 3.6 + 40 * (1 - Math.exp(-e / 21)) + (e > 1 ? 2.6 * hash(n * 7) * Math.min(1, e / 8) : 0); };
        const layer = (col, low, high) => { c.fillStyle = col; c.beginPath(); for (const x of xs) c.lineTo(px(x), py(jag(x) + low)); for (let i = xs.length; i--;) c.lineTo(px(xs[i]), py(Math.max(jag(xs[i]) + low, top(xs[i]) - high))); c.fill(); };
        layer(S[0], 0, 0); layer(S[1], 0, 0.9); layer(S[2], 0, 3); layer(look.ice[1], 0, 6.5); layer(S[3], 1.1, 6.5); layer(S[4], 6, 10);
        c.fillStyle = look.ice[0]; c.beginPath(); for (let i = Math.floor(Math.max(a, d.x0 + 1) / 2.7) + 1; i * 2.7 < Math.min(b, d.x1 - 1); i++) { const x = i * 2.7, h = hash(i * 3); if (h < 0.35) continue; const Y = py(jag(x)) - 3; c.moveTo(px(x - 0.42), Y); c.lineTo(px(x), Y + (0.8 + 2.4 * h * h) * k); c.lineTo(px(x + 0.42), Y); } c.fill();
      }
    },
    chase(c, v, sim) {
      const ch = sim.chase; if (!ch) return; if (ch.kind !== 'avalanche') return breaking(c, v, ch, clamp(1 - ch.out, 0, 1)); const fade = clamp(1 - (ch.out - 1.6) / 1.4, 0, 1); if (fade <= 0) return;
      avalanche(c, v, ch, fade);
    },
    /** `found` marks the ones you already have at home: they are still there, but faint. */
    relics(c, v, sim, found = []) {
      const { px, py, k, t, x0, x1 } = v, s = Math.max(17, 2.5 * k);
      course.relics.forEach((r, i) => {
        if (r.x < x0 - 12 || r.x > x1 + 12 || !mine[i]) return; const gone = r.got ? sim.t - r.got : 0, air = r.how === 'sky' || r.how === 'far', a = found[i] ? 0.5 : 1, sw = Math.sin(t * 1.3 + i * 2), X = px(r.x) + sw * 2, Y = py(r.y) + sw;
        if (gone && !air || gone > 5) return;
        if (air) {
          const bx = X + 3 * sw, by = Y - 6.2 * k - gone * gone * 26 - gone * 30, R = Math.max(12, 1.9 * k); c.globalAlpha = a; c.strokeStyle = look.hud || S[0]; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, by + R); c.quadraticCurveTo(bx - 3, (by + Y) / 2, gone ? bx : X, gone ? by + R + 4 * k : Y - s * 0.6); c.stroke();
          c.fillStyle = '#f6f1e6'; c.beginPath(); c.moveTo(bx, by + R * 1.35); c.bezierCurveTo(bx - R * 0.5, by + R * 0.8, bx - R, by + R * 0.4, bx - R, by - R * 0.1); c.bezierCurveTo(bx - R, by - R * 1.35, bx + R, by - R * 1.35, bx + R, by - R * 0.1); c.bezierCurveTo(bx + R, by + R * 0.4, bx + R * 0.5, by + R * 0.8, bx, by + R * 1.35); c.fill();
          c.fillStyle = '#ff5a43'; c.beginPath(); c.moveTo(bx - R * 0.98, by + R * 0.1); c.quadraticCurveTo(bx, by + R * 0.42, bx + R * 0.98, by + R * 0.1); c.lineTo(bx + R * 0.8, by + R * 0.5); c.quadraticCurveTo(bx, by + R * 0.78, bx - R * 0.8, by + R * 0.5); c.fill();
        }
        if (gone) { c.globalAlpha = 1; return; }
        const pulse = 1 + 0.07 * Math.sin(t * 3 + i); c.globalAlpha = 0.28 * a; c.fillStyle = '#ffd98c'; c.beginPath(); c.arc(X, Y, s * 1.05 * pulse, 0, TAU); c.fill(); c.globalAlpha = 0.92 * a; c.fillStyle = '#10181f'; c.beginPath(); c.arc(X, Y, s * 0.78, 0, TAU); c.fill(); c.strokeStyle = '#ffd98c'; c.lineWidth = 1.6; c.stroke(); drawIcon(c, mine[i].icon, X, Y, s, '#ffe9cf', 1.9); c.globalAlpha = 1;
      });
    },
    name: i => mine[i]?.name,
  };
}
