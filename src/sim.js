// The physics. No drawing, no sound, no screen: it can run on its own in a test.
//
// There is one kite force, and it always points along the lines. Kite low, the lines
// run forward and you are pulled along. Kite high, they run up and your weight comes
// off the skis. The kite feels the crosswind plus your own speed, so its pull grows as
// you go faster: speed gathered low is what buys the lift when you swing it up.
// Moving the kite through the wind quickly adds a surge. Everything else is weight,
// slope, snow friction and air.
import { clamp, lerp, ease, wrapAngle, TAU } from './util.js';
import { LINE, HAND } from './course.js';

export const DT = 1 / 120, KITE_LO = 0.12, KITE_HI = 1.32, IN_FLOW = 0.5, ROPES = 3;
export const G = 25;             // the figure is drawn large, so the world is scaled to match
const CROSS = 22;                // the wind across your path, m/s
const SAIL = 0.0177;             // pull per (m/s)^2 of wind in the kite, for each unit of your mass
const BODY = 0.0038, SNOW = 0.06; // air drag on you, and how much of your weight the snow holds back
const LOOSE = 0.55;              // with no edges in the snow there is less to pull against

// Past these a landing puts you down: how fast you meet the snow (m/s), and how far the skis are off its slope (radians).
export const HARD = 31, ASKEW = 1.32;
export const HOME = 56;          // metres past the finish where the ride comes to rest
export const DRAFT = 26;        // how hard the rising air lifts, m/s^2
// pull: how hard low, lift: how hard high, quick: how fast it swings, drag: what floating costs,
// surge: how much a swing adds, loop: how hard a loop pulls, rest: seconds before the next loop.
export const KITES = {
  ember: { pull: 1, lift: 1.1, quick: 13, drag: 1, surge: 1, loop: 20, rest: 5 },
  tern: { pull: 1, lift: 1.02, quick: 21, drag: 1, surge: 1.5, loop: 18, rest: 2.4 },
  albatross: { pull: 0.92, lift: 1.3, quick: 8.5, drag: 0.55, surge: 1, loop: 16, rest: 6 },
  gale: { pull: 1.17, lift: 1.02, quick: 12, drag: 1.1, surge: 1, loop: 36, rest: 7 },
};

const F = { fwd: 0, up: 0, drag: 0, line: 0 };
/** The kite's pull at angle `a` while moving at (vx, vy): forward, up, and the drag that lift costs. Reuses one object. */
export function kiteForce(a, vx, vy = 0, K = KITES.ember, surge = 1) {
  const q = clamp(a, 0, 1.5), co = Math.cos(q), si = Math.sin(q), air2 = CROSS * CROSS + vx * vx, air = Math.sqrt(air2), T = SAIL * air2 * surge;
  F.fwd = T * co * co * (CROSS / air) * K.pull;
  F.up = Math.min(1.7 * G, T * si * si * K.lift * clamp(1 - 0.8 * vy / air, 0.6, 1.5));   // sinking fills the kite, rising empties it
  F.drag = 0.095 * K.drag * F.up * (vx / air); F.line = T; return F;
}
/** Springing off the snow: legs first, then whatever dug-in edges have stored in the lines. */
export const springOf = (load, lean, line) => (2.6 + 4.8 * Math.min(1, load) + Math.max(0, load - 1) * 6 * clamp(line / G, 0.4, 1.3)) * (1 - 0.4 * Math.max(0, lean));

