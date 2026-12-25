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
      for (const d of course.decks) if (d.kind === 'cave' && d.x1 > x0 && d.x0 < x1) {
        const a = Math.max(d.x0 + 1, x0), b = Math.min(d.x1 - 1, x1), g = c.createLinearGradient(0, py(even((a + b) / 2)) - 30 * k, 0, py(even((a + b) / 2)) + 4 * k); g.addColorStop(0, look.cave?.[0] || S[4]); g.addColorStop(0.55, look.cave?.[1] || S[3]); g.addColorStop(1, look.cave?.[2] || S[2]);
        c.fillStyle = g; c.beginPath(); c.moveTo(px(a), H + 20); for (let x = a; x < b; x += 4) c.lineTo(px(x), py(d.roof(x) + 3)); c.lineTo(px(b), py(d.roof(b) + 3)); c.lineTo(px(b), H + 20); c.fill();
        // Light falls through thin places in the roof, and crystals stand along the far wall, sliding by at half speed.
        const slip = v.camX * 0.5, w = 15, wall = f => clamp(f, d.x0 + 1, d.x1 - 1);
        c.fillStyle = look.ice[0]; for (let i = Math.floor((a - slip) / 46) - 1; i * 46 + slip < b + 46; i++) { const X = i * 46 + slip + 14 * hash(i), r = 3 + 4 * hash(i * 3); if (X < d.x0 + 8 || X > d.x1 - 16) continue; c.globalAlpha = 0.1 + 0.04 * Math.sin(t * 0.8 + i); c.beginPath(); c.moveTo(px(X - r), py(d.roof(X) + 1)); c.lineTo(px(X + r), py(d.roof(X) + 1)); c.lineTo(px(X + r * 2.3 + 7), py(land(wall(X + 7)) - 2)); c.lineTo(px(X - r * 1.2 + 5), py(land(wall(X + 5)) - 2)); c.fill(); }
        for (const top of [0, 1]) for (let i = Math.floor((a - slip) / w) - 1; i * w + slip < b + w; i++) {
          const h = hash(i * 5 + 1 + top * 40), X = i * w + slip + 6 * hash(i * 9 + top); if (h < 0.3 || X < d.x0 + 5 || X > d.x1 - 5) continue; const base = top ? d.roof(X) + 1 : land(X) - 1.5, dir = top ? -1 : 1;
          for (let j = -1; j <= 1; j++) { const n = hash(i * 11 + j * 3 + top), tall = (3 + 7 * h) * (j ? 0.5 + 0.3 * n : 1) * dir, wd = 1 + 1.1 * h, bx = X + j * wd * 1.25, tx = bx + (j * 0.32 + (n - 0.5) * 0.3) * Math.abs(tall), at = (p, q) => [px(lerp(bx, tx, q) + p * wd), py(base + tall * q)];
            c.globalAlpha = 0.5; c.fillStyle = mix(look.ice[1], S[3], 0.62); c.beginPath(); for (const [p, q] of [[-0.8, 0], [-0.75, 0.74], [0, 1], [0.75, 0.68], [0.8, 0]]) c.lineTo(...at(p, q)); c.fill();
            c.fillStyle = mix(look.ice[0], S[2], 0.45); c.beginPath(); for (const [p, q] of [[0.1, 0], [0.1, 0.66], [0, 1], [0.75, 0.68], [0.8, 0]]) c.lineTo(...at(p, q)); c.fill(); }
        }
        c.globalAlpha = 1;
      }
      for (const q of course.drafts) if (q.x1 > x0 && q.x0 < x1) {
        const L = px(q.x0 - 4), R = px(q.x1 + 4), T = py(q.top + 26), B = py(q.base); c.globalAlpha = 0.85 + 0.15 * Math.sin(t * 2 + q.x0); c.drawImage(column(), L, T, R - L, B - T); c.globalAlpha = 1;
        // Snow carried up on it, circling as it goes: near flakes are bigger, and pass in front.
        c.fillStyle = LIT; for (const near of [0, 1]) { c.globalAlpha = near ? 0.75 : 0.35; c.beginPath(); for (let i = near; i < 34; i += 2) { const u = (t * (0.24 + 0.16 * hash(i)) + hash(i * 3)) % 1, a = u * 9 + i * 2.4, z = Math.sin(a) > 0; if (z !== !!near) continue; const x = (q.x0 + q.x1) / 2 + Math.cos(a) * (q.x1 - q.x0) * (0.2 + 0.22 * hash(i * 7)), y = lerp(q.base, q.top + 8, u), r = (0.13 + 0.13 * hash(i * 5)) * k * (near ? 1.3 : 0.8) * Math.min(1, 5 * u, 5 * (1 - u)); c.moveTo(px(x) + r, py(y)); c.arc(px(x), py(y), r, 0, TAU); } c.fill(); } c.globalAlpha = 1;
      }
    },
    /** In front: the roof of a cave with its icicles. */
    roof(c, v) {
      const { px, py, k, x0, x1 } = v;
      for (const d of course.decks) if (d.kind === 'cave' && d.x1 > x0 - 20 && d.x0 < x1 + 20) {
        const a = Math.max(d.x0, x0 - 6), b = Math.min(d.x1, x1 + 6), top = Math.min(-20, py(d.roof(d.x0) + 60)), jag = x => d.roof(x) + 0.9 * hash(Math.round(x / 3));
        const run = o => { c.beginPath(); c.moveTo(px(a) + (a === d.x0 ? (o * 0.5 + 5) * k : 0), top); c.lineTo(px(a) - (a === d.x0 ? 1.2 * k : 0), py(d.roof(a) + 6 + o)); for (let x = Math.ceil(a / 3) * 3; x <= b; x += 3) c.lineTo(px(x), py(jag(x) + o)); c.lineTo(px(b) + (b === d.x1 ? 1.2 * k : 0), py(d.roof(b) + 6 + o)); c.lineTo(px(b) - (b === d.x1 ? (o * 0.5 + 5) * k : 0), top); c.fill(); };
        c.fillStyle = look.ice[1]; run(0); c.fillStyle = S[3]; run(1.1); c.fillStyle = S[4]; run(6);
        c.fillStyle = look.ice[0]; c.beginPath(); for (let i = Math.ceil(a / 2.7); i * 2.7 < b; i++) { const x = i * 2.7, h = hash(i * 3); if (h < 0.35 || x < d.x0 + 1) continue; const Y = py(jag(x)) - 3; c.moveTo(px(x - 0.42), Y); c.lineTo(px(x), Y + (0.8 + 2.4 * h * h) * k); c.lineTo(px(x + 0.42), Y); } c.fill();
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
