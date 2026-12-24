// The physics. No drawing, no sound, no screen: it can run on its own in a test.
//
// One idea runs through it: the kite low pulls you along, the kite high holds you up.
// Lift grows with speed and costs speed, so height is something you save up for.
import { clamp, lerp, ease, wrapAngle, TAU } from './util.js';
import { LINE, HAND } from './course.js';

export const DT = 1 / 120, KITE_LO = 0.12, KITE_HI = 1.38, IN_FLOW = 0.5, ROPES = 3;
const G = 25;

// pull: thrust, lift: float, quick: how fast it answers.
export const KITES = {
  ember: { pull: 1, lift: 1, quick: 26 },
  tern: { pull: 1.02, lift: 0.9, quick: 40 },
  albatross: { pull: 0.93, lift: 1.16, quick: 19 },
  gale: { pull: 1.12, lift: 0.93, quick: 26 },
};

/** Upward pull in m/s² with the kite at angle `a` and moving at `v`. */
export const liftAt = (a, v, k = 1) => Math.min(0.8 * G, 1.08 * G * Math.pow(Math.sin(clamp(a, 0, 1.5)), 1.5) * Math.pow(Math.max(0, v) / 30, 1.25)) * k;
/** Forward pull. */
export const thrustAt = (a, v, k = 1) => 15.5 * k * Math.cos(a) * (1 + 0.7 * clamp(1 - v / 22, 0, 1));

/** Where a flight comes down if the kite stays at `a`. Used for the dotted path, the landing help and the bots. */
export function flight(course, x, y, vx, vy, a, K = KITES.ember, out = null, max = 6, dt = 1 / 24) {
  let t = 0, py = y;
  while (t < max) {
    const v = Math.hypot(vx, vy), L = liftAt(a, vx, K.lift);
    vx += (thrustAt(a, v, K.pull) * 0.55 - 0.0085 * vx * vx - 0.2 * L) * dt; vy += (L - G - 0.05 * vy) * dt; py = y; x += vx * dt; y += vy * dt; t += dt;
    if (out) out.push(x, y);
    const d = course.deckAt(x);
    if (d && py >= d.top(x) - 0.8 && y <= d.top(x)) return { x, y: d.top(x), vx, vy, t, slope: d.m, deck: d, hit: hitSpeed(vx, vy, d.m) };
    const h = course.land(x);
    if (y <= h) { const m = course.slope(x), g = course.gapAt(x); return { x, y: h, vx, vy, t, slope: m, lost: !!g && (x < g.wall || y < h - 2.2), ledge: !!g, hit: hitSpeed(vx, vy, m) }; }
    if (y < course.even(x) - 26) return { x, y, vx, vy, t, slope: 0, lost: true, hit: 0 };
  }
  return { x, y, vx, vy, t, slope: 0, hit: 0, far: true };
}
const hitSpeed = (vx, vy, m) => { const q = Math.sqrt(1 + m * m); return Math.max(0, (vx * m - vy) / q); };