/** Where a flight comes down if the kite goes from `th` to `a` and stays. Used for the dotted path, the landing help and the bots. */
export function flight(course, x, y, vx, vy, a, K = KITES.ember, out = null, th = a, max = 6, dt = 1 / 24) {
  let t = 0, py = y; const swing = Math.min(1, K.quick * 0.52 * dt);
  while (t < max) {
    py = y;
    const turn = (a - th) * swing, f = kiteForce(th += turn, vx, vy, K, 1 + Math.min(0.6, turn * turn / (dt * dt) * 0.024 * K.surge));
    x += vx * dt / 2; y += vy * dt / 2; vx += (f.fwd * LOOSE - f.drag - BODY * vx * Math.abs(vx)) * dt; vy += (f.up - G + (course.draftAt(x, y) ? DRAFT * clamp(1 - vy / 22, 0, 1) : 0)) * dt; x += vx * dt / 2; y += vy * dt / 2; t += dt;
    if (out) out.push(x, y);
    const d = course.deckAt(x);
    if (d?.roof && y > d.roof(x) - 2.6) { y = d.roof(x) - 2.6; vy = Math.min(vy, -1); }
    if (d && py >= d.top(x) - 0.8 && y <= d.top(x)) return { x, y: d.top(x), vx, vy, t, slope: d.m, deck: d, hit: hitSpeed(vx, vy, d.m) };
    const h = course.land(x);
    if (y <= h) { const m = course.slope(x), g = course.gapAt(x); return { x, y: h, vx, vy, t, slope: m, lost: !!g && (x < g.wall || y < h - 2.2), ledge: !!g, hit: hitSpeed(vx, vy, m) }; }
    if (y < course.even(x) - 26) return { x, y, vx, vy, t, slope: 0, lost: true, hit: 0 };
  }
  return { x, y, vx, vy, t, slope: 0, hit: 0, far: true };
}
const hitSpeed = (vx, vy, m) => { const q = Math.sqrt(1 + m * m); return Math.max(0, (vx * m - vy) / q); };

