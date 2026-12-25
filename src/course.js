// Turns a level's list of phrases into ground, bridges, voids and other trouble.
//
// The ground is a chain of points with a height and a slope, joined by smooth
// curves. Every phrase asks the same question in a new way: go low and fast, or
// spend that speed on lift and float over it?
import { clamp, lerp, rng } from './util.js';

export const STEP = 0.5;         // metres between samples
export const LINE = 15.5;        // kite line length, metres
export const HAND = 1.7;         // where the lines start, above the skis
const ABYSS = 70;                // how far down a void goes

// Each size of chasm: open water or air, ledges on the far side, and the lip you leave from.
const CHASMS = {
  S: { open: 24, ledges: 1, lip: 0.2, run: 34, drop: 1 },
  M: { open: 44, ledges: 2, lip: 0.24, run: 42, drop: 2 },
  L: { open: 62, ledges: 2, lip: 0.28, run: 56, drop: 3.5 },
  XL: { open: 78, ledges: 2, lip: 0.33, run: 76, drop: 6 },
};

export function buildCourse(def) {
  const R = rng(def.seed || 1), rnd = (a, b) => a + (b - a) * R();
  const pts = [], gaps = [], ice = [], powder = [], glaze = [], thin = [], decks = [], drops = [], lips = [], arcs = [], rests = [], safe = [], drafts = [], chases = [], moments = [], wants = [];
  let X = -80, Y = 6, stood = false;
  const grade = def.grade ?? 0.06;
  const at = (dx, dy, m) => { X += dx; Y += dy; pts.push({ x: X, y: Y, m }); };
  const mark = () => safe.push(X + 2);

  const phrases = {
    /** Easy rolling ground. */
    glide(len = 100, o = {}) {
      const end = X + len; let up = R() < 0.5; mark();
      while (X < end - 14) { const d = Math.min(rnd(24, 36), Math.max(14, end - X)), a = rnd(0.8, 2.1) * (o.rough ?? 1); at(d, -grade * d + (up ? a : -a), -grade * 0.5); up = !up; }
    },
    /** Hills big enough to be worth flying over. */
    hills(n = 2, o = {}) {
      const size = o.size ?? 11, wide = o.wide ?? 86; mark();
      at(26, -size * 0.55, 0);
      for (let i = 0; i < n; i++) {
        at(wide * 0.42, size, 0.04); lips.push({ x: X - 5, kind: 'hill' });
        const s0 = X;
        at(wide * 0.58, -size - wide * grade * 1.5, 0);
        arcs.push([s0 - 4, i < n - 1 ? X + wide * 0.7 : X]);
      }
      at(18, -0.8, -0.05);
    },
    /** Quick rollers. */
    rollers(n = 3, o = {}) {
      const size = o.size ?? 3.9, gapX = o.space ?? 34; mark(); at(16, -1, -0.02); const s0 = X;
      for (let i = 0; i < n; i++) { at(gapX * 0.5, -size - gapX * 0.5 * grade, 0); at(gapX * 0.5, size - gapX * 0.5 * grade, 0); lips.push({ x: X - 6, kind: 'roll' }); }
      arcs.push([s0 + gapX * 0.6, X + 24]); at(28, -size - 1, -0.12); at(16, -1.4, -0.03);
    },
    /** Standing ice. With a ramp it says jump; without one you have to find the lift yourself. */
    ice(o = {}) {
      const n = o.count ?? 1, tall = o.tall ?? (o.flat ? 2.5 : 3); mark(); at(14, -1, -0.05);
      // No ramp means it can only be seen coming, so there is room to land from the last thing and look up first.
      if (o.flat) { at(30, -5, -0.14); at(14, -0.9, -0.04); lips.push({ x: X, kind: 'ice', flat: true }); at(6, -0.3, -0.05); } else { at(9, -0.1, 0.05); at(12, 1.5, 0.17); lips.push({ x: X, kind: 'ice' }); at(3.2, -1.3, -0.08); }
      const lip = lips[lips.length - 1].x;
      for (let i = 0; i < n; i++) ice.push({ x: lip + (o.flat ? 12.5 : 9) + i * 3.6, h: tall * (i % 2 ? 0.8 : 1), broken: 0, seed: ice.length + 1 });
      at(6 + n * 3.6, -0.9, -0.1); if (o.flat) at(20, -4.6, -0.21); else at(42, -9.6, -0.23); at(14 + 6 * !o.flat, -2.2 + 0.1 * !!o.flat, -0.04); arcs.push([lip - 2, lip + 34]);
    },
    /** A chasm. Its last few metres are ledges that cost you; short of those there is nothing. */
    gap(size = 'M') {
      const wide = size === 'S' ? 0 : (def.wide || 0) + (def.hard ? 4 : 0), g = { ...CHASMS[size], open: CHASMS[size].open + wide, ledges: def.hard ? 1 : CHASMS[size].ledges }; mark();
      at(10, -0.4, -0.05); at(g.run * 0.62, -g.run * 0.62 * 0.17, -0.17); at(g.run * 0.38, -1.4, 0); at(15, 1.9, g.lip);
      const lip = X, top = Y, far = top - g.drop, rise = 4.4, shelves = [];
      lips.push({ x: lip, kind: 'gap', size });
      at(1.4, -ABYSS, 0); at(g.open - 2.4, 0, 0);
      X += 1; Y = far - rise * g.ledges; pts.push({ x: X, y: Y, m: 0.04 });
      const wall = X;
      for (let i = 0; i < g.ledges; i++) { shelves.push(X); at(5.5, 0.3, 0.06); at(3.6, rise - 0.3, i < g.ledges - 1 ? 0.1 : -0.04); }
      gaps.push({ lip, wall, far: X, top, y: Y, size, shelves });
      const end = X, run = 34 + g.open * 0.35; at(6, -0.9, -0.2); at(run, -run * 0.32, -0.28); at(24, -2.8, -0.03);
      arcs.push([lip - 2, end + run * 0.7]);
    },
    /** Several narrow cracks: hop each, or cross the lot in one float. */
    slots(n = 3) {
      mark(); at(24, -3.4, -0.14); at(12, 0, 0.12); const s0 = X; let y0;
      for (let i = 0; i < n; i++) {
        lips.push({ x: X, kind: 'gap', size: 'slot', more: i < n - 1 }); const lip = X, top = Y; at(1.2, -ABYSS, 0); at(6.6, 0, 0); X += 1; Y = top - 0.9; pts.push({ x: X, y: Y, m: -0.04 });
        gaps.push({ lip, wall: X, far: X, top, y: Y, size: 'slot', shelves: [] }); y0 = X;
        if (i < n - 1) { at(13, -1.1, 0); at(7, 0.7, 0.13); }
      }
      at(6, -1.2, -0.2); at(34, -9, -0.24); at(20, -2.3, -0.04); arcs.push([s0 - 2, y0 + 26]);
    },
    /** A bridge of ice. Float onto it, or bring the kite down and shoot the fast ice underneath. */
    bridge(len = 80) {
      mark(); at(30, -5.2, -0.13); at(12, 0, 0.1); at(13, 2.5, 0.28); const lip = X, top = Y; lips.push({ x: lip, kind: 'deck' });
      at(4, -1.4, -0.4); at(18, -7, -0.18); const g0 = X; at(len * 0.5, -len * 0.045, -0.05); at(len * 0.5 + 6, -len * 0.045 - 0.4, -0.05); const g1 = X;
      const x0 = lip + 25, x1 = x0 + len, y0 = top + 1.8, m = -0.05;
      decks.push({ x0, x1, y0, m, thick: 2.5, kind: 'bridge', top: x => y0 + m * (x - x0) });
      glaze.push([g0 - 4, g1 - 4]); at(18, -2.6, -0.12); at(30, -4.2, -0.06); arcs.push([lip - 1, x0 + 12]); arcs.push([x1 - 1, x1 + 40]);
      decks[decks.length - 1].lights = [x0 + 14, x1 - 6];
    },
    /** An arch across the way. Nothing to jump: bring the kite down. */
    arch() {
      mark(); at(34, -3.2, -0.07); const x0 = X, y0 = Y; at(26, -1.8, -0.06); at(16, -1, -0.05);
      const base = y0 - 0.6; decks.push({ x0: x0 + 4, x1: x0 + 12, y0: base + 11.6, m: 0, thick: 2.6, kind: 'arch', foot: base - 2, top: () => base + 11.6 });
    },
    /** Thin ice over black water. Cross it fast, or keep your weight off it. */
    thinice(len = 64) { mark(); at(16, -2, -0.08); const x0 = X; at(len * 0.5, -len * 0.012, -0.012); at(len * 0.5, -len * 0.012, -0.012); thin.push({ x0, x1: X, crack: 0 }); at(18, -1.3, -0.07); },
    /** The ground simply stops, and starts again lower down. */
    drop(h = 16) { mark(); at(30, -3.4, -0.1); at(14, 0.2, 0.08); lips.push({ x: X, kind: 'drop' }); const lip = X; drops.push({ x: X, h }); at(2.4, -h, -0.7); at(34, -15, -0.36); at(44, -7, -0.06); arcs.push([lip - 1, lip + 44]); },
    /** Deep snow. It drags at you unless the kite holds you up, and it catches your tips if you tuck. */
    powder(len = 80) { const x0 = X + 4; phrases.glide(len, { rough: 0.7 }); powder.push([x0, X - 4]); },
    /** Blue ice: a long fast slope. */
    glaze(len = 90) { mark(); const x0 = X + 6; at(len * 0.3, -len * 0.3 * 0.11, -0.13); at(len * 0.4, -len * 0.4 * 0.14, -0.13); at(len * 0.3, -len * 0.3 * 0.08, -0.03); glaze.push([x0, X]); },
    /**
     * Two ways on. Fly up to the high road, a broken line of ice bridges where one careless jump drops you off it,
     * or keep the kite down and take the fast blue ice underneath.
     */
    high(n = 3, o = {}) {
      const len = o.len ?? 46, gapX = o.gap ?? 30; mark(); at(30, -5.6, -0.14); at(12, 0, 0.1); at(14, 3.1, 0.31); const lip = X, top = Y; lips.push({ x: lip, kind: 'deck' });
      at(4, -1.6, -0.42); at(20, -8.4, -0.2); const g0 = X, run = n * (len + gapX) - gapX + 6; at(run * 0.5, -run * 0.03, -0.055); at(run * 0.5, -run * 0.03, -0.055); const g1 = X;
      glaze.push([g0 - 4, g1 - 2]); const fall = 0.055, first = lip + 27;
      for (let i = 0; i < n; i++) {
        const x0 = first + i * (len + gapX), y0 = top + 2 - fall * (x0 - lip) - i * 0.5, m = -0.04, d = { x0, x1: x0 + len, y0, m, thick: 2.3, kind: 'bridge', top: x => y0 + m * (x - x0), lights: [x0 + 10, x0 + len - 6] }; decks.push(d);
        if (i) { arcs.push([x0 - gapX - 1, x0 + 8]); if (i % 2) ice.push({ x: x0 - gapX * 0.45, h: 2.1, broken: 0, seed: ice.length + 1 }); }
      }
      arcs.push([lip - 1, first + 10]); at(20, -3, -0.14); at(34, -4.6, -0.06); arcs.push([decks[decks.length - 1].x1 - 1, X - 8]);
    },
    /** A cave of blue ice. The roof is far off at first, then it isn't. */
    cave(len = 210) {
      mark(); at(30, -3, -0.07); const x0 = X, y0 = Y; at(len * 0.22, -len * 0.22 * 0.06, -0.09); at(len * 0.2, -len * 0.2 * 0.09, 0.04); at(len * 0.16, 0.4, -0.12); at(len * 0.22, -len * 0.22 * 0.1, -0.02); at(len * 0.2, -len * 0.2 * 0.05, -0.08); const x1 = X, y1 = Y;
      const roof = x => { const u = clamp((x - x0) / (x1 - x0), 0, 1); return lerp(y0, y1, u) + 21 - 7 * Math.exp(-(((u - 0.62) / 0.16) ** 2)) + 1.2 * Math.sin(x * 0.11); };
      decks.push({ x0, x1, y0: 0, m: 0, thick: 60, kind: 'cave', top: x => roof(x) + 60, roof }); glaze.push([x0 + len * 0.45, x1 - 8]); at(26, -3.4, -0.12); at(26, -3, -0.08);
    },
    /**
     * One long fall of the land, in steps. Each step has a tread you can launch from: float over the next
     * one or stay down and tuck. On the harder crossings something stands on one of the treads.
     */
    plunge(len = 300, deep = 88) {
      mark(); at(40, -4, -0.16); const n = Math.max(2, Math.round(len / 84)), L = len / n, D = deep / n, m = deep / len, s0 = X;
      for (let i = 0; i < n; i++) {
        at(L * 0.6, -D * 0.79, -m * 0.55);
        if (def.hard && n > 3 && i === (n >> 1) && !stood) { stood = true; lips.push({ x: X + 1, kind: 'ice', flat: true }); ice.push({ x: X + 14, h: 2.4, broken: 0, seed: ice.length + 1 }); }
        at(L * 0.4, -D * 0.21, i === n - 1 ? -0.1 : -m * 0.7); if (i < n - 1) { lips.push({ x: X - 2, kind: 'roll' }); if (i % 2 === 0) arcs.push([X - 3, X + L * 0.8]); }
      }
      at(46, -2.6, -0.02);
    },
    /** A chasm far too wide to jump, with warm air rising out of it in columns of light. */
    rift(open = 118, o = {}) {
      const n = o.drafts ?? Math.max(1, Math.round(open / 85)), drop = o.drop ?? 8, rise = 4.4, led = def.hard ? 1 : 2; mark(); at(10, -0.4, -0.05); at(52, -10.5, -0.2); at(32, -1.6, 0); at(16, 2.4, 0.33); const lip = X, top = Y, far = top - drop; lips.push({ x: lip, kind: 'gap', size: 'rift' });
      at(1.4, -ABYSS, 0); at(open - 2.4, 0, 0); X += 1; Y = far - rise * led; pts.push({ x: X, y: Y, m: 0.04 }); const wall = X, shelves = []; for (let i = 0; i < led; i++) { shelves.push(X); at(6.5, 0.3, 0.06); at(3.6, rise - 0.3, i < led - 1 ? 0.1 : -0.04); }
      gaps.push({ lip, wall, far: X, top, y: Y, size: 'rift', shelves }); for (let i = 0; i < n; i++) { const mid = lip + open * (i + 0.62) / n; drafts.push({ x0: mid - 15, x1: mid + 15, top: top + 34, base: top - 40 }); }
      at(6, -0.9, -0.2); at(70, -21, -0.28); at(26, -2.8, -0.03); arcs.push([lip - 2, X - 40]);
    },
    /** From here to `safe`, something is coming down behind you. */
    chase(kind, speed = 27, title) { chases.push({ kind, x0: X + 6, x1: Infinity, speed, head: 52 }); moments.push({ x: X, title }); },
    safe() { chases[chases.length - 1].x1 = X; },
    title(text, kind) { moments.push({ x: X + 4, title: text, kind }); },
    /** Something of the Vesper party's, to be placed on or after the phrase just laid. */
    relic(how) { wants.push({ how, lip: lips.length - 1, gap: gaps.length - 1, deck: decks.length - 1, x: X }); },
    /** Quiet ground: room to breathe and look up. A spare rope waits here. */
    rest(len = 100) { const x0 = X; mark(); at(len * 0.5, -len * 0.5 * grade * 0.8 - 0.6, -grade * 0.8); at(len * 0.5, -len * 0.5 * grade * 0.8 + 0.6, -grade * 0.8); rests.push([x0, X]); },
  };

  pts.push({ x: X, y: Y, m: 0 }); at(80, -3, -0.05); at(40, -1.8, -0.05);
  safe.push(0);
  for (const [name, ...args] of def.phrases) phrases[name](...args);
  const len = X + 40;
  at(50, -1.6, -0.02); at(60, -1, 0); at(240, -2, 0);
  return finish(def, { pts, gaps, ice, powder, glaze, thin, decks, drops, lips, arcs, rests, safe, drafts, chases, moments, wants, len });
}

