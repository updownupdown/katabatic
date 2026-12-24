// Turns a level's list of phrases into ground, wind and things to meet.
//
// The ground is a chain of points with a height and a slope, joined by smooth
// curves. The wind is written alongside it as angles at places, so both thumbs
// are always given the same phrase of music: the wind drops on the run-in,
// swells as the lip comes, holds through the flight and settles on landing.
import { clamp, lerp, rng, smooth } from './util.js';

export const STEP = 0.5;         // metres between samples
export const LINE = 15.5;        // kite line length, metres
export const WIND_LO = 0.08;     // lowest and highest wind angle, radians
export const WIND_HI = 1.28;

// How each size of chasm is cut: length of the floor, number of ledges, depth.
const CHASMS = {
  S: { floor: 7, ledges: 1, depth: 8.5, drop: 1.5, lip: 0.24, run: 34 },
  M: { floor: 9, ledges: 2, depth: 12.5, drop: 2.4, lip: 0.27, run: 44 },
  L: { floor: 13, ledges: 3, depth: 17, drop: 3.6, lip: 0.32, run: 56 },
  XL: { floor: 18, ledges: 4, depth: 22, drop: 5, lip: 0.38, run: 78 },
};

export function buildCourse(def) {
  const R = rng(def.seed || 1);
  const rnd = (a, b) => a + (b - a) * R();
  const pts = [];                 // {x, y, m}
  const wind = [];                // {x, a, s}
  const gaps = [], ice = [], powder = [], glaze = [], lips = [], arcs = [], kiteLights = [], rests = [];
  let X = -80, Y = 6;
  const swing = def.swing ?? 0.3; // how far the wind wanders on easy ground
  const grade = def.grade ?? 0.06;
  let meander = 0.45;

  const at = (dx, dy, m) => { X += dx; Y += dy; pts.push({ x: X, y: Y, m }); };
  const blow = (x, a, s = 1) => wind.push({ x, a: clamp(a, WIND_LO, WIND_HI), s });
  const lights = (x0, x1, n) => { for (let i = 0; i < n; i++) kiteLights.push(lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5)); };

  const phrases = {
    /** Rolling ground with a wandering wind. */
    glide(len = 120, o = {}) {
      const end = X + len, x0 = X;
      let up = R() < 0.5;
      while (X < end - 14) {
        const d = Math.min(rnd(24, 36), Math.max(14, end - X)), a = rnd(0.7, 1.9) * (o.rough ?? 1);
        at(d, -grade * d + (up ? a : -a), -grade * 0.5);
        up = !up;
      }
      for (let x = x0 + 20; x < end - 12; x += rnd(0.86, 1.18) * (def.beat ?? 50)) {
        // Step to the other side of the middle each time, so the wind keeps moving.
        meander = clamp(meander < 0.58 ? 0.58 + rnd(0.5, 1) * swing : 0.58 - rnd(0.5, 1) * swing, 0.12, 1.15);
        blow(x, meander, rnd(0.95, 1.15) + (o.gust ?? 0));
      }
      if (o.lights !== 0) for (let x = x0 + 30; x < end - 34; x += 74) lights(x, x + 30, o.lights ?? 6);
    },
    /** Even rollers: press down the back, let go up the face. */
    rollers(n = 3, o = {}) {
      const size = o.size ?? 3.7, gapX = o.space ?? 31;
      at(16, -1, -0.02);
      const s0 = X;
      for (let i = 0; i < n; i++) {
        at(gapX * 0.5, -size - gapX * 0.5 * grade, 0);
        blow(X - 2, 0.26, 1.15);
        at(gapX * 0.5, size - gapX * 0.5 * grade, 0);
        blow(X + 4, 0.8, 1.15);
        lips.push({ x: X - 7, kind: 'roll' });
      }
      arcs.push([s0 + gapX * 0.6, X + 26]);
      at(26, -size, -0.12);
      blow(X, 0.4, 1);
      at(14, -1.4, -0.03);
    },
    /** A snow ramp with standing ice behind it. */
    ice(o = {}) {
      const tall = o.tall ?? 3.2;
      at(12, -0.9, -0.05);
      blow(X - 6, 0.34, 1);
      at(9, -0.1, 0.05);
      at(13, 1.6, 0.17);
      const lip = X;
      lips.push({ x: lip, kind: 'ice' });
      blow(lip + 2, 0.82, 1.1);
      at(3.2, -1.5, -0.08);
      const n = o.count ?? 1;
      for (let i = 0; i < n; i++) ice.push({ x: lip + 6 + i * 3.4, h: tall * (i % 2 ? 0.8 : 1), broken: 0, seed: ice.length + 1 });
      at(6 + n * 3.4, -0.9, -0.1);
      at(44, -10.4, -0.24);
      blow(X - 14, 0.42, 1);
      at(20, -2.3, -0.04);
      arcs.push([lip - 2, lip + 30]);
    },
    /** A chasm. Its far side is cut into ledges, so falling short costs time and never the run. */
    gap(size = 'M') {
      const g = CHASMS[size];
      at(10, -0.4, -0.05);
      blow(X, 0.3, 1.15);
      at(g.run * 0.62, -g.run * 0.62 * 0.17, -0.17);
      at(g.run * 0.38, -1.4, 0);
      blow(X - 4, 0.36, 1.25);
      at(15, 2.1, g.lip);
      const lip = X, top = Y;
      lips.push({ x: lip, kind: 'gap' });
      blow(lip - 2, 0.86, 1.4);
      at(1.6, -g.depth, 0);
      at(g.floor, 0.5, 0.12);
      const rise = (g.depth - g.drop - 0.5) / (g.ledges + 1), shelves = [];
      for (let i = 0; i < g.ledges; i++) {
        at(5, rise - 0.3, 0.1);
        shelves.push(X);
        at(6, 0.3, 0.06);
      }
      Y = top - g.drop - rise;
      at(4.6, rise, -0.05);
      const far = X;
      gaps.push({ lip, far, top, y: Y, size, shelves, floor: lip + 1.6 + g.floor, depth: g.depth });
      blow(lerp(lip, far, 0.55), 1.06, 1.45);
      const run = 30 + g.ledges * 9;
      at(6, -0.9, -0.2);
      at(run, -run * 0.31, -0.28);
      blow(far + run * 0.55, 0.62, 1.15);
      at(24, -2.9, -0.03);
      blow(X + 6, 0.36, 1);
      arcs.push([lip - 2, far + run * 0.7]);
    },
    /** Deep snow. It drags unless the kite is holding you up. */
    powder(len = 80) {
      const x0 = X + 4;
      phrases.glide(len, { rough: 0.7, lights: 5 });
      powder.push([x0, X - 4]);
    },
    /** Blue ice: a long fast slope. */
    glaze(len = 90) {
      const x0 = X + 6;
      at(len * 0.3, -len * 0.3 * 0.11, -0.13);
      blow(X, 0.2, 1.3);
      at(len * 0.4, -len * 0.4 * 0.14, -0.13);
      blow(X, 0.5, 1.2);
      at(len * 0.3, -len * 0.3 * 0.08, -0.03);
      glaze.push([x0, X]);
      lights(x0 + 10, X - 10, 7);
    },
    /** Quiet, near-flat ground: room to breathe and look up. */
    rest(len = 110) {
      const x0 = X;
      at(len * 0.5, -len * 0.5 * grade * 0.8 - 0.6, -grade * 0.8);
      blow(x0 + len * 0.25, 0.5, 0.95);
      at(len * 0.5, -len * 0.5 * grade * 0.8 + 0.6, -grade * 0.8);
      blow(x0 + len * 0.7, 0.66, 0.95);
      lights(x0 + 22, x0 + len - 16, 9);
      rests.push([x0, X]);
    },
    /** One long swell of wind: up slowly, over, and down again. */
    swell(len = 130) {
      const x0 = X;
      phrases.glide(len, { rough: 0.6, lights: 0 });
      while (wind.length && wind[wind.length - 1].x > x0) wind.pop();
      blow(x0 + len * 0.12, 0.24, 1);
      blow(x0 + len * 0.52, 1.08, 1.5);
      blow(x0 + len * 0.95, 0.28, 1);
      lights(x0 + len * 0.2, x0 + len * 0.84, 11);
    },
  };

  // A flat start to settle on.
  pts.push({ x: X, y: Y, m: 0 });
  at(80, -3, -0.05); at(40, -1.6, -0.05);
  blow(-80, 0.5, 0.95); blow(8, 0.5, 0.95);
  for (const [name, ...args] of def.phrases) phrases[name](...args);
  const len = X + 40;
  at(50, -1.6, -0.02); blow(X, 0.45, 0.9); at(60, -1, 0); at(200, -2, 0); blow(X, 0.4, 0.9);

  return finish(def, { pts, wind, gaps, ice, powder, glaze, lips, arcs, rests, kiteLights, len });
}