export function makeSim(course, opt = {}) {
  const BASE = KITES[opt.kite] || KITES.ember, K = { ...BASE }, soon = { ...BASE },   // soon: the kite as it will be once the streak has taken hold, for looking ahead
    help = opt.help ?? 2.2, { land, slope } = course;
  const s = {
    course, K: soon, t: 0, x: 0, y: land(0), vx: 20, vy: 0, ground: true, deck: null, pitch: 0, om: 0, lean: 0, crouch: 0, load: 0,
    th: 0.45, want: 0.45, tv: 0, lift: 0, pull: 0, line: 0, weight: 1, surge: 0, sway: 0, sv: 0, scrub: 0, air: 0, jumpX: 0, turned: 0, burst: 0, loop: 0, loopDir: 1, cool: 0, snag: 0, down: 0,
    flow: opt.flow ?? 0.12, flowTime: 0, lights: 0, chain: 0, chainT: 0, flips: 0, skipped: 0, streak: 0, best: 0, boost: 0, linkT: 0, relics: [], chase: null, clean: 0, crashes: 0, falls: 0, ledges: 0, smashed: 0, snags: 0, over: 0, longest: 0, top: 0, topAir: 0, woes: {},
    ropes: opt.ropes ?? ROPES, lost: 0, storm: -1e9, taken: 0, done: false, won: false, events: [], aim: null,
  };
  const st = course.def.storm; if (st) s.storm = -st.head;
  let was = false, rounds = 0, late = 0, off = 0, fitT = 0, brim = false, tuckT = 0, lightI = 0, ledge = null, bumped = null, caught = -1, aimT = 0, restI = 0, chaseI = 0, momentI = 0;
  const lights = course.lights, edges = course.lips.filter(l => l.kind !== 'roll' && l.kind !== 'hill' && !l.flat).map(l => l.x);
  for (const l of lights) l.got = 0; for (const r of course.relics) { r.got = 0; r.near = 1e9; } for (const b of course.ice) { b.broken = 0; b.clear = 0; } for (const q of course.thin) { q.crack = 0; q.broke = 0; } for (const d of course.decks) d.passed = 0;
  const say = (type, v) => s.events.push({ type, x: s.x, y: s.y, v }), woe = k => { s.woes[k] = (s.woes[k] || 0) + 1; }, gain = d => { s.flow = clamp(s.flow + d, 0, 1); };
  // Setting out from a shelter part of the way along: everything before it is behind you.
  if (opt.from) { const x = opt.from; s.x = x; s.y = land(x); s.vx = 21; s.vy = 21 * slope(x); s.pitch = Math.atan(slope(x)); if (st) s.storm = x - st.head; while (momentI < course.moments.length && course.moments[momentI].x < x) momentI++; while (chaseI < course.chases.length && course.chases[chaseI].x1 < x) chaseI++; while (restI < course.rests.length && course.rests[restI][0] < x + 1) restI++; }
  const speed = () => Math.hypot(s.vx, s.vy);
  /** Clean landings and jumps link into a streak. It lifts the kite's pull and float; a stumble lets it all go. */
  const link = (n = 1) => { s.streak = Math.min(9, s.streak + n); s.best = Math.max(s.best, s.streak); s.linkT = 10; say('link', s.streak); };
  const stumble = () => { if (s.streak > 1) say('broke', s.streak); s.streak = 0; };

  s.step = (dt, c) => {
    if (s.lost > 0) return fallen(dt);
    s.t += dt;
    if (s.streak && (s.linkT -= dt) < 0) { s.streak--; s.linkT = 3; }
    s.boost = lerp(s.boost, Math.min(1, s.streak / 6), ease(1.6, dt)); K.pull = BASE.pull * (1 + 0.17 * s.boost); K.lift = BASE.lift * (1 + 0.1 * s.boost); { const b = Math.min(1, s.streak / 6); soon.pull = BASE.pull * (1 + 0.17 * b) * (0.97 + 0.08 * s.flow); soon.lift = BASE.lift * (1 + 0.1 * b); }
    while (momentI < course.moments.length && s.x > course.moments[momentI].x) { const m = course.moments[momentI++]; if (m.title) say('moment', m); }
    chased(dt);
    // ---- kite: goes where the thumb puts it
    const want = clamp(c.kite == null ? 0.55 : c.kite, KITE_LO, KITE_HI), q = c.kite == null ? 4 : K.quick;
    s.want = want; s.snag = Math.max(0, s.snag - dt);
    s.tv += ((want - s.th) * q * q - s.tv * 1.75 * q) * dt; s.th += s.tv * dt;
    s.cool = Math.max(0, s.cool - dt); s.loop = Math.max(0, s.loop - dt); s.burst = Math.max(0, s.burst - dt);
    if (c.loop && s.loop <= 0) { if (s.cool <= 0) { s.cool = K.rest; s.loop = 0.55; s.loopDir = c.loop; s.burst = 0.45; say('loop'); } else say('noloop'); }
    const v = speed(), live = s.snag > 0 ? 0.08 : 1, loop = s.loop > 0 ? Math.sin(Math.PI * (1 - s.loop / 0.55)) : 0;
    // The wind itself is only a light touch: it breathes a little.
    const breath = 1 + 0.03 * Math.sin(s.x / 37) + 0.025 * Math.sin(s.x / 13 + 2);
    // Sweeping the kite through the wind, or looping it, makes it pull harder while it moves.
    s.surge = lerp(s.surge, Math.min(0.6, s.tv * s.tv * 0.024 * K.surge) + loop, ease(18, dt));
    const f = kiteForce(s.th, s.vx, s.ground ? 0 : s.vy, K, 1 + Math.min(0.6, s.surge));
    const lift = (f.up + loop * 16) * live, pull = ((f.fwd * breath * (0.97 + 0.08 * s.flow) + loop * K.loop) * (s.down > 0 ? 0.4 : 1) + Math.max(0, 9 - s.vx) * 1.4) * live, drag = f.drag * live;
    s.lift = lift; s.line = lerp(s.line, f.line * live, ease(14, dt)); s.pull = lerp(s.pull, pull, ease(14, dt));
    // You hang from the lines, so you swing: a slow pendulum that follows the pull.
    const aim = clamp((pull - drag - 7) / 26, -0.35, 0.5) * (s.ground ? 0.3 : 1); s.sv += ((aim - s.sway) * 9 - s.sv * (s.ground ? 5 : 1.7)) * dt; s.sway += s.sv * dt;
    if (s.scrub > 0) { const q = s.scrub * ease(6, dt); s.scrub = s.scrub < 0.05 ? 0 : s.scrub - q; const n = Math.max(0.2, 1 - q / Math.max(6, v)); s.vx *= n; s.vy *= n; }
    // ---- skis
    s.down = Math.max(0, s.down - dt); const hold = c.hold && s.down <= 0; s.lean = lerp(s.lean, hold ? c.lean || 0 : 0, ease(16, dt)); s.crouch = lerp(s.crouch, hold ? 1 : 0, ease(16, dt));
    if (s.ground) ride(dt, hold, pull, lift, drag); else { s.weight = lerp(s.weight, 0, ease(12, dt)); fly(dt, hold, pull, lift, drag); }
    was = hold; kiteIce(dt); if (!s.lost) { hitIce(); collect(); }
    // ---- flow comes from riding well: speed, clean landings, lights
    gain(dt * (v > 27 ? 0.02 : v < 17 ? -0.05 : -0.008) - dt * 0.012 * s.flow);
    if (s.flow > 0.88 && !brim) { brim = true; say('full'); if (s.ropes < ROPES && (!course.def.bare || s.streak >= 6)) { s.ropes++; say('rope'); } } else if (s.flow < 0.6) brim = false;
    if (s.flow > IN_FLOW) s.flowTime += dt; s.chainT -= dt; if (s.chainT < 0) s.chain = 0; s.top = Math.max(s.top, v);
    while (restI < course.rests.length && s.x > course.rests[restI][0] + 20) { const a = course.rests[restI++][0], tent = a > 150 && a < course.len - 220; let heart = 0; if (s.ropes < ROPES && !course.def.bare) { s.ropes++; heart = 1; } if (tent && !course.def.practice) say('shelter', heart); else if (heart) say('rope'); }
    if (st && !s.done) { const d = s.x - s.storm; s.storm += (st.speed + s.t * (st.gain || 0) * (1 + s.t / 380) + clamp((d - st.head) * 0.2, -2, 16)) * dt; s.taken = s.storm > s.x - 2 ? s.taken + dt : Math.max(0, s.taken - dt * 2); if (s.taken > 1.2) { s.done = true; say('caught'); } }
    if (s.x > course.len && !s.done) { s.done = true; s.won = true; say('home'); }
  };

  /** An avalanche, or the ice itself breaking up. It keeps close enough to hear, and waits a little if you fall. */
  function chased(dt) {
    const q = course.chases[chaseI]; if (!q || s.done) { if (s.chase) s.chase.out += dt; return; }
    if (!s.chase || s.chase.id !== chaseI) { if (s.x < q.x0) { if (s.chase) s.chase.out += dt; return; } s.chase = { id: chaseI, kind: q.kind, x: s.x - q.head, out: 0, start: q.x0 - 20 }; say('chase', q.kind); }
    if (s.x > q.x1) { chaseI++; s.chase.out = 0.01; gain(0.15); say('escaped', q.kind); return; }
    const c = s.chase, gapX = s.x - c.x; c.x += (q.speed + clamp((gapX - 32) * 0.9, -6, 24)) * dt; if (gapX < 1) lose('swept');
  }
  const swell = dt => { const d = course.draftAt(s.x, s.y); s.draft = lerp(s.draft || 0, d ? 1 : 0, ease(6, dt)); if (d) s.vy += DRAFT * clamp(1 - s.vy / 22, 0, 1) * dt; };

  function ride(dt, hold, pull, lift, drag) {
    const D = s.deck, m = D ? D.m : slope(s.x), a = Math.atan(m), ca = Math.cos(a), sa = Math.sin(a), pit = !D && course.gapAt(s.x);
    let v = s.vx * ca + s.vy * sa; const fwd = Math.max(0, s.lean), back = Math.max(0, -s.lean);
    // Weight on the skis: gravity, more in a dip and less over a crest, minus what the kite carries.
    const bend = D || pit ? 0 : clamp((slope(s.x + 2.5) - slope(s.x - 2.5)) / 5 * v * v, -60, 30), N = Math.max(0, G * ca + bend * (hold && bend < 0 ? 0.45 : 1) - lift);
    s.weight = lerp(s.weight, N / G, ease(16, dt));
    let mu = SNOW * N, k = 0.0098 * (0.4 + 0.6 * clamp(N / G, 0, 1.4));
    const deep = !D && course.within(course.powder, s.x), slick = !D && course.within(course.glaze, s.x);
    // Lean the way the ground goes. Forward downhill is a tuck: small and slippery. Back up a ramp winds the lines up for
    // the jump and costs almost nothing. The other way round, your tips plough or your edges brake.
    const down = clamp(-m / 0.11, 0, 1), up = clamp(m / 0.08, 0, 1), tuck = fwd * (0.2 + 0.8 * down);
    k += BODY * (1 - 0.85 * tuck); k -= 0.0022 * tuck; mu += (back * (slick ? 1.5 : 7) * (1 - 0.85 * up) + fwd * up * 5) * clamp((v - 13) / 9, 0, 1);
    const fit = fwd * down + back * up; if (fit > 0.35) { gain(dt * 0.03); fitT += dt; if (fitT > 0.45) { fitT = -1.2; say('fit', fwd > back ? 1 : -1); } } else if (fitT > 0) fitT = 0; else fitT = Math.min(0, fitT + dt);
    if (deep) { mu += 0.3 * N * (1 - 0.6 * back); tuckT = fwd > 0.4 ? tuckT + dt : 0; if (tuckT > 0.45) { tuckT = 0; crash('tips'); return; } } else tuckT = 0;
    if (slick) { mu *= 0.15; k *= 0.95; }
    if (s.down > 0) mu += 8;
    s.load = hold ? Math.min(1 + 0.5 * back, s.load + dt * (2 + 2.2 * back * (0.4 + 0.6 * up))) : s.load;
    v += (pull * ca + (Math.min(lift, G * 0.9) - G) * sa - drag - mu - k * v * Math.abs(v)) * dt; if (s.done && !s.won) v -= 9 * dt;
    // Home: glide in and come to rest in front of the hut.
    if (s.won) { const far = Math.max(0, course.len + HOME - s.x), cap = Math.sqrt(26 * far); v = clamp(v, Math.min(7, cap), cap); }
    v = Math.max(v, s.done ? 0 : pit ? 9 : 4); if (!pit) ledge = null;
    const vx = v * ca; let vy = v * sa; const nx = s.x + vx * dt; let h, m2;
    if (D && nx >= D.x1) { s.deck = null; launch(nx, D.top(D.x1), vx, vy, true); return; }
    if (D) { h = D.top(nx); m2 = D.m; } else { h = land(nx); m2 = slope(nx); }
    if (was && !hold && s.down <= 0 && !s.done) { launch(nx, h, ...pop(vx, vy), false); return; }
    // A cut edge always throws you, holding or not.
    if (!D && v > 10 && edges.some(l => l > s.x && l <= nx)) { launch(nx, s.y + vy * dt, vx, vy, true); return; }
    // Leave the snow when it falls away faster than you do. Lift makes that easy, weight makes it hard.
    const away = vy - (G - lift) * (hold && lift < G ? 1.4 : 1) * dt - m2 * vx;
    if (away > (hold ? 3.2 : 0.9) || h < s.y - 3) { launch(nx, s.y + vy * dt, vx, vy, true); return; }
    // Fully carried: the skis are off before you notice.
    off = N <= 0 && !s.done ? off + dt : 0;
    if (off > 0.05) { off = 0; launch(nx, h, vx, vy + 0.4, true); say('float'); return; }
    s.vx = vx; s.vy = vy; s.x = nx; s.y = h; s.pitch = lerp(s.pitch, a, ease(20, dt)); s.om = 0;
    // thin ice: weight times time
    if (!D) for (const q of course.thin) if (nx > q.x0 && nx < q.x1) { q.crack += dt * 24.5 / (q.x1 - q.x0) * (1.05 - 0.95 * clamp(lift / G / 0.6, 0, 1)) * (hold ? 1.15 : 1); q.at = nx; if (q.crack > 1) { q.broke = nx; lose('water'); } }
  }
  function launch(x, y, vx, vy, rolled) { bumped = null; rounds = 0; s.ground = false; s.air = 0; s.jumpX = s.x; s.x = x; s.y = y + 0.02; s.vx = vx; s.vy = vy; s.turned = 0; late = rolled && was ? 0.12 : 0; if (!rolled) s.load = 0; }
  /** Letting go: straight up for height, or forward for distance. */
  function pop(vx, vy) {
    const L = s.load, fwd = Math.max(0, s.lean), near = course.lips.some(l => l.x - s.x > -5 && l.x - s.x < 7), good = near && L > 0.4;
    s.om = 0.5 - s.lean * 0.9; say('pop', good ? 2 : L > 0.4 ? 1 : 0); if (good) gain(0.02);
    return [vx + 2.6 * fwd * Math.min(1, L), Math.max(vy, vy * 0.5) + springOf(L, s.lean, s.line) + (good ? 1 : 0)];
  }

  function fly(dt, hold, pull, lift, drag) {
    s.air += dt; if (late > 0) late = Math.max(-1, late - dt);
    // Let go just after the edge and it still counts. Hold on too long and you go anyway, with less spring.
    if (late !== 0 && (late <= 0 || was && !hold)) { const near = s.load > 0.3 && course.lips.some(l => l.kind !== 'roll' && l.kind !== 'hill' && Math.abs(l.x - s.jumpX) < 4); if (late > 0 || near) { const y0 = s.vy, x0 = s.vx, q = late > 0 ? 1 : 0.75; [s.vx, s.vy] = pop(s.vx, s.vy); s.vx = lerp(x0, s.vx, q); s.vy = lerp(y0, s.vy, q); } late = 0; s.load = 0; }
    s.vx += (pull * LOOSE - drag - BODY * s.vx * Math.abs(s.vx)) * dt; if (s.done) s.vx = Math.max(4, s.vx - 6 * dt);
    s.vy += (lift - G) * dt; swell(dt); const py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
    // ---- where will this come down?
    if ((aimT -= dt) <= 0) { aimT = 0.05; s.aim = flight(course, s.x, s.y, s.vx, s.vy, s.want, soon, null, s.th); }
    // ---- the left thumb turns you; left alone, you slowly come round to the slope
    const goal = s.aim ? Math.atan(s.aim.slope) : 0; let off = wrapAngle(goal - s.pitch); const round = Math.abs(s.turned);
    // Well into a spin with time to spare, coming round means finishing it, not unwinding it.
    if (round % TAU > 2.5 && round % TAU < Math.PI + 0.6 && off * s.turned < 0 && (s.aim ? s.aim.t : 0) > 0.55) off += TAU * Math.sign(s.turned);
    const turn = hold ? -c0(s.lean) * (0.35 + 0.65 * Math.abs(s.lean)) * 6 : 0;
    s.om = lerp(s.om, turn, ease(hold ? 12 : 2.6, dt)); if (!hold || Math.abs(s.lean) < 0.2) { const q = off * ease(help * (s.aim && s.aim.t < 0.9 ? 1.6 : 0.6), dt); s.pitch += q; s.turned += q; }
    s.pitch += s.om * dt; s.turned += s.om * dt;
    // A full turn made: say so in the air, while there is still a landing to get ready for.
    { const n = Math.floor((Math.abs(s.turned) + 0.9) / TAU); if (n > rounds) say('round', n); rounds = n; }
    const D = course.deckAt(s.x);
    if (D) {
      const top = D.top(s.x), bottom = top - D.thick;
      if (py >= top - 1.4 && s.y <= top && s.vy < 4) { s.y = top; touch(D, D.m); return; }
      if (s.y + 2.6 > bottom && s.y < top - 1.4) { if (s.x < D.x0 + 1.6) { s.x = D.x0 - 0.2; s.vy = Math.min(s.vy, -5); if (bumped !== D) { bumped = D; s.vx *= 0.6; stumble(); say('clip', { x: s.x, h: 3, y: s.y }); gain(-0.15); } } else { s.y = Math.min(s.y, bottom - 2.6); s.vy = Math.min(s.vy, -1); } }
    }
    const g = course.gapAt(s.x), h = land(s.x);
    if (g && s.x >= g.wall && s.y < h - 2.4) { s.x = g.wall - 0.4; s.vx = 0; return lose('fall'); }
    if (g && s.y < Math.min(g.top, g.y) - 15) return lose('fall');
    if (s.y <= h) { s.y = h; touch(null, slope(s.x), g); }
  }
  const c0 = v => (Math.abs(v) < 0.16 ? 0 : v);

  function touch(D, m, g) {
    const a = Math.atan(m), ca = Math.cos(a), sa = Math.sin(a), hit = hitSpeed(s.vx, s.vy, m) * (was ? 0.86 : 1), off = Math.abs(wrapAngle(a - s.pitch)), far = s.x - s.jumpX, air = s.air;
    // A clean landing against a slope costs speed, but knees and edges save some of it.
    let v = s.vx * ca + s.vy * sa; if (off < 0.68) v = Math.max(v, 0.62 * speed()); s.ground = true; s.deck = D; s.load = 0; s.aim = null; if (air > 0.5) { s.longest = Math.max(s.longest, far); s.topAir = Math.max(s.topAir, air); }
    const n = Math.floor((Math.abs(s.turned) + 0.9) / TAU), put = q => { v = Math.max(6, q); s.vx = v * ca; s.vy = v * sa; };
    if (air > 0.35 && (off > ASKEW || hit > HARD)) { put(v); return crash(off > ASKEW ? 'tumble' : 'hard'); }
    if (g && ledge !== g) { ledge = g; s.ledges++; const deep = g.shelves.length - 1 - g.shelves.filter(q => q <= s.x + 0.1).length + 1; put(Math.max(9, v)); s.scrub = v * (0.3 + 0.13 * deep); gain(-0.12 - 0.08 * deep); stumble(); say('ledge', deep); return; }
    // Only just over a chasm: the best feeling there is, so it counts.
    if (air > 0.7 && !D && course.gaps.some(q => q.size !== 'slot' && s.jumpX < q.lip + 4 && s.x > q.far && s.x < q.far + 5)) { gain(0.1); link(); say('close'); }
    const over = air > 1 ? course.lips.filter(l => l.kind === 'hill' && l.x > s.jumpX + 12 && l.x < s.x - 4).length : 0; if (over) { s.skipped += over; gain(0.06 * over); say('skipped', over); link(over); }
    if (n) { s.flips += n; gain(0.09 * n); s.cool = 0; say('flipped', n); link(n); }
    if (air < 0.35) { put(v); return; }
    if (off > 0.68) { put(v); s.scrub = v * lerp(0.18, 0.44, clamp((off - 0.68) / (ASKEW - 0.68), 0, 1)); stumble(); gain(-0.08); say('sloppy', hit); }
    else if (off < 0.3 && (hit < 9 || hit < 16.5 && m < -0.08)) { s.clean++; s.cool = Math.max(0, s.cool - 2.5); gain(D ? 0.16 : 0.12); put(v); say('silk', hit); link(); }
    else { put(v); if (hit > 20) { s.scrub = v * lerp(0.14, 0.42, clamp((hit - 20) / (HARD - 20), 0, 1)); stumble(); gain(-0.05); } say(hit > 20 ? 'heavy' : 'land', hit); }
  }

  function crash(why) { woe(why); stumble(); s.crashes++; s.down = 0.9; s.load = 0; const v = Math.max(7, speed() * 0.42), k = v / Math.max(1, speed()); s.vx *= k; s.vy *= k; gain(-0.4); say('crash', why);
    // Tumbling toward a chasm costs you once, not twice.
    if (course.gaps.some(g => g.lip > s.x - 1 && g.lip < s.x + 36)) { s.lost = 1; s.how = 'crash'; s.lostAt = s.x; return; } if (s.ropes > 0 && why !== 'tips' && !course.def.gentle) { s.ropes--; say('heart', s.ropes); if (s.ropes <= 0) { s.done = true; say('over'); } } }
  function lose(why) { woe(why); stumble(); s.falls++; s.lost = why === 'water' ? 1.15 : 0.95; s.how = why; s.lostAt = s.x; gain(-0.5); say(why); }
  /** Down a hole. The rope brings you back to the last good ground, while you have rope left. */
  function fallen(dt) {
    if (s.done) return;
    s.lost -= dt; s.t += dt; if (s.how === 'crash') { s.vx *= 1 - ease(5, dt); s.x += s.vx * dt; const g = course.gaps.find(q => q.lip > s.lostAt - 1); if (g) s.x = Math.min(s.x, g.lip - 0.5); s.y = land(s.x); } else if (s.how === 'fall') { s.vy -= G * dt; s.y += s.vy * dt; s.x += s.vx * dt * 0.25; } else { s.x += 3 * dt; s.y -= 2.2 * dt; }
    s.pitch -= dt * 1.4; if (st) s.storm += st.speed * 0.4 * dt; if (s.lost > 0) return;
    s.ropes--; say('heart', s.ropes); if (s.ropes <= 0) { s.lost = 0.0001; s.done = true; s.dead = true; say('over'); return; }
    let x = 0; for (const q of course.safe) if (q < s.lostAt - 24) x = q;
    s.lost = 0; s.x = x; s.y = land(x); s.vx = 21; s.vy = 21 * slope(x); s.ground = true; s.deck = null; s.pitch = Math.atan(slope(x)); s.th = 0.45; s.tv = 0; s.om = 0; s.snag = 0; caught = -1; s.scrub = s.surge = s.sway = s.sv = 0; s.load = 0; was = false; ledge = null; lightI = 0; if (st) s.storm = Math.min(s.storm, x - 45); if (s.chase && !s.chase.out) s.chase.x = Math.min(s.chase.x, x - 62);
    for (const q of course.thin) { q.crack = 0; q.broke = 0; } for (const b of course.ice) if (b.x > x) { b.broken = 0; } say('back');
  }

  /** The kite and its lines can catch on ice overhead. */
  function kiteIce(dt) {
    if (s.snag > 0) return; const kx = s.x + LINE * Math.cos(s.th), ky = s.y + HAND + LINE * Math.sin(s.th);
    for (const D of course.decks) {
      if (kx < D.x0 - 3 || s.x > D.x1 || s.deck === D) continue; const bottom = D.top(clamp(s.x, D.x0, D.x1)) - D.thick; if (s.y > bottom) continue;
      const inside = s.x > D.x0, kiteIn = kx > D.x0 && kx < D.x1, reach = (inside ? ky : kiteIn && ky < bottom + D.thick + 0.6 ? ky : -1e9) - bottom + 0.5;
      if (reach > 0) { if (reach < 2.4 || s.th < 0.5 || caught === D.run) { s.th = Math.max(-0.25, s.th - Math.min(0.1, reach * 0.1)); s.tv = Math.min(0, s.tv); } else { caught = D.run; s.snag = 1.2; s.snags++; woe('snag'); stumble(); s.vx *= 0.72; s.vy *= 0.72; gain(-0.25); say('snag'); return; } }
      if (inside && !D.passed && s.x > D.x1 - 1.5) { D.passed = 1; if (s.ground) { gain(0.06); s.over++; say('under'); } }
    }
  }
  function hitIce() {
    for (const b of course.ice) {
      if (b.broken || Math.abs(b.x - s.x) > 1.3) continue; const over = s.y - (land(b.x) + b.h);
      if (over > -0.15) { if (!b.clear) { b.clear = 1; if (over < 2.4) { gain(0.05); say('near'); } } continue; }
      b.broken = s.t; if (s.burst > 0 || s.loop > 0.1) { s.smashed++; gain(0.06); say('smash', b); } else if (over > -0.5 * b.h) { s.vx *= lerp(0.88, 0.7, clamp(-over / (0.5 * b.h), 0, 1)); stumble(); gain(-0.12); say('clip', b); } else { say('ice', b); crash('ice'); }
    }
  }
  function collect() {
    for (let i = 0; i < course.relics.length; i++) { const r = course.relics[i], dx = r.x - s.x, dy = r.y - s.y - 1.5; const q = dx * dx + dy * dy; if (q < r.near) r.near = q; if (!r.got && q < 12.5) { r.got = s.t; s.relics.push(i); gain(0.12); link(); s.events.push({ type: 'relic', x: r.x, y: r.y, v: i }); } }
    while (lightI < lights.length && lights[lightI].x < s.x - 6) lightI++;
    for (let i = lightI; i < lights.length && lights[i].x < s.x + 6; i++) { const l = lights[i]; if (l.got) continue; const dx = l.x - s.x, dy = l.y - s.y - 1.2; if (dx * dx + dy * dy < 13) { l.got = s.t; s.lights++; s.chain++; s.chainT = 1.6; gain(0.014); s.events.push({ type: 'light', x: l.x, y: l.y, v: s.chain }); } }
  }
  return s;
}