function finish(def, c) {
  const x0 = c.pts[0].x, n = Math.ceil((c.pts[c.pts.length - 1].x - x0) / STEP), h = new Float32Array(n + 2);
  for (let i = 0, p = 0; i < n + 2; i++) {
    const x = Math.min(x0 + i * STEP, c.pts[c.pts.length - 1].x - 1e-6);
    while (p < c.pts.length - 2 && x >= c.pts[p + 1].x) p++;
    const A = c.pts[p], B = c.pts[p + 1], d = B.x - A.x, t = (x - A.x) / d, t2 = t * t, t3 = t2 * t;
    h[i] = (2 * t3 - 3 * t2 + 1) * A.y + (t3 - 2 * t2 + t) * d * A.m + (3 * t2 - 2 * t3) * B.y + (t3 - t2) * d * B.m;
  }
  const sample = v => x => { const f = clamp((x - x0) / STEP, 0, n), i = Math.floor(f); return v[i] + (v[i + 1] - v[i]) * (f - i); };
  const land = sample(h);
  // A smoothed ground line, bridging the voids, for the camera and the far scenery.
  const e = Float32Array.from(h);
  for (const g of c.gaps) for (let i = Math.floor((g.lip - x0) / STEP); i * STEP + x0 < g.far + 0.5; i++) e[i] = lerp(g.top, g.y, clamp((i * STEP + x0 - g.lip) / (g.far - g.lip), 0, 1));
  for (let k = 0; k < 2; k++) blur(e, Math.round(11 / STEP));
  const even = sample(e);
  // Slope of the snow. Right at a cut edge it is the slope of the snow beside it, not of the cliff.
  const sl = new Float32Array(n + 2); for (let i = 1; i < n + 1; i++) sl[i] = (h[i + 1] - h[i - 1]) / (2 * STEP);
  const idx = x => clamp(Math.round((x - x0) / STEP), 0, n), same = (a, b, from) => { const m = sl[idx(from)]; for (let i = idx(a); i <= idx(b); i++) sl[i] = m; };
  for (const g of c.gaps) { same(g.lip - 1, g.lip + 0.5, g.lip - 1.5); same(g.wall - 0.5, g.wall + 1, g.wall + 1.5); }
  for (const d of c.drops) same(d.x - 1, d.x + 0.5, d.x - 1.5);
  def.fall = (land(0) - land(c.len)) / c.len;
  const slope = sample(sl);
  // Bridges in a row are one long ramp: the kite can catch on it once, not once for every piece.
  c.decks.sort((a, b) => a.x0 - b.x0); c.decks.forEach((d, i) => { const p = c.decks[i - 1]; d.run = p && d.kind === p.kind && d.x0 - p.x1 < 45 ? p.run : i; });
  // Where to lean. One rule for the whole game: lean the way the ground goes, forward downhill and back uphill.
  const mean = Float32Array.from(sl); blur(mean, Math.round(3 / STEP)); const lean = [];
  for (let i = 0, from = 0, dir = 0; i <= n; i++) {
    const x = x0 + i * STEP, hole = c.gaps.some(g => x > g.lip && x < g.wall), d = hole || x < 0 ? 0 : mean[i] < -0.105 ? 1 : mean[i] > 0.055 ? -1 : 0;
    if (d !== dir) { if (dir && x - from > (dir > 0 ? 13 : 7)) lean.push({ x0: from, x1: x, dir }); from = x; dir = d; }
  }
  return {
    ...c, def, x0, end: x0 + n * STEP, land, even, slope, lean,
    leanAt: x => lean.find(q => x >= q.x0 && x < q.x1)?.dir || 0,
    gapAt: x => c.gaps.find(g => x > g.lip && x < g.far),
    deckAt: (x, more = 0) => c.decks.find(d => x > d.x0 - more && x < d.x1 + more),
    within: (list, x) => list.some(q => x > q[0] && x < q[1]),
    sightsAt: c.rests.filter((r, i) => i === 0 || r[0] - c.rests[i - 1][0] > 700).slice(0, 3),
    // everything worth pulling the camera back for: {lip, far} in metres
    big: [...c.gaps.filter(g => g.size !== 'slot'), ...c.decks.filter(d => d.kind !== 'cave').map(d => ({ lip: d.x0 - 25, far: d.x0 + 34 })), ...c.drops.map(d => ({ lip: d.x, far: d.x + 48 })), ...c.lips.filter(l => l.kind === 'hill').map(l => ({ lip: l.x, far: l.x + 78 }))].sort((a, b) => a.lip - b.lip),
    lights: [], relics: [],
    draftAt: (x, y) => c.drafts.find(q => x > q.x0 && x < q.x1 && y < q.top),
  };
}

function blur(v, r) {
  const n = v.length, out = new Float32Array(n);
  let sum = 0;
  for (let i = -r; i <= r; i++) sum += v[clamp(i, 0, n - 1)];
  for (let i = 0; i < n; i++) { out[i] = sum / (2 * r + 1); sum += v[Math.min(n - 1, i + r + 1)] - v[Math.max(0, i - r)]; }
  v.set(out);
}
