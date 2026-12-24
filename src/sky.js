// Everything far away: sky, stars, moon, northern lights and ridges.
import { clamp, lerp, hash, alpha, mix, TAU } from './util.js';

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
};

export function makeSky(look) {
  let W = 0, H = 0, still = null;
  const A = look.aurora;
  const aur = { cv: null, cx: null, w: 0, h: 0, at: 0, level: A.base, surge: 0, sum: null, img: null, t: 0, drift: 0, on: 0, wait: 0, shown: false };
  // One soft column of light per colour set: a pale lower edge, a body, and a long fade upward.
  const columns = A.colours.map(cols => {
    const c = canvas(2, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    for (const [p, col, a] of [[0, 2, 0], [0.22, 2, 0.1], [0.45, 2, 0.24], [0.66, 1, 0.42], [0.84, 1, 0.68], [0.93, 0, 0.92], [0.965, 0, 0.6], [1, 0, 0]]) g.addColorStop(p, alpha(cols[col], a));
    x.fillStyle = g; x.fillRect(0, 0, 2, 128);
    // Kept as plain numbers, light already multiplied by strength, so a curtain can be summed without the canvas.
    const d = x.getImageData(0, 0, 1, 128).data, out = new Float32Array(130 * 4);
    for (let i = 0; i < 128; i++) { const a = d[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) out[i * 4 + k] = d[i * 4 + k] * a; out[i * 4 + 3] = a; }
    return out;
  });

  function paintStill(w, h, scale) {
    W = w; H = h;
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
      if (look.sun.disc) { c.fillStyle = look.sun.discColour || '#fff2dc'; c.beginPath(); c.arc(X, Y, look.sun.disc, 0, TAU); c.fill(); }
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
    still = m;
    aur.w = Math.round(w / 3); aur.h = Math.round(h * 0.8 / 3);
    aur.cv = canvas(aur.w, aur.h); aur.cx = aur.cv.getContext('2d'); aur.img = aur.cx.createImageData(aur.w, aur.h); aur.sum = new Float32Array(aur.w * 4 * aur.h); aur.at = 0; aur.wait = 0; aur.shown = false;
  }

  // A slow swell made of a few long waves. Nothing in it repeats on screen.
  const wave = (q, t, s) => 0.5 + 0.5 * (0.55 * Math.sin(q * 1.0 + t * 0.7 + s) + 0.3 * Math.sin(q * 2.3 - t * 0.5 + s * 2.1) + 0.15 * Math.sin(q * 4.9 + t * 0.9 + s * 3.7));

  /**
   * The lights, small and soft, redrawn about fifteen to twenty times a second. Each curtain is a sheet and the
   * fold behind it. The sums are done here rather than with thousands of canvas calls, and a few columns
   * at a time, so no single frame pays for the whole sky.
   */
  function sumColumns(x0, x1) {
    const { w, h, sum, t, drift, on: L } = aur, row = w * 4, m = A.colours.length, tt = t * (0.16 + 0.1 * L);
    for (let j = m - 1; j >= 0; j--) {
      const on = clamp(L * (m + 0.5) - j * 0.8, 0, 1); if (on <= 0) continue;     // more curtains wake as the lights strengthen
      const lut = columns[j], s = j * 4.3 + (look.seed || 0), far = 1 - j * 0.12, off = drift * (0.5 - j * 0.12);
      for (let x = x0; x < x1; x++) {
        const q = (x / w * 4.2 + off) / far, sway = wave(q * 0.9, tt * 1.3, s);
        for (let fold = 1; fold >= 0; fold--) {
          const base = h * (0.84 - 0.2 * j + 0.2 * (sway - 0.5) + (fold ? -0.1 * Math.sin(q * 1.7 + tt * 1.1 + s) : 0));
          const peak = wave(q * 1.45 + 3 * fold, tt, s + 9), glow = wave(q * 1.15 - fold, -tt * 0.8, s + 5);
          // Rays: broad and soft, wandering through the sheet, with only a breath of fine grain.
          const ray = 0.72 + 0.2 * Math.sin(q * 17 + 4 * sway + tt * 2.4) + 0.08 * Math.sin(q * 61 - tt * 3 + 7 * peak);
          const tall = h * (0.24 + 0.86 * peak * peak * (0.55 + 0.45 * L) + 0.05 * ray) * (A.height ?? 1) * far;
          const a = Math.min(1, on * (fold ? 0.5 : 1) * (0.1 + 0.9 * glow * glow) * ray * (0.36 + 0.68 * L)); if (a < 0.012) continue;
          const top = base - tall, y0 = Math.max(0, Math.ceil(top - 0.5)), y1 = Math.min(h, Math.floor(base + 0.5)), k = 128 / tall;
          for (let y = y0, o = y0 * row + x * 4, f = (y0 + 0.5 - top) * k; y < y1; y++, o += row, f += k) {
            const i = (f | 0) * 4; sum[o] += lut[i] * a; sum[o + 1] += lut[i + 1] * a; sum[o + 2] += lut[i + 2] * a; sum[o + 3] += lut[i + 3] * a;
          }
        }
      }
    }
  }
  function showLights() {
    const { sum, img } = aur, d = img.data;
    for (let i = 0; i < d.length; i += 4) { const a = sum[i + 3]; if (a < 0.004) { d[i + 3] = 0; continue; } const q = a > 1 ? 1 : 1 / a; d[i] = sum[i] * q; d[i + 1] = sum[i + 1] * q; d[i + 2] = sum[i + 2] * q; d[i + 3] = a * 255; }
    aur.cx.putImageData(img, 0, 0); aur.shown = true;
  }
  /** One share of the work each frame; the finished sky goes up all at once. */
  function paintAurora(dt, t, drift, every) {
    aur.wait -= dt;
    if (aur.at === 0) { if (aur.wait > 0 && aur.shown) return; aur.wait = every; aur.t = t; aur.drift = drift; aur.on = aur.level; aur.sum.fill(0); }
    const parts = aur.shown ? Math.max(1, Math.min(4, Math.floor(every / Math.max(dt, 0.004)))) : 1, to = Math.min(aur.w, aur.at + Math.ceil(aur.w / parts)); sumColumns(aur.at, to); aur.at = to;
    if (to >= aur.w) { showLights(); aur.at = 0; }
  }

  return {
    look,
    get aurora() { return aur.level; },
    /** The sky opens for a few seconds when flow brims over. */
    surge() { aur.surge = 1; },
    resize(w, h, scale) { paintStill(w, h, Math.min(scale, 2)); },
    /** flow lifts the lights from their resting level to their full strength. */
    draw(c, dt, t, camX, flow, quiet) {
      aur.surge = Math.max(0, aur.surge - dt / 5);
      const goal = clamp(lerp(A.base, A.full, flow), 0, 1.1) + 0.35 * A.full * Math.min(1, aur.surge * 2);
      aur.level = lerp(aur.level, goal, 1 - Math.exp(-dt * 0.9));
      c.drawImage(still, 0, 0, W, H);
      if (aur.level < 0.02) return;
      paintAurora(dt, t, camX * 0.0007, quiet ? 0.09 : 0.048);
      if (aur.shown) c.drawImage(aur.cv, 0, 0, W, H * 0.8);
    },
    ridges(c, camX, lift, between) {
      look.ridges.forEach((col, i) => { if (i === 2) between?.(); ridge(c, col, [296, 322, 350][i] / 400 * H + lift * [0.3, 0.6, 1][i], [92, 58, 42][i], [3, 8, 15][i] + (look.seed || 0), camX * [0.9, 2, 4.2][i], [74, 56, 44][i]); });
    },
  };

  function ridge(c, col, base, amp, seed, o, step) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-5, H);
    const i0 = Math.floor(o / step) - 1, n = Math.ceil(W / step) + 3;
    let px = 0, py = 0;
    for (let i = i0; i < i0 + n; i++) {
      const X = i * step - o, Y = base - amp * (0.25 + 0.75 * hash(i * 1.7 + seed)) * (i % 2 ? 1 : 0.35);
      if (i > i0) c.quadraticCurveTo(lerp(px, X, 0.62), lerp(py, Y, py > Y ? 0.3 : 0.75), X, Y); else c.lineTo(X, Y);
      px = X; py = Y;
    }
    c.lineTo(W + 5, H); c.fill();
  }
}
