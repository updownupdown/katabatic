// Everything far away: sky, stars, moon, northern lights and ridges.
import { clamp, lerp, hash, alpha, mix, TAU } from './util.js';
import { makeScenery } from './scenery.js';

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
};

const NOISE = Float32Array.from({ length: 512 }, (_, i) => hash(i * 1.37 + 5));

const painted = [];   // the last skies, ready to be used again
export function makeSky(look) {
  let W = 0, H = 0, still = null, halo = null, glow = 0, starIn = 3, showerT = 0; const stars = [];
  const A = look.aurora, land = makeScenery(look);
  const aur = { cv: null, cx: null, w: 0, h: 0, at: 0, level: A.base, surge: 0, sum: null, soft: null, tmp: null, img: null, t: 0, drift: 0, on: 0, wait: 0, shown: false, clock: 0 };
  // How one ray is lit from its sharp lower edge upward: a flash of pale light, the body, and a long fade.
  const RAY = 128, rays = A.colours.map(cols => {
    const c = canvas(2, RAY), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, RAY);
    for (const [p, col, a] of [[0, 1, 0], [0.018, A.fringe || cols[0], 0.5], [0.05, 0, 1], [0.1, 0, 0.8], [0.19, 1, 0.62], [0.34, 1, 0.38], [0.52, 2, 0.24], [0.74, 2, 0.1], [1, 2, 0]]) g.addColorStop(p, alpha(typeof col === 'string' ? col : cols[col], a));
    x.fillStyle = g; x.fillRect(0, 0, 2, RAY);
    // Kept as plain numbers, light already multiplied by strength, so a curtain can be summed without the canvas.
    const d = x.getImageData(0, 0, 1, RAY).data, out = new Float32Array((RAY + 2) * 4);
    for (let i = 0; i < RAY; i++) { const a = d[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) out[i * 4 + k] = d[i * 4 + k] * a; out[i * 4 + 3] = a; }
    return out;
  });

  function paintStill(w, h, scale) {
    W = w; H = h; const old = painted.find(p => p.look === look && p.w === w && p.h === h && p.scale === scale); if (old) { still = old.still; land.resize(w, h, scale); return lay(w, h); }
    const m = canvas(w * scale, h * scale), c = m.getContext('2d');
    c.scale(scale, scale);
    const g = c.createLinearGradient(0, 0, 0, h * 0.86);
    look.sky.forEach((col, i) => g.addColorStop(i / (look.sky.length - 1), col));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (look.sun) {
      const { x, y, r, colour, strength = 0.8 } = look.sun, X = x * w, Y = y * h;
      c.save(); c.translate(X, Y); c.scale(1.9, 1);
      const q = c.createRadialGradient(0, 0, 0, 0, 0, r);
      q.addColorStop(0, alpha(colour, strength)); q.addColorStop(0.35, alpha(colour, strength * 0.42)); q.addColorStop(1, alpha(colour, 0));
      c.fillStyle = q; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
      if (look.sun.disc) { c.fillStyle = look.sun.discColour || '#fff2dc'; c.beginPath(); c.arc(X, Y, look.sun.disc, 0, TAU); c.fill(); if (look.sun.cut) { c.fillStyle = alpha(look.sky[3], 0.75); for (const [o, t] of [[0.02, 1.6], [0.24, 2.6], [0.46, 3.8]]) c.fillRect(X - look.sun.disc, Y + look.sun.disc * o, look.sun.disc * 2, t); } }
    }
    c.fillStyle = look.starColour || '#dff5ec';
    const n = Math.round(230 * (look.stars ?? 1));
    for (let i = 0; i < n; i++) {
      const y = hash(i * 5 + 1) * h * 0.62;
      c.globalAlpha = (0.2 + hash(i) * 0.75) * (1 - y / h / 0.72);
      c.beginPath(); c.arc(hash(i * 3) * w, y, hash(i + 7) > 0.94 ? 1.4 : 0.75, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    if (look.moon) {
      const { x, y, r } = look.moon, X = x * w, Y = y * h, col = look.moon.colour || '#f4efdd';
      const q = c.createRadialGradient(X, Y, r * 0.9, X, Y, r * 2.6);
      q.addColorStop(0, alpha(col, 0.42)); q.addColorStop(0.4, alpha(col, 0.13)); q.addColorStop(1, alpha(col, 0));
      c.fillStyle = q; c.fillRect(X - r * 3, Y - r * 3, r * 6, r * 6);
      c.fillStyle = col; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill();
      c.fillStyle = mix(col, look.sky[2], 0.1);
      for (const [a, b, q2] of [[-0.34, -0.28, 0.24], [0.26, -0.5, 0.1], [0.42, 0.05, 0.17], [-0.05, 0.12, 0.09]]) { c.beginPath(); c.arc(X + a * r, Y + b * r, q2 * r, 0, TAU); c.fill(); }
    }
    if (look.clouds) clouds(c, w, h, look.clouds);
    if (look.sea) sea(c, w, h, look.sea);
    still = m; painted.unshift({ look, w, h, scale, still }); painted.length = Math.min(painted.length, 2); land.resize(w, h, scale); lay(w, h);
  }
  function lay(w, h) {
    if (look.bloom) { halo = canvas(128, 128); const x = halo.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, alpha(look.bloom.colour, 0.85)); q.addColorStop(0.3, alpha(look.bloom.colour, 0.4)); q.addColorStop(1, alpha(look.bloom.colour, 0)); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }
    aur.w = Math.round(w / 3); aur.h = Math.round(h * 0.8 / 3);
    aur.cv = canvas(aur.w, aur.h); aur.cx = aur.cv.getContext('2d'); aur.img = aur.cx.createImageData(aur.w, aur.h); aur.sum = new Float32Array(aur.w * 4 * aur.h); aur.soft = new Float32Array(aur.w * 4 * aur.h); aur.tmp = new Float32Array(aur.w * 4 * aur.h); aur.at = 0; aur.wait = 0; aur.shown = false;
  }

  /** Clouds, painted once: thin lit bars at dawn and dusk, lens clouds by day, a veil, or slabs of storm. */
  function clouds(c, w, h, q) {
    const span = q.y[1] - q.y[0];
    for (let i = 0; i < q.n; i++) {
      const a = hash(i * 3.1 + 1), b = hash(i * 7.7 + 2), d = hash(i * 1.9 + 4), y = h * (q.y[0] + span * (i + b * 0.8) / q.n), x = a * w;
      if (q.kind === 'bands') { const l = w * (0.12 + 0.3 * d), t = 1.6 + 5 * b; for (let k = 0; k < 4; k++) { const X = x + (hash(i + k * 9) - 0.5) * l * 0.8, L = l * (0.4 + 0.6 * hash(i * 2 + k)); c.globalAlpha = q.a * (0.35 + 0.5 * a); c.fillStyle = k % 2 ? q.under : q.colour; c.beginPath(); c.ellipse(X, y + k * t * 0.55, L / 2, t * (0.5 + 0.5 * hash(k + i)), -0.012, 0, TAU); c.fill(); } }
      else if (q.kind === 'lens') { const l = w * (0.07 + 0.1 * d); for (let k = 0; k < 3; k++) { const Y = y + k * l * 0.07, L = l * (1 - k * 0.24); c.globalAlpha = q.a * (0.55 + 0.4 * b); c.fillStyle = q.under; c.beginPath(); c.ellipse(x + k * l * 0.12, Y + L * 0.045, L, L * 0.075, -0.03, 0, TAU); c.fill(); c.fillStyle = q.colour; c.beginPath(); c.ellipse(x + k * l * 0.12, Y, L, L * 0.066, -0.03, 0, TAU); c.fill(); } }
      else { const slab = q.kind === 'slabs', l = w * (0.3 + 0.35 * d), t = h * (slab ? 0.05 + 0.06 * b : 0.04 + 0.05 * b); for (const X of [x - w * 0.5, x + w * 0.5]) { const g = c.createLinearGradient(0, y - t, 0, y + t); g.addColorStop(0, alpha(q.colour, 0)); g.addColorStop(0.55, alpha(q.colour, q.a * 0.6)); g.addColorStop(0.85, alpha(q.under, q.a * (slab ? 0.95 : 0.5))); g.addColorStop(1, alpha(q.under, 0)); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.moveTo(X - l, y); for (let k = 0; k <= 14; k++) c.lineTo(X - l + 2 * l * k / 14, y - t * Math.sin(Math.PI * k / 14) * (0.7 + 0.5 * hash(k + i * 3))); for (let k = 14; k >= 0; k--) c.lineTo(X - l + 2 * l * k / 14, y + t * Math.sin(Math.PI * k / 14) * (0.6 + 0.5 * hash(k * 2 + i))); c.fill(); } }
    }
    c.globalAlpha = 1;
  }
  /** Open water to the horizon, with the sun's path lying on it. */
  function sea(c, w, h, q) {
    const y0 = h * q.y, g = c.createLinearGradient(0, y0, 0, h * 0.9); g.addColorStop(0, q.top); g.addColorStop(1, q.bottom); c.fillStyle = g; c.fillRect(0, y0, w, h - y0);
    c.fillStyle = alpha(q.bottom, 0.35); for (let i = 0; i < 60; i++) { const f = hash(i * 3) ** 1.6, y = y0 + 3 + f * h * 0.24, l = 14 + 70 * f * hash(i); c.fillRect(hash(i * 5 + 1) * w - l / 2, y, l, 0.7 + f * 1.4); }
    if (!look.sun) return; const X = look.sun.x * w; c.fillStyle = q.glint;
    for (let i = 0; i < 70; i++) { const f = i / 70, y = y0 + 1 + f * h * 0.22, l = (8 + 46 * f) * (0.3 + 0.9 * hash(i * 7)); c.globalAlpha = 0.8 * (1 - f * 0.75); c.fillRect(X + (hash(i * 11) - 0.5) * (18 + 60 * f) - l / 2, y, l, 0.9 + f * 1.2); } c.globalAlpha = 1;
  }
  /** A shooting star every so often, and a shower of them when you brim over. */
  function meteor(c, dt) {
    if (!look.meteors) return; showerT = Math.max(0, showerT - dt); starIn -= dt * (1 + 9 * Math.min(1, aur.surge * 2)) * (showerT > 0 ? 26 : 1);
    if (starIn <= 0 && stars.length < 9) { const r = Math.random, big = r() < 0.12; stars.push({ x: W * (0.1 + 0.95 * r()), y: H * (0.01 + 0.26 * r()), a: 2.55 + r() * 0.22, l: (60 + r() * 100) * (big ? 1.8 : 1), t: 0, d: (0.45 + r() * 0.45) * (big ? 1.5 : 1), w: big ? 3 : 1.7 }); starIn = (0.4 + r() * 1.2) / look.meteors; }
    c.lineCap = 'round';
    for (let i = stars.length; i--;) {
      const s = stars[i]; s.t += dt; const u = s.t / s.d; if (u >= 1) { stars.splice(i, 1); continue; }
      const go = s.l * 2.4 * u, X = s.x + Math.cos(s.a) * go, Y = s.y + Math.sin(s.a) * go, L = s.l * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1)), x2 = X - Math.cos(s.a) * L, y2 = Y - Math.sin(s.a) * L;
      const g = c.createLinearGradient(X, Y, x2, y2); g.addColorStop(0, alpha('#ffffff', 0.95 * (1 - u))); g.addColorStop(1, alpha('#cfe0ff', 0)); c.strokeStyle = g; c.lineWidth = s.w; c.beginPath(); c.moveTo(X, Y); c.lineTo(x2, y2); c.stroke();
    }
  }

  /** Smooth noise along a line, 0 to 1. */
  const roll = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = NOISE[i & 511], b = NOISE[(i + 1) & 511]; return a + (b - a) * u; };

  /**
   * The lights, small and soft, redrawn about twenty times a second and shared out over the frames between.
   *
   * A curtain is a ribbon hanging in the sky, seen from below. We walk along the ribbon, which folds
   * and curls back on itself, and hang a ray from every step. Rays follow the lines of the Earth's field, so
   * all of them lean toward one point high overhead. Where the ribbon turns away from you the rays crowd
   * together and burn brighter, which is what makes the folds; where the ray noise runs dry there are dark gaps.
   */
  const curtains = () => { const m = A.colours.length, out = []; for (let j = m - 1; j >= 0; j--) { const on = clamp(aur.on * (m + 0.4) - j * 0.8, 0, 1); if (on > 0) out.push([j, on]); } return out; };
  function hang(j, on, i0, i1, N) {
    const { w, h, sum, drift, on: L } = aur, row = w * 4, t = aur.t, lut = rays[j], s = j * 37.7 + (look.seed || 0) * 3.1, off = drift * (3.2 - j * 0.7);
    const vx = w * (0.5 + 0.1 * Math.sin(s)), vy = -h * (1.4 + 0.25 * j), home = h * (0.86 - 0.21 * j), step = w * 1.4 / N, high = (A.height ?? 1) * (1 - 0.1 * j);
    let px = NaN;
    for (let i = i0 - 1; i < i1; i++) {
      const u = i / N * 5 + off, slow = roll(u * 0.55 + s + t * 0.02), th = u * 2.3 + 3.2 * roll(u * 0.5 + s + 60 - t * 0.03) + t * 0.09 + s, big = w * (0.05 + 0.075 * slow), curl = Math.sin(th * 2.7 + 1.3 + t * 0.13) * w * 0.016;
      const bx = (i / N * 1.4 - 0.2) * w - big * Math.sin(th) + curl, gap = Math.abs(bx - px); px = bx; if (i < i0) continue; if (bx < -w * 0.25 || bx > w * 1.25) continue;
      const by = home + h * (0.2 * (roll(u * 0.7 + s + 20 + t * 0.03) - 0.5) + 0.075 * (0.4 + slow) * Math.cos(th) + 0.02 * Math.cos(th * 2.7 + 1.3 + t * 0.13));
      // Strength: broad patches that come and go, then rays of every width drifting along the ribbon.
      const patch = roll(u * 0.8 + s + 100 - t * 0.05), mid = roll(u * 6.5 + s + 200 + t * 0.35), fine = roll(u * 31 + s + 300 - t * 0.8), p2 = clamp((patch - 0.24) * 1.75, 0, 1);
      const a = on * p2 * (0.25 + 0.75 * mid * mid) * (0.45 + 0.8 * fine * fine) * (0.5 + 0.75 * L) * step * 1.25 * clamp(gap / step + 0.12, 0.26, 1.15); if (a < 0.005) continue;
      const tall = h * (0.2 + 0.62 * p2 * (0.35 + 0.65 * L)) * (0.45 + 0.85 * mid * (0.6 + 0.4 * fine)) * high, k = RAY / tall;
      const lean = (vx - bx) / (by - vy), bow = (roll(u * 1.1 + s + 400 + t * 0.06) - 0.5) * 0.5 / h;
      const y1 = Math.min(h - 1, Math.floor(by)), y0 = Math.max(0, Math.ceil(by - tall));
      for (let y = y1; y >= y0; y--) {
        const d = by - y, x = bx + (lean + bow * d) * d, xi = Math.floor(x); if (xi < 0 || xi >= w - 1) continue;
        const q = Math.min(RAY, d * k | 0) * 4, f = x - xi, o = y * row + xi * 4, a0 = a * (1 - f), a1 = a * f;
        sum[o] += lut[q] * a0; sum[o + 1] += lut[q + 1] * a0; sum[o + 2] += lut[q + 2] * a0; sum[o + 3] += lut[q + 3] * a0;
        sum[o + 4] += lut[q] * a1; sum[o + 5] += lut[q + 1] * a1; sum[o + 6] += lut[q + 2] * a1; sum[o + 7] += lut[q + 3] * a1;
      }
    }
  }
  /** A running average, first along the rows, then down the columns: the haze of light around the rays. */
  function blur(src, dst, n, stride, lines, hop, r) {
    const k = 1 / (2 * r + 1);
    for (let l = 0; l < lines; l++) for (let ch = 0; ch < 4; ch++) {
      const o = l * hop + ch; let s = 0; for (let i = 0; i <= r; i++) s += src[o + i * stride];
      for (let i = 0; i < n; i++) { dst[o + i * stride] = s * k; const a = i + r + 1, b = i - r; if (a < n) s += src[o + a * stride]; if (b >= 0) s -= src[o + b * stride]; }
    }
  }
  function showLights() {
    const { w, h, sum, soft, tmp, img } = aur, d = img.data; blur(sum, tmp, w, 4, h, w * 4, 5); blur(tmp, soft, h, w * 4, w, 4, 4);
    const at = i => sum[i] * 0.36 + (sum[i - 4] + sum[i + 4]) * 0.18 + soft[i] * 0.62;
    for (let i = 4; i < d.length - 4; i += 4) { const a = at(i + 3); if (a < 0.004) { d[i + 3] = 0; continue; } const q = a > 1 ? 1 : 1 / a; d[i] = at(i) * q; d[i + 1] = at(i + 1) * q; d[i + 2] = at(i + 2) * q; d[i + 3] = a * 255; }
    aur.cx.putImageData(img, 0, 0); aur.shown = true;
  }
  /** One share of the work each frame; the finished sky goes up all at once. */
  function paintAurora(dt, t, drift, every) {
    aur.wait -= dt;
    if (aur.at === 0) { if (aur.wait > 0 && aur.shown) return; aur.wait = every; aur.t = t; aur.drift = drift; aur.on = aur.level; aur.sum.fill(0); aur.list = curtains(); }
    const N = Math.round(aur.w * 2.3), all = N * aur.list.length, parts = aur.shown ? Math.max(1, Math.min(3, Math.floor(every / Math.max(dt, 0.004)))) : 1, to = Math.min(all, aur.at + Math.ceil(all / parts));
    for (let c = 0; c < aur.list.length; c++) { const a = Math.max(aur.at, c * N), b = Math.min(to, (c + 1) * N); if (a < b) hang(...aur.list[c], a - c * N, b - c * N, N); }
    aur.at = to; if (to >= all) { showLights(); aur.at = 0; }
  }

  return {
    look,
    get aurora() { return aur.level; },
    /** The sky opens for a few seconds when flow brims over. */
    surge() { aur.surge = 1; },
    /** Shooting stars, one after another, for this many seconds. */
    shower(sec) { showerT = sec; starIn = 0; },
    resize(w, h, scale) { paintStill(w, h, Math.min(scale, 2)); },
    /** flow lifts the lights from their resting level to their full strength. */
    draw(c, dt, t, camX, flow, quiet, low = H) {
      aur.surge = Math.max(0, aur.surge - dt / 5);
      const goal = clamp(lerp(A.base, A.full, flow), 0, 1.1) + 0.35 * A.full * Math.min(1, aur.surge * 2);
      aur.level = lerp(aur.level, goal, 1 - Math.exp(-dt * 0.6));
      // Brighter lights also move faster. That has to be added up as it goes: speed times the whole time so far made the sky jump at every change of flow, more and more the longer the ride.
      aur.clock += dt * (0.7 + 0.5 * aur.level);
      { const f = clamp(low / H, 0.05, 1); c.drawImage(still, 0, 0, still.width, still.height * f, 0, 0, W, H * f); }   // no need to paint sky the ice will cover
      // Where there are no northern lights, flow warms the sun or the moon instead.
      glow = lerp(glow, clamp(flow * 0.9 - 0.12, 0, 0.8) + 0.4 * Math.min(1, aur.surge * 2), 1 - Math.exp(-dt * 0.9));
      if (halo && glow > 0.02) { const { x, y, r } = look.bloom, R = r * (0.8 + 0.35 * glow); c.globalAlpha = Math.min(1, glow); c.drawImage(halo, x * W - R * 1.4, y * H - R, R * 2.8, R * 2); c.globalAlpha = 1; }
      meteor(c, dt);
      if (aur.level < 0.02) return;
      paintAurora(dt, aur.clock, camX * 0.0007, quiet ? 0.09 : 0.048);
      if (aur.shown) c.drawImage(aur.cv, 0, 0, W, H * 0.8);
    },
    /** The sky without anything that moves, with the sun or moon warmed a little. */
    picture(c, warm = 0) { c.drawImage(still, 0, 0, W, H); if (halo && warm) { const { x, y, r } = look.bloom, R = r * (0.8 + 0.35 * warm); c.globalAlpha = warm; c.drawImage(halo, x * W - R * 1.4, y * H - R, R * 2.8, R * 2); c.globalAlpha = 1; } },
    /** One moment of the northern lights, as a picture of its own. Null where there are none. */
    lights(level, t) { if (!A.colours.length || level < 0.05) return null; aur.level = level; aur.at = aur.wait = 0; aur.shown = false; paintAurora(1, t * (0.7 + 0.5 * level), 0.9 + t * 0.004, 0); const cv = canvas(aur.w, aur.h); cv.getContext('2d').drawImage(aur.cv, 0, 0); return cv; },
    strips: () => land.strips,
    ridges(c, camX, lift, between, low) { land.draw(c, camX, lift, between, low); },
  };
}
