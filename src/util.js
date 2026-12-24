// Small maths helpers shared by everything.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const unlerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
export const smooth = (a, b, v) => { const t = unlerp(a, b, v); return t * t * (3 - 2 * t); };
/** Frame-rate independent easing: how far to move toward a goal in `dt` at `rate` per second. */
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

/** One-dimensional value noise, -1 to 1, smooth. */
export const noise = (x, seed = 0) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
};

/** Seeded random numbers, so a crossing is the same every time. */
export const rng = seed => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const cache = new Map();
const parse = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Mix two #rrggbb colours. Results are cached, so nothing is built per frame once warm. */
export const mix = (a, b, t) => {
  const q = Math.round(clamp(t, 0, 1) * 32);
  const k = a + b + q;
  let c = cache.get(k);
  if (!c) {
    const A = parse(a), B = parse(b);
    c = '#' + A.map((v, i) => Math.round(lerp(v, B[i], q / 32)).toString(16).padStart(2, '0')).join('');
    if (cache.size > 4000) cache.clear();
    cache.set(k, c);
  }
  return c;
};
export const alpha = (hex, a) => hex + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0');