export function makeSim(course, opt = {}) {
  const K = KITES[opt.kite] || KITES.ember, help = opt.help ?? 2.2, { land, slope } = course;
  const s = {
    course, K, t: 0, x: 0, y: land(0), vx: 15, vy: 0, ground: true, deck: null, pitch: 0, om: 0, lean: 0, crouch: 0, load: 0,
    th: 0.45, tv: 0, lift: 0, pull: 0, air: 0, jumpX: 0, turned: 0, burst: 0, loop: 0, loopDir: 1, cool: 0, snag: 0, down: 0,
    flow: opt.flow ?? 0.12, flowTime: 0, lights: 0, chain: 0, chainT: 0, flips: 0, clean: 0, crashes: 0, falls: 0, ledges: 0, smashed: 0, snags: 0, over: 0, longest: 0, top: 0, topAir: 0,
    ropes: opt.ropes ?? ROPES, lost: 0, storm: -1e9, taken: 0, done: false, won: false, events: [], aim: null,
  };
  const st = course.def.storm; if (st) s.storm = -st.head;
  let was = false, late = 0, brim = false, tuckT = 0, lightI = 0, ledge = null, aimT = 0, restI = 0;
  const lights = course.lights, edges = course.lips.filter(l => l.kind !== 'roll' && l.kind !== 'hill' && !l.flat).map(l => l.x);
  for (const l of lights) l.got = 0; for (const b of course.ice) { b.broken = 0; b.clear = 0; } for (const q of course.thin) { q.crack = 0; q.broke = 0; } for (const d of course.decks) d.passed = 0;
  const say = (type, v) => s.events.push({ type, x: s.x, y: s.y, v }), gain = d => { s.flow = clamp(s.flow + d, 0, 1); };
  const speed = () => Math.hypot(s.vx, s.vy);

  s.step = (dt, c) => {
    if (s.lost > 0) return fallen(dt);
    s.t += dt;
    // ---- kite: goes where the thumb puts it
    const want = clamp(c.kite == null ? 0.75 : c.kite, KITE_LO, KITE_HI), q = c.kite == null ? 4 : K.quick;
    s.snag = Math.max(0, s.snag - dt);
    s.tv += ((want - s.th) * q * q - s.tv * 1.9 * q) * dt; s.th += s.tv * dt;
    s.cool = Math.max(0, s.cool - dt); s.loop = Math.max(0, s.loop - dt); s.burst = Math.max(0, s.burst - dt);
    if (c.loop && s.loop <= 0) { if (s.cool <= 0) { s.cool = 5; s.loop = 0.55; s.loopDir = c.loop; s.burst = 0.45; say('loop'); } else say('noloop'); }
    const v = speed(), live = s.snag > 0 ? 0.08 : 1;
    // The wind itself is only a light touch: it breathes a little, and rises where the ground does.
    const breath = 1 + 0.05 * Math.sin(s.x / 37) + 0.04 * Math.sin(s.x / 13 + 2), ridge = 1 + 0.12 * clamp((course.even(s.x + 14) - course.even(s.x - 6)) / 8, -0.5, 1);
    s.lift = (liftAt(s.th, s.vx, K.lift) * ridge + (s.burst > 0 ? 16 : 0)) * live;
    const pull = (thrustAt(s.th, v, K.pull) * breath * (0.94 + 0.2 * s.flow) + (s.burst > 0 ? 22 : 0)) * live * (s.down > 0 ? 0.4 : 1);
    s.pull = lerp(s.pull, pull, ease(14, dt));
    // ---- skis
    s.down = Math.max(0, s.down - dt); const hold = c.hold && s.down <= 0; s.lean = lerp(s.lean, hold ? c.lean || 0 : 0, ease(16, dt)); s.crouch = lerp(s.crouch, hold ? 1 : 0, ease(16, dt));
    if (s.ground) ride(dt, hold, pull); else fly(dt, hold, pull);
    was = hold; kiteIce(dt); if (!s.lost) { hitIce(); collect(); }
    // ---- flow comes from riding well: speed, clean landings, lights
    gain(dt * (v > 27 ? 0.02 : v < 17 ? -0.05 : -0.008) - dt * 0.012 * s.flow);
    if (s.flow > 0.88 && !brim) { brim = true; say('full'); if (s.ropes < ROPES) { s.ropes++; say('rope'); } } else if (s.flow < 0.6) brim = false;
    if (s.flow > IN_FLOW) s.flowTime += dt; s.chainT -= dt; if (s.chainT < 0) s.chain = 0; s.top = Math.max(s.top, v);
    while (restI < course.rests.length && s.x > course.rests[restI][0] + 20) { restI++; if (s.ropes < ROPES) { s.ropes++; say('rope'); } }
    if (st && !s.done) { const d = s.x - s.storm; s.storm += (st.speed + s.t * (st.gain || 0) * (1 + s.t / 380) + clamp((d - st.head) * 0.2, -2, 16)) * dt; s.taken = s.storm > s.x - 2 ? s.taken + dt : Math.max(0, s.taken - dt * 2); if (s.taken > 1.2) { s.done = true; say('caught'); } }
    if (s.x > course.len && !s.done) { s.done = true; s.won = true; say('home'); }
  };

  function ride(dt, hold, pull) {
    const D = s.deck, m = D ? D.m : slope(s.x), a = Math.atan(m), ca = Math.cos(a), sa = Math.sin(a), pit = !D && course.gapAt(s.x);
    let v = s.vx * ca + s.vy * sa; const fwd = Math.max(0, s.lean), back = Math.max(0, -s.lean), light = clamp(s.lift / G, 0, 0.9);
    let mu = 1.5 * (1 - light), k = 0.0215, g = 0.55;
    const deep = !D && course.within(course.powder, s.x), slick = !D && course.within(course.glaze, s.x);
    // Forward is a tuck: less drag, more from the slope. Back digs the edges in: it slows you and winds up the jump.
    k *= 1 - 0.3 * fwd; g += sa < 0 ? 0.4 * fwd : 0.1 * fwd; mu += back * (slick ? 1.5 : 8) + (hold ? 0.5 : 0);
    if (deep) { mu += 7.5 * (1 - light) * (1 - 0.6 * back); tuckT = fwd > 0.4 ? tuckT + dt : 0; if (tuckT > 0.45) { tuckT = 0; crash('tips'); return; } } else tuckT = 0;
    if (slick) { mu *= 0.15; k *= 0.84; }
    if (s.down > 0) mu += 8;
    s.load = hold ? Math.min(1 + 0.5 * back, s.load + dt * (2 + 1.6 * back)) : s.load;
    v += (pull * Math.cos(a) - G * sa * g - mu - k * v * Math.abs(v)) * dt; if (s.done) v -= 9 * dt;
    v = Math.max(v, s.done ? 0 : pit ? 9 : 6); if (!pit) ledge = null;
    const vx = v * ca; let vy = v * sa; const nx = s.x + vx * dt; let h, m2;
    if (D && nx >= D.x1) { s.deck = null; launch(nx, D.top(D.x1), vx, vy, true); return; }
    if (D) { h = D.top(nx); m2 = D.m; } else { h = land(nx); m2 = slope(nx); }
    if (was && !hold && s.down <= 0 && !s.done) { launch(nx, h, ...pop(vx, vy), false); return; }
    // A cut edge always throws you, holding or not.
    if (!D && v > 10 && edges.some(l => l > s.x && l <= nx)) { launch(nx, s.y + vy * dt, vx, vy, true); return; }
    // Leave the snow when it falls away faster than you do. Lift makes that easy, weight makes it hard.
    const away = vy - (G - s.lift) * (hold ? 1.4 : 1) * dt - m2 * vx;
    if (away > (hold ? 3.2 : 0.9) || h < s.y - 3) { launch(nx, s.y + vy * dt, vx, vy, true); return; }
    s.vx = vx; s.vy = vy; s.x = nx; s.y = h; s.pitch = lerp(s.pitch, a, ease(20, dt)); s.om = 0;
    // thin ice: weight times time
    if (!D) for (const q of course.thin) if (nx > q.x0 && nx < q.x1) { q.crack += dt * 24.5 / (q.x1 - q.x0) * (1.05 - 0.95 * clamp(light / 0.6, 0, 1)) * (hold ? 1.15 : 1); q.at = nx; if (q.crack > 1) { q.broke = nx; lose('water'); } }
  }
  function launch(x, y, vx, vy, rolled) { s.ground = false; s.air = 0; s.jumpX = s.x; s.x = x; s.y = y + 0.02; s.vx = vx; s.vy = vy; s.turned = 0; late = rolled && was ? 0.12 : 0; if (!rolled) s.load = 0; }
  /** Letting go: straight up for height, or forward for distance. */
  function pop(vx, vy) {
    const L = s.load, fwd = Math.max(0, s.lean), near = course.lips.some(l => l.x - s.x > -5 && l.x - s.x < 7), good = near && L > 0.4;
    s.om = 0.5 - s.lean * 0.9; say('pop', good ? 2 : L > 0.4 ? 1 : 0); if (good) gain(0.02);
    return [vx + 2.6 * fwd * Math.min(1, L), Math.max(vy, vy * 0.5) + (2.6 + 5.4 * L + (good ? 1 : 0)) * (1 - 0.4 * fwd)];
  }

  function fly(dt, hold, pull) {
    s.air += dt; if (late > 0) late = Math.max(-1, late - dt);
    // Let go just after the edge and it still counts. Hold on too long and you go anyway, with less spring.
    if (late !== 0 && (late <= 0 || was && !hold)) { const near = s.load > 0.3 && course.lips.some(l => l.kind !== 'roll' && l.kind !== 'hill' && Math.abs(l.x - s.jumpX) < 4); if (late > 0 || near) { const y0 = s.vy, x0 = s.vx, q = late > 0 ? 1 : 0.75; [s.vx, s.vy] = pop(s.vx, s.vy); s.vx = lerp(x0, s.vx, q); s.vy = lerp(y0, s.vy, q); } late = 0; s.load = 0; }
    s.vx += (pull * 0.55 - 0.0085 * s.vx * s.vx - 0.2 * s.lift) * dt; if (s.done) s.vx = Math.max(4, s.vx - 6 * dt);
    s.vy += (s.lift - G - 0.05 * s.vy) * dt; const py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
    // ---- where will this come down?
    if ((aimT -= dt) <= 0) { aimT = 0.05; s.aim = flight(course, s.x, s.y, s.vx, s.vy, s.th, K); }
    // ---- the left thumb turns you; left alone, you slowly come round to the slope
    const goal = s.aim ? Math.atan(s.aim.slope) : 0, off = wrapAngle(goal - s.pitch), turn = hold ? -c0(s.lean) * (0.35 + 0.65 * Math.abs(s.lean)) * 6 : 0;
    s.om = lerp(s.om, turn, ease(hold ? 12 : 2.6, dt)); if (!hold || Math.abs(s.lean) < 0.2) s.pitch += off * ease(help * (s.aim && s.aim.t < 0.9 ? 1.6 : 0.6), dt);
    s.pitch += s.om * dt; s.turned += s.om * dt;
    const D = course.deckAt(s.x);
    if (D) {
      const top = D.top(s.x), bottom = top - D.thick;
      if (py >= top - 1.4 && s.y <= top && s.vy < 4) { s.y = top; touch(D, D.m); return; }
      if (s.y + 2.6 > bottom && s.y < top - 1.4) { if (s.x < D.x0 + 1.6 && s.y > bottom - 1) { s.vx *= 0.55; s.vy = Math.min(s.vy, -3); s.x = D.x0 - 0.2; say('clip', { x: s.x, h: 3, y: s.y }); gain(-0.15); } else { s.y = Math.min(s.y, bottom - 2.6); s.vy = Math.min(s.vy, -1); } }
    }
    const g = course.gapAt(s.x), h = land(s.x);
    if (g && s.x >= g.wall && s.y < h - 2.4) { s.x = g.wall - 0.4; s.vx = 0; return lose('fall'); }
    if (g && s.y < Math.min(g.top, g.y) - 15) return lose('fall');
    if (s.y <= h) { s.y = h; touch(null, slope(s.x), g); }
  }
  const c0 = v => (Math.abs(v) < 0.16 ? 0 : v);

  function touch(D, m, g) {
    const a = Math.atan(m), ca = Math.cos(a), sa = Math.sin(a), hit = hitSpeed(s.vx, s.vy, m) * (was ? 0.86 : 1), off = Math.abs(wrapAngle(a - s.pitch)), far = s.x - s.jumpX, air = s.air;
    let v = s.vx * ca + s.vy * sa; s.ground = true; s.deck = D; s.load = 0; s.aim = null; if (air > 0.5) { s.longest = Math.max(s.longest, far); s.topAir = Math.max(s.topAir, air); }
    const n = Math.floor((Math.abs(s.turned) + 0.9) / TAU), put = q => { v = Math.max(6, q); s.vx = v * ca; s.vy = v * sa; };
    if (air > 0.35 && (off > 1.2 || hit > 28)) { put(v); return crash(off > 1.2 ? 'tumble' : 'hard'); }
    if (g && ledge !== g) { ledge = g; s.ledges++; const deep = g.shelves.length - 1 - g.shelves.filter(q => q <= s.x + 0.1).length + 1; put(Math.max(9, v * (0.72 - 0.12 * deep))); gain(-0.12 - 0.08 * deep); say('ledge', deep); return; }
    if (n) { s.flips += n; gain(0.09 * n); v += 1.5 * n; s.cool = 0; say('flipped', n); }
    if (air < 0.35) { put(v); return; }
    if (off > 0.68) { put(v * 0.8); gain(-0.08); say('sloppy', hit); }
    else if (off < 0.3 && (hit < 9 || hit < 16.5 && m < -0.08)) { s.clean++; s.cool = Math.max(0, s.cool - 2.5); gain(D ? 0.16 : 0.12); put(v + 2); say('silk', hit); }
    else { put(hit > 20 ? v * 0.86 : v); if (hit > 20) gain(-0.05); say(hit > 20 ? 'heavy' : 'land', hit); }
  }

  function crash(why) { s.crashes++; s.down = 0.9; s.load = 0; const v = Math.max(7, speed() * 0.42), k = v / Math.max(1, speed()); s.vx *= k; s.vy *= k; gain(-0.4); say('crash', why); if (s.ropes > 0 && why !== 'tips') { s.ropes--; if (s.ropes <= 0) { s.done = true; say('over'); } } }
  function lose(why) { s.falls++; s.lost = why === 'water' ? 1.15 : 0.95; s.how = why; s.lostAt = s.x; gain(-0.5); say(why); }
  /** Down a hole. The rope brings you back to the last good ground, while you have rope left. */
  function fallen(dt) {
    if (s.done) return;
    s.lost -= dt; s.t += dt; if (s.how === 'fall') { s.vy -= G * dt; s.y += s.vy * dt; s.x += s.vx * dt * 0.25; } else { s.x += 3 * dt; s.y -= 2.2 * dt; }
    s.pitch -= dt * 1.4; if (st) s.storm += st.speed * 0.4 * dt; if (s.lost > 0) return;
    s.ropes--; if (s.ropes <= 0) { s.lost = 0.0001; s.done = true; s.dead = true; say('over'); return; }
    let x = 0; for (const q of course.safe) if (q < s.lostAt - 24) x = q;
    s.lost = 0; s.x = x; s.y = land(x); s.vx = 21; s.vy = 21 * slope(x); s.ground = true; s.deck = null; s.pitch = Math.atan(slope(x)); s.th = 0.45; s.tv = 0; s.om = 0; s.snag = 0; s.load = 0; was = false; ledge = null; lightI = 0; if (st) s.storm = Math.min(s.storm, x - 45);
    for (const q of course.thin) { q.crack = 0; q.broke = 0; } for (const b of course.ice) if (b.x > x) { b.broken = 0; } say('back');
  }

  /** The kite and its lines can catch on ice overhead. */
  function kiteIce(dt) {
    if (s.snag > 0) return; const kx = s.x + LINE * Math.cos(s.th), ky = s.y + HAND + LINE * Math.sin(s.th);
    for (const D of course.decks) {
      if (kx < D.x0 - 3 || s.x > D.x1 || s.deck === D) continue; const bottom = D.top(clamp(s.x, D.x0, D.x1)) - D.thick; if (s.y > bottom) continue;
      const inside = s.x > D.x0, kiteIn = kx > D.x0 && kx < D.x1, reach = (inside ? ky : kiteIn && ky < bottom + D.thick + 0.6 ? ky : -1e9) - bottom + 0.5;
      if (reach > 0) { if (reach < 2.4 || s.th < 0.5) { s.th = Math.max(-0.25, s.th - Math.min(0.1, reach * 0.1)); s.tv = Math.min(0, s.tv); } else { s.snag = 1.2; s.snags++; s.vx *= 0.72; s.vy *= 0.72; gain(-0.25); say('snag'); return; } }
      if (inside && !D.passed && s.x > D.x1 - 1.5) { D.passed = 1; if (s.ground) { gain(0.06); s.over++; say('under'); } }
    }
  }
  function hitIce() {
    for (const b of course.ice) {
      if (b.broken || Math.abs(b.x - s.x) > 1.3) continue; const over = s.y - (land(b.x) + b.h);
      if (over > -0.15) { if (!b.clear) { b.clear = 1; if (over < 2.4) { gain(0.05); say('near'); } } continue; }
      b.broken = s.t; if (s.burst > 0 || s.loop > 0.1) { s.smashed++; gain(0.06); s.vx += 2; say('smash', b); } else if (over > -1.1) { s.vx *= 0.8; gain(-0.12); say('clip', b); } else { say('ice', b); crash('ice'); }
    }
  }
  function collect() {
    while (lightI < lights.length && lights[lightI].x < s.x - 6) lightI++;
    for (let i = lightI; i < lights.length && lights[i].x < s.x + 6; i++) { const l = lights[i]; if (l.got) continue; const dx = l.x - s.x, dy = l.y - s.y - 1.2; if (dx * dx + dy * dy < 13) { l.got = s.t; s.lights++; s.chain++; s.chainT = 1.6; gain(0.014); s.events.push({ type: 'light', x: l.x, y: l.y, v: s.chain }); } }
  }
  return s;
}