function finish(def, c) {
  const x0 = c.pts[0].x, n = Math.ceil((c.pts[c.pts.length - 1].x - x0) / STEP);
  const h = new Float32Array(n + 2), a = new Float32Array(n + 2), s = new Float32Array(n + 2);
  // ground: cubic curves through the points
  for (let i = 0, p = 0; i < n + 2; i++) {
    const x = Math.min(x0 + i * STEP, c.pts[c.pts.length - 1].x - 1e-6);
    while (p < c.pts.length - 2 && x >= c.pts[p + 1].x) p++;
    const A = c.pts[p], B = c.pts[p + 1], d = B.x - A.x, t = (x - A.x) / d, t2 = t * t, t3 = t2 * t;
    h[i] = (2 * t3 - 3 * t2 + 1) * A.y + (t3 - 2 * t2 + t) * d * A.m + (3 * t2 - 2 * t3) * B.y + (t3 - t2) * d * B.m;
  }
  // wind: joined, then softened twice so it always turns like something heavy
  c.wind.sort((p, q) => p.x - q.x);
  for (let i = 0, p = 0; i < n + 2; i++) {
    const x = x0 + i * STEP;
    while (p < c.wind.length - 2 && x >= c.wind[p + 1].x) p++;
    const A = c.wind[p], B = c.wind[p + 1], t = smooth(A.x, B.x, x);
    a[i] = lerp(A.a, B.a, t); s[i] = lerp(A.s, B.s, t);
  }
  const soft = def.soft ?? 9;
  for (const v of [a, s]) for (let k = 0; k < 2; k++) blur(v, Math.round(soft / STEP));

  const sample = v => x => {
    const f = clamp((x - x0) / STEP, 0, n), i = Math.floor(f);
    return v[i] + (v[i + 1] - v[i]) * (f - i);
  };
  const land = sample(h), windA = sample(a), windS = sample(s);
  // A smoothed ground line, bridging the chasms, for the kite's path and the camera.
  const e = Float32Array.from(h);
  for (const g of c.gaps) for (let i = Math.ceil((g.lip - x0) / STEP); i * STEP + x0 < g.far; i++) e[i] = Math.max(h[i], lerp(g.top, g.y, (i * STEP + x0 - g.lip) / (g.far - g.lip)));
  for (let k = 0; k < 2; k++) blur(e, Math.round(11 / STEP));
  const even = sample(e);

  def.fall = (land(0) - land(c.len)) / c.len;    // average drop per metre, for the far scenery
  const course = {
    ...c, def, x0, end: x0 + n * STEP, land, windA, windS, even,
    slope: x => (land(x + 0.6) - land(x - 0.6)) / 1.2,
    gapAt: x => c.gaps.find(g => x > g.lip && x < g.far),
    within: (list, x) => list.some(q => x > q[0] && x < q[1]),
    // where the far-off sight comes into view: the quiet stretches, but not two close together
    sightsAt: c.rests.filter((r, i) => i === 0 || r[0] - c.rests[i - 1][0] > 700).slice(0, 3),
    lights: [],
  };
  for (const x of c.kiteLights) {
    const w = windA(x);
    course.lights.push({ x: x + LINE * Math.cos(w), y: even(x) + 1.7 + LINE * Math.sin(w), kite: true, at: x, got: 0 });
  }
  return course;
}

function blur(v, r) {
  const n = v.length, out = new Float32Array(n);
  let sum = 0;
  for (let i = -r; i <= r; i++) sum += v[clamp(i, 0, n - 1)];
  for (let i = 0; i < n; i++) { out[i] = sum / (2 * r + 1); sum += v[Math.min(n - 1, i + r + 1)] - v[Math.max(0, i - r)]; }
  v.set(out);
}
