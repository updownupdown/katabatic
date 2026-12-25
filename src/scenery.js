// The far country: peaks, icebergs, forest, icefalls, a volcano. Each layer is painted once onto a
// strip that joins up with itself, then slid past, so rich scenery costs no more than a flat hill.
import { clamp, lerp, mix, alpha, rng, TAU } from './util.js';

const TILE = 1600;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.fill(); };

/** Height of a jagged outline at x. */
const along = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], clamp((x - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1)); } return pts[pts.length - 1][1]; };
/** A crease that runs down a slope from (x0, y0) to (x1, y1), wandering a little, never straight. */
const crease = (r, x0, y0, x1, y1, wander, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n; return [lerp(x0, x1, f ** 1.25) + (i && i < n ? (r() - 0.5) * wander : 0), lerp(y0, y1, f)]; });

/** Each painter draws elements around (x, base) for one tile. `put` repeats an element across the seam. */
const PAINT = {
  peaks(c, L, R, put) {
    const list = Array.from({ length: L.n }, (_, i) => ({ x: (i + 0.5 + (R() - 0.5) * 0.7) * TILE / L.n, h: L.amp * (0.5 + 0.55 * R()), w: TILE / L.n * (0.72 + 0.4 * R()), s: R() * 1e4 })).sort((a, b) => b.h - a.h);
    for (const p of list) put(p.x, p.w * 1.3, x => {
      const r = rng(p.s), y = L.base - p.h, edge = side => { const out = []; for (let k = 1; k <= 6; k++) { const f = k / 6; out.push([x + side * p.w * (f ** 1.15) * (1 + (r() - 0.5) * 0.12), y + p.h * f * (0.92 + r() * 0.16)]); } out.push([x + side * p.w * 1.05, L.base + 60]); return out; };
      const left = edge(-1), right = edge(1), spine = []; let sx = x; for (let k = 1; k <= 6; k++) { sx += (r() - 0.42) * p.w * 0.2; spine.push([sx, y + p.h * k / 6]); } spine.push([sx, L.base + 60]);
      poly(c, L.col, [[x, y], ...right, ...left.slice().reverse()]);
      // The sunlit side, then spurs that leave the ridge and run down to the foot: each has a bright face and a shaded one.
      poly(c, L.lit, [[x, y], ...spine, ...left.slice().reverse()]);
      const at = (pts, f) => { const q = clamp(f, 0, 1) * 6 - 1; if (q < 0) return [lerp(x, pts[0][0], q + 1), lerp(y, pts[0][1], q + 1)]; const a = pts[Math.floor(q)], b = pts[Math.min(5, Math.floor(q) + 1)], u = q - Math.floor(q); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
      for (const [side, base, tone, n] of [[left, L.lit, mix(L.lit, L.col, 0.5), 3], [right, L.col, mix(L.col, L.lit, 0.3), 3]]) for (let k = 0; k < n; k++) {
        // Starts on the ridge a little below the top, ends at the foot between the ridge and the outer edge.
        const f0 = 0.1 + k * 0.2 + r() * 0.07, a = at(spine, f0), q = 0.24 + (n - 1 - k) * 0.27 + r() * 0.08, e = at(side, 1), s = at(spine, 1), foot = [lerp(s[0], e[0], q), L.base + 8], dir = Math.sign(e[0] - s[0]);
        const spur = crease(r, a[0], a[1], foot[0], foot[1], p.w * 0.07), wide = p.w * (0.09 + 0.07 * r());
        poly(c, tone, [...spur, ...spur.slice(1).reverse().map((v, m) => { const u = 1 - m / 6; return [v[0] - dir * wide * u * (0.7 + 0.5 * r()), v[1]]; })]);
        poly(c, mix(base, side === left ? '#ffffff' : L.col, L.hi ?? 0.35), [...spur, ...spur.slice(1).reverse().map((v, m) => { const u = 1 - m / 6; return [v[0] + dir * wide * 0.45 * u, v[1]]; })]);
      }
      if (L.plume && p.h > L.amp * 0.72) { for (let k = 0; k < 14; k++) { const f = k / 13; c.fillStyle = alpha(L.plume, 0.34 * (1 - f)); c.beginPath(); c.ellipse(x + 6 + f * p.w * 0.95, y + 3 - f * 13 + 4 * Math.sin(k), 6 + f * 24, 2.6 + f * 7, -0.12, 0, TAU); c.fill(); } }
    });
  },
  bergs(c, L, R, put) {
    for (let i = 0; i < L.n; i++) { const w = TILE / L.n * (0.25 + 0.4 * R()), h = L.amp * (0.5 + 0.6 * R()), s = R() * 1e4, x0 = (i + 0.2 + 0.6 * R()) * TILE / L.n;
      put(x0, w, x => { const r = rng(s), y = L.base - h, n = 5, top = []; for (let k = 0; k <= n; k++) top.push([x - w / 2 + w * k / n, y + (L.low ? r() * h * 0.6 : r() * h * 0.16)]); const f = 0.3 + r() * 0.3, cut = x - w / 2 + w * f;
        poly(c, L.col, [[x - w / 2 - 3, L.base], ...top, [x + w / 2 + 4, L.base]]);
        poly(c, L.lit, [[cut, L.base], [cut - w * 0.03, y + h * 0.2], ...top.filter(q => q[0] > cut), [x + w / 2 + 4, L.base]]);
        // The broken face stands in slabs, each turned a little to or from the light, with a wet foot.
        const X0 = cut - w * 0.03, X1 = x + w / 2 + 4, slabs = 4 + Math.floor(r() * 3), roofY = X => along(top, X) + h * 0.13; let a = X0; for (let k = 0; k < slabs; k++) { const b = k === slabs - 1 ? X1 : a + (X1 - X0) / slabs * (0.7 + 0.6 * r()), lean = (r() - 0.5) * w * 0.03, dim = [0.24, 0.05, 0.15, 0][k % 4]; if (b > X1 || b <= a) break; poly(c, mix(L.lit, L.col, dim), [[a, roofY(a)], [b, roofY(b)], [b + lean, L.base], [a + (k ? 0 : w * 0.03), L.base]]); a = b; }
        poly(c, alpha(L.col, 0.4), [[cut, L.base], [cut, L.base - h * 0.1], [X1, L.base - h * 0.13], [X1, L.base]]);
        const g = c.createLinearGradient(0, L.base, 0, L.base + h * 0.8); g.addColorStop(0, alpha(L.col, 0.5)); g.addColorStop(1, alpha(L.col, 0)); c.fillStyle = g; c.fillRect(x - w / 2, L.base, w, h * 0.8); }); }
  },
  domes(c, L, R, put) {
    const list = Array.from({ length: L.n }, (_, i) => ({ x: (i + R() * 0.8) * TILE / L.n, h: L.amp * (0.45 + 0.6 * R()), w: TILE / L.n * (0.9 + 0.6 * R()) })).sort((a, b) => b.h - a.h);
    c.fillStyle = L.col; c.fillRect(0, L.base - 2, TILE, 90);
    for (const p of list) put(p.x, p.w * 1.1, x => { const path = () => { c.beginPath(); for (let i = 0; i <= 32; i++) { const u = i / 16 - 1; c.lineTo(x + u * p.w, L.base - p.h * (Math.exp(-u * u * 3.4) - 0.0334) / 0.9666); } c.fill(); };
      const g = c.createLinearGradient(x - p.w, 0, x + p.w, 0); g.addColorStop(0, L.col); g.addColorStop(0.62, mix(L.col, L.lit, 0.35)); g.addColorStop(0.8, L.lit); g.addColorStop(1, L.col); c.fillStyle = g; path(); });
  },
  fjord(c, L, R, put) {
    for (let i = 0; i < L.n; i++) { const w = TILE / L.n * (0.5 + 0.35 * R()), h = L.amp * (0.55 + 0.5 * R()), s = R() * 1e4, x0 = (i + 0.5) * TILE / L.n + (R() - 0.5) * 90;
      put(x0, w * 1.3, x => { const r = rng(s), y = L.base - h, pts = [[x - w * 1.05, L.base + 60]]; for (const [u, v] of [[-0.86, 0.3], [-0.7, 0.42], [-0.55, 0.86], [-0.3, 0.95], [-0.08, 1.04], [0.2, 0.98], [0.44, 0.9], [0.6, 0.5], [0.78, 0.36]]) pts.push([x + u * w + (r() - 0.5) * 10, L.base - h * v + (r() - 0.5) * 9]); pts.push([x + w * 1.05, L.base + 60]); poly(c, L.col, pts);
        c.save(); c.beginPath(); for (const q of pts) c.lineTo(q[0], q[1]); c.clip();
        // Buttresses fan out from the shoulders to the water. Each turns one face to the light and one away, and the gully between them holds the snow.
        const n = 7, X = k => x + w * lerp(-0.8, 0.72, (k + 0.5 * (r() - 0.5)) / n), rib = [], gully = [], foot = X0 => x + (X0 - x) * 1.34, dark = mix(L.col, '#000000', 0.3), pale = mix(L.col, L.lit, 0.42);
        for (let k = 0; k <= n; k++) { const a = X(k), b = X(k + 0.5); rib.push(crease(r, a, along(pts, a) - 4, foot(a), L.base + 40, w * 0.05)); gully.push(crease(r, b, along(pts, b) - 4, foot(b) + (r() - 0.5) * w * 0.06, L.base + 40, w * 0.04)); }
        for (let k = 0; k <= n; k++) { poly(c, mix(dark, L.col, 0.25 + 0.4 * r()), [...rib[k], ...gully[k].slice().reverse()]); if (k) poly(c, mix(L.col, pale, 0.45 + 0.55 * r()), [...gully[k - 1], ...rib[k].slice().reverse()]); }
        // Snow on the flat tops, reaching down the gullies and thinning to a point.
        const cap = [], under = q => along(pts, q) + h * (0.05 + 0.04 * r()); for (let k = 0; k <= n; k++) { const g = gully[k], a = rib[k][0][0], b = g[0][0], down = h * (0.2 + 0.34 * r()), at = v => { const f = clamp((v + 4) / Math.max(1, L.base + 40 - g[0][1]), 0, 1) * 6, m = Math.min(5, Math.floor(f)); return [lerp(g[m][0], g[m + 1][0], f - m), lerp(g[m][1], g[m + 1][1], f - m)]; }, tip = at(down), mid = at(down * 0.45), q = w * 0.026; cap.push([a, under(a)], [b - q * 1.5, under(b - q)], [mid[0] - q * 0.7, mid[1]], tip, [mid[0] + q * 0.5, mid[1]], [b + q, under(b + q)]); }
        poly(c, L.lit, [[x - w * 1.05, L.base - h * 0.2], ...pts.slice(1, -1).map(q => [q[0], q[1] - 6]), [x + w * 1.05, L.base - h * 0.2], ...cap.reverse()]);
        // The brightest edge, where the top catches the sky.
        c.strokeStyle = mix(L.lit, '#ffffff', 0.18); c.lineWidth = 2.2; c.lineJoin = 'round'; c.beginPath(); pts.slice(2, -2).forEach(q => c.lineTo(q[0], q[1] + 1)); c.stroke(); c.restore(); }); }
  },
  forest(c, L, R, put) {
    c.fillStyle = L.col; c.beginPath(); c.moveTo(0, L.base + 90); for (let x = 0; x <= TILE; x += 20) c.lineTo(x, L.base + 5 * Math.sin(x / TILE * TAU * 3 + L.par * 9) + 4 * Math.sin(x / TILE * TAU * 7)); c.lineTo(TILE, L.base + 90); c.fill();
    const list = Array.from({ length: L.n }, (_, i) => ({ x: (i + R() * 0.9) * TILE / L.n, h: L.amp * (0.42 + 0.68 * R() * R() + 0.15 * R()), s: R() }));
    for (const p of list) put(p.x, p.h, x => { const n = 6, y0 = L.base + 7, w = p.h * (0.2 + 0.05 * p.s), dark = mix(L.col, L.mist, p.s * 0.25);
      for (let k = 0; k < n; k++) { const f = k / n, y = y0 - p.h * 0.08 - p.h * 0.92 * f, r = w * (1 - f * 0.86), t = p.h * 0.26; poly(c, dark, [[x - r, y], [x, y - t], [x + r, y], [x + r * 0.4, y - t * 0.14], [x, y + 1], [x - r * 0.4, y - t * 0.14]]); poly(c, L.lit, [[x - r * 0.96, y - 0.6], [x - r * 0.1, y - t * 0.92], [x - r * 0.16, y - t * 0.42], [x - r * 0.5, y - t * 0.2]]); if (p.s > 0.4) poly(c, alpha(L.lit, 0.7), [[x + r * 0.96, y - 0.6], [x + r * 0.2, y - t * 0.7], [x + r * 0.5, y - t * 0.16]]); } });
  },
  seracs(c, L, R, put) {
    c.fillStyle = L.col; c.fillRect(0, L.base - 4, TILE, 90);
    const list = Array.from({ length: L.n }, (_, i) => ({ x: (i + R()) * TILE / L.n, h: L.amp * (0.3 + 0.75 * R()), w: 26 + 46 * R(), s: R() * 1e4 })).sort((a, b) => b.h - a.h);
    for (const p of list) put(p.x, p.w * 2.2, x => {
      // blades and broken towers, leaning the way the ice is falling
      const r = rng(p.s), h = p.h, w = p.w * 0.62, o = (0.12 + 0.4 * r()) * h * (r() < 0.8 ? 1 : -0.6), Y = f => L.base + 12 - (h + 12) * f, X = (s, f) => x + o * f + s * w * (1 - f * (0.45 + 0.4 * r())) * (0.85 + 0.3 * r());
      const left = [0, 0.22, 0.45, 0.68, 0.86].map(f => [X(-1, f), Y(f + 0.05 * r())]), right = [0.9, 0.7, 0.48, 0.25, 0].map(f => [X(1, f * 0.94), Y(f * (0.86 + 0.1 * r()))]), tip = [x + o + (r() - 0.5) * w * 0.5, Y(1)], ridge = [0.78, 0.5, 0.24, 0].map(f => [x + o * f + w * (0.1 + 0.35 * r()) * (1 - f), Y(f)]);
      poly(c, L.col, [...left, tip, ...right]); poly(c, L.lit, [tip, ...right, ...ridge.slice().reverse()]);
      poly(c, mix(L.lit, L.col, 0.5), [ridge[0], ridge[1], [ridge[1][0] + w * 0.5, ridge[1][1] - h * 0.04]]); poly(c, mix(L.lit, L.col, 0.7), [ridge[2], [ridge[2][0] + w * 0.6, ridge[2][1] - h * 0.12], [ridge[3][0] + w * 0.3, ridge[3][1]]]); poly(c, mix(L.col, L.lit, 0.22), [left[1], left[3], [lerp(left[2][0], ridge[1][0], 0.6), left[2][1]]]);
    });
  },
  volcano(c, L, R, put) {
    const x0 = TILE * 0.42, h = L.amp, w = 430; c.fillStyle = L.col; c.beginPath(); c.moveTo(0, L.base + 90); for (let x = 0; x <= TILE; x += 16) c.lineTo(x, L.base - 10 - 12 * Math.sin(x / TILE * TAU * 2 + 1) - 6 * Math.sin(x / TILE * TAU * 5)); c.lineTo(TILE, L.base + 90); c.fill();
    put(x0, w * 1.2, x => {
      const y = L.base - h, rim = 34, side = s => Array.from({ length: 11 }, (_, i) => { const f = i / 10; return [x + s * (rim + (w - rim) * f ** 1.75), y + h * f ** 0.8 + 3 * Math.sin(i * 5 + s)]; });
      // smoke, lit from below
      for (let k = 0; k < 26; k++) { const f = k / 25, r = 9 + f * 46; c.fillStyle = alpha(mix(L.glow, L.mist, clamp(f * 2.4, 0, 1)), 0.3 * (1 - f * 0.8)); c.beginPath(); c.ellipse(x + f * f * 300 + 7 * Math.sin(k * 2.2), y - 8 - f * 78 + 5 * Math.cos(k * 1.7), r * 1.35, r * 0.72, -0.2, 0, TAU); c.fill(); }
      const g0 = c.createRadialGradient(x, y, 0, x, y, 110); g0.addColorStop(0, alpha(L.glow, 0.7)); g0.addColorStop(1, alpha(L.glow, 0)); c.fillStyle = g0; c.fillRect(x - 110, y - 110, 220, 220);
      poly(c, L.col, [[x - w, L.base + 60], ...side(-1).reverse(), [x - rim * 0.4, y + 7], [x + rim * 0.3, y + 4], ...side(1), [x + w, L.base + 60]]);
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, alpha(L.lit, 0.75)); g.addColorStop(1, alpha(L.lit, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x + rim * 0.3, y + 4); for (const p of side(1)) c.lineTo(p[0], p[1]); c.lineTo(x + w * 0.4, L.base + 20); c.lineTo(x + 40, y + h * 0.6); c.fill();
      c.strokeStyle = L.glow; c.lineCap = 'round'; for (const [o, l, wd] of [[-14, 0.62, 2.6], [8, 0.42, 2], [22, 0.75, 1.8]]) { c.lineWidth = wd; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(x + o * 0.6, y + 6); for (let k = 1; k < 9; k++) c.lineTo(x + o * (0.6 + k * 0.5 * Math.sign(o) * Math.sign(o)) + 4 * Math.sin(k * 2 + o), y + 6 + h * l * k / 8); c.stroke(); } c.globalAlpha = 1;
    });
  },
};

// The last few places painted, so going back to one is instant.
const painted = [];
export function makeScenery(look) {
  let H = 400, W = 888, strips = [];
  return {
    /** The painted strips themselves, for the menus to slide. */
    get strips() { return strips.map(s => ({ cv: s.cv, top: s.top, h: s.h, tw: s.tw, par: s.L.par, kind: s.L.kind, mist: s.L.mist })); },
    resize(w, h, scale) {
      W = w; H = h; const k = Math.min(scale, 1.8), u = h / 400, old = painted.find(p => p.look === look && p.k === k && p.h === h); if (old) { strips = old.strips; return; }
      strips = look.land.map((L, i) => {
        const top = Math.max(0, L.base - L.amp * (L.kind === 'volcano' ? 1.75 : 1.3) - 24), deep = 400 - top + 46, cv = canvas(TILE * u * k, deep * u * k), c = cv.getContext('2d'); c.scale(u * k, u * k); c.translate(0, -top);
        PAINT[L.kind](c, L, rng(i * 71 + (look.seed || 3) + L.amp), (x, r, fn) => { for (const o of [-TILE, 0, TILE]) if (x + o + r > 0 && x + o - r < TILE) fn(x + o); });
        // distance: the foot of every layer sinks into the haze
        if (L.kind !== 'bergs') { c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, L.base - L.amp * 0.75, 0, L.base + 26); g.addColorStop(0, alpha(L.mist, 0)); g.addColorStop(1, alpha(L.mist, L.kind === 'peaks' || L.kind === 'seracs' ? 1 : 0.92)); c.fillStyle = g; c.fillRect(0, 0, TILE, 460); c.globalCompositeOperation = 'source-over';
          // mountains stand on a snowfield, not on their own cut edges
          if (L.kind === 'peaks') { c.fillStyle = L.mist; c.beginPath(); c.moveTo(0, 460); for (let x = 0; x <= TILE; x += 20) c.lineTo(x, L.base + 13 + 5 * Math.sin(x / TILE * TAU * 3 + i) + 3 * Math.sin(x / TILE * TAU * 7)); c.lineTo(TILE, 460); c.fill(); } }
        return { cv, L, top: top * u, h: deep * u, tw: TILE * u };
      });
      painted.unshift({ look, k, h, strips }); painted.length = Math.min(painted.length, 2);
    },
    draw(c, camX, lift, between, low = 1e4) {
      const wet = strips.length && strips[0].L.kind === 'bergs';
      strips.forEach((s, i) => {
        if (wet && i === strips.length - 1) between?.();
        const o = ((camX * s.L.par) % s.tw + s.tw) % s.tw, y = s.top + (wet ? 0 : lift * (0.2 + 0.25 * s.L.par));   // what floats stays on its water, whatever the hills do
        for (let x = -o; x < W; x += s.tw) { const a = Math.max(0, -x), b = Math.min(s.tw, W - x), q = s.cv.width / s.tw, sh = Math.min(s.cv.height, Math.round(s.cv.height * (low - y) / s.h)); if (b > a && sh > 1) c.drawImage(s.cv, a * q, 0, (b - a) * q, sh, x + a, y, b - a + 0.5, s.h * sh / s.cv.height); }
        // from the top of a high hill you can see past the bottom of the picture: carry its last colour on down
        if (s.L.kind !== 'bergs' && y + s.h < Math.min(low, H)) { c.fillStyle = s.L.mist; c.fillRect(0, y + s.h - 1, W, Math.min(low, H) - y - s.h + 2); }
      });
      if (!wet) between?.();
    },
  };
}
