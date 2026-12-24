// Everything far away: sky, stars, moon, northern lights and ridges.
import { clamp, lerp, hash, noise, alpha, mix, TAU } from './util.js';

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
};

export function makeSky(look) {
  let W = 0, H = 0, still = null;
  const A = look.aurora;
  const aur = { cv: null, cx: null, w: 0, h: 0, next: 0, level: A.base, surge: 0 };
  // One bright-edged column per colour set. Curtains are hundreds of these, side by side.
  const columns = A.colours.map(cols => {
    const c = canvas(4, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, alpha(cols[2], 0)); g.addColorStop(0.3, alpha(cols[2], 0.2)); g.addColorStop(0.62, alpha(cols[1], 0.46));
    g.addColorStop(0.9, alpha(cols[0], 0.95)); g.addColorStop(0.955, alpha(cols[0], 0.7)); g.addColorStop(1, alpha(cols[0], 0));
    x.fillStyle = g; x.fillRect(0, 0, 4, 128); return c;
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
      const q = c.createRadialGradient(X, Y, r, X, Y, r * 5);
      q.addColorStop(0, alpha(col, 0.28)); q.addColorStop(1, alpha(col, 0));
      c.fillStyle = q; c.fillRect(X - r * 5, Y - r * 5, r * 10, r * 10);
      if (look.moon.halo) {
        // The 22 degree ring that ice crystals make, with its two bright side spots.
        const R = look.moon.halo;
        for (const [d, a] of [[0, 0.5], [2, 0.26], [4.5, 0.13], [8, 0.06]]) { c.strokeStyle = alpha(col, a); c.lineWidth = 1.6 + d * 0.5; c.beginPath(); c.arc(X, Y, R + d, 0, TAU); c.stroke(); }
        for (const s of [-1, 1]) {
          const px = X + s * (R + 2), d = c.createRadialGradient(px, Y, 0, px, Y, 17);
          d.addColorStop(0, alpha('#ffffff', 0.85)); d.addColorStop(0.3, alpha(col, 0.42)); d.addColorStop(1, alpha(col, 0));
          c.save(); c.translate(px, Y); c.scale(1.7, 0.75); c.translate(-px, -Y); c.fillStyle = d; c.fillRect(px - 18, Y - 18, 36, 36); c.restore();
        }
        c.strokeStyle = alpha(col, 0.15); c.lineWidth = 1.2; c.beginPath(); c.moveTo(X - R * 1.7, Y); c.lineTo(X + R * 1.7, Y); c.stroke();
      }
      c.fillStyle = col; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill();
      c.fillStyle = mix(col, look.sky[1], 0.16);
      for (const [a, b, q2] of [[-0.3, -0.2, 0.26], [0.32, 0.22, 0.2], [0.02, 0.5, 0.14], [0.3, -0.42, 0.12]]) { c.beginPath(); c.arc(X + a * r, Y + b * r, q2 * r, 0, TAU); c.fill(); }
    }
    still = m;
    aur.w = Math.round(w / 2); aur.h = Math.round(h * 0.4);
    aur.cv = canvas(aur.w, aur.h); aur.cx = aur.cv.getContext('2d'); aur.next = 0;
  }

  /** Redraw the curtains, small, about twenty times a second. */
  function paintAurora(t, drift) {
    const c = aur.cx, w = aur.w, h = aur.h, L = aur.level;
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
    if (L < 0.02) return;
    c.globalCompositeOperation = 'lighter';
    const n = Math.round(w * 0.62);
    A.colours.forEach((cols, j) => {
      // Later curtains only wake up as the lights strengthen.
      const on = clamp(L * (A.colours.length + 0.4) - j * 0.85, 0, 1);
      if (on <= 0) return;
      const sprite = columns[j], tt = t * (0.05 + 0.05 * L) * (1 + j * 0.23), ph = j * 9.7, off = drift * (0.35 + j * 0.12);
      let px = null;
      for (let i = 0; i <= n; i++) {
        const u = i / n * 1.3 - 0.15, q = u * 2.6 + off;
        // The curtain folds back on itself; where it doubles up it brightens.
        const x = (u + 0.075 * noise(q * 1.7 + tt * 2, ph) + 0.03 * noise(q * 5 - tt * 3, ph + 2)) * w;
        const gap = px == null ? 2 : Math.abs(x - px), left = px == null ? x : Math.min(x, px); px = x;
        if (left < -8 || left > w + 2) continue;
        const base = h * (0.8 - 0.17 * j + 0.13 * noise(q + tt, ph + 4) + 0.035 * noise(q * 4.2 + tt * 2, ph + 5));
        const ray = 0.5 + 0.35 * noise(q * 11 + tt * 6, ph + 6) + 0.15 * noise(q * 31 - tt * 9, ph + 8), slow = 0.5 + 0.5 * noise(q * 1.3 - tt * 1.6, ph + 7);
        const tall = h * (0.26 + 0.5 * slow * (0.55 + 0.45 * L) + 0.14 * ray) * (A.height ?? 1);
        const a = on * (0.2 + 0.8 * slow * slow) * (0.34 + 0.66 * ray) * (0.36 + 0.52 * L) * clamp(2.2 / (gap + 0.5), 0.5, 1.05) * clamp((gap + 0.5) / 1.7, 0.3, 1);
        if (a < 0.015) continue;
        c.globalAlpha = Math.min(1, a);
        c.drawImage(sprite, 0, 0, 4, 128, left, base - tall, gap + 0.6, tall * 1.06);
      }
    });
    c.globalAlpha = 1;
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
      const goal = clamp(lerp(A.base, A.full, flow), 0, 1.15) + 0.35 * A.full * Math.min(1, aur.surge * 2);
      aur.level = lerp(aur.level, goal, 1 - Math.exp(-dt * 0.9));
      c.drawImage(still, 0, 0, W, H);
      aur.next -= dt;
      if (aur.next <= 0) { aur.next = quiet ? 0.09 : 0.048; paintAurora(t, camX * 0.0006); }
      if (aur.level >= 0.02) c.drawImage(aur.cv, 0, 0, W, H * 0.8);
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
