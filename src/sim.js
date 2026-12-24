// The physics. No drawing, no sound, no screen: it can run on its own in a test.
import { clamp, lerp, ease, wrapAngle, TAU } from './util.js';
import { LINE } from './course.js';

export const DT = 1 / 120;
const G = 25;
export const IN_FLOW = 0.55;

// Kites. pull: thrust, lift: hang time, quick: how fast it answers, room: how wide the good wind feels.
export const KITES = {
  ember: { pull: 1, lift: 1, quick: 30, room: 1 },
  tern: { pull: 0.97, lift: 0.9, quick: 44, room: 1.12 },
  albatross: { pull: 0.95, lift: 1.28, quick: 22, room: 1 },
  gale: { pull: 1.13, lift: 0.95, quick: 30, room: 0.82 },
};

export function makeSim(course, opt = {}) {
  const K = KITES[opt.kite] || KITES.ember;
  const help = opt.help ?? 0.4;     // how much the kite leans into the wind by itself when you are close
  const { land, windA, windS } = course;
  const s = {
    course, t: 0, x: 0, y: land(0), vx: 13, vy: 0, ground: true, body: 0, dive: 0, crouch: 0, load: 0, held: 0,
    th: 0.5, om: 0, wind: 0.5, amp: 1, match: 1, pull: 0, flow: opt.flow ?? 0.15, peak: 0,
    pips: 1, loop: 0, loopDir: 1, burst: 0, air: 0, jumpX: 0, flip: 0, flipDir: 0, flipsNow: 0, down: 0,
    flowTime: 0, windTime: 0, lights: 0, chain: 0, chainT: 0, flips: 0, smashed: 0, hits: 0, falls: 0, tumbles: 0, silk: 0, longest: 0, top: 0,
    storm: -1e9, taken: 0, done: false, won: false, events: [], clear: 0,
  };
  const st = course.def.storm;
  if (st) s.storm = -st.head;
  let brim = false, wasHeld = false, late = 0, carried = false, ledgeFor = null, lightI = 0;
  const lights = course.lights;
  for (const l of lights) l.got = 0;
  for (const b of course.ice) b.broken = 0;
  const say = (type, v) => s.events.push({ type, x: s.x, y: s.y, v });
  const gain = d => { s.flow = clamp(s.flow + d, 0, 1); };

  s.step = (dt, c) => {
    s.t += dt;
    const { x } = s;
    // ---- wind and kite
    s.wind = windA(x); s.amp = windS(x);
    let want = c.kite == null ? 1.25 : c.kite;
    if (c.kite != null) { const d = s.wind - want; want += d * help * Math.exp(-((d / 0.38) ** 2)); }
    want = clamp(want, -0.05, 1.45);
    const q = c.kite == null ? 5 : K.quick;
    s.om += ((want - s.th) * q * q - s.om * 1.9 * q) * dt; s.th += s.om * dt;
    const off = Math.max(0, Math.abs(s.th - s.wind) - 0.06 * K.room);
    s.match = (c.kite == null ? 0.7 : 1) * (0.12 + 0.88 * Math.exp(-((off / (0.215 * K.room)) ** 2)));
    // ---- flow: grows in the wind, slips away slowly out of it
    if (s.match > 0.7) { gain(dt * (s.flow < 0.62 ? 0.034 * (1.3 - s.flow) : -0.05 * (s.flow - 0.62))); s.windTime += dt; s.pips = Math.min(3, s.pips + dt / 7); }
    else gain(-dt * 0.17 * (1 - s.match));
    if (s.flow > IN_FLOW) s.flowTime += dt;
    if (s.flow > 0.88 && !brim) { brim = true; say('full'); } else if (s.flow < 0.6) brim = false;
    s.peak = Math.max(s.peak, s.flow);
    s.chainT -= dt; if (s.chainT < 0) s.chain = 0;
    // ---- loop: a burst of pull
    if (c.loop && s.loop <= 0) {
      if (s.pips >= 1) { s.pips -= 1; s.loop = 0.55; s.loopDir = c.loop; s.burst = 0.42; say('loop'); } else say('noloop');
    }
    s.loop = Math.max(0, s.loop - dt); s.burst = Math.max(0, s.burst - dt);
    const F = 17.5 * K.pull * (1 + 0.75 * clamp(1 - s.vx / 24, 0, 1)) * s.match * s.amp * (0.96 + 0.32 * s.flow) * (s.down > 0 ? 0.4 : 1);
    const B = s.burst > 0 ? 34 : 0;
    s.pull = lerp(s.pull, F + B * 0.6, ease(14, dt));
    const fx = (F + B) * Math.cos(s.th), fy = (F + B) * Math.sin(s.th);
    // ---- the skis
    s.down = Math.max(0, s.down - dt);
    const hold = c.hold && s.down <= 0;
    if (s.ground) ride(dt, hold, fx, fy); else fly(dt, hold, fx, fy, c);
    wasHeld = hold;
    s.crouch = lerp(s.crouch, hold ? 1 : 0, ease(16, dt));
    collect(); hitIce();
    s.top = Math.max(s.top, Math.hypot(s.vx, s.vy));
    // ---- whatever is behind you
    if (st && !s.done) {
      const gapTo = s.x - s.storm;
      s.storm += (st.speed + s.t * (st.gain || 0) * (1 + s.t / 380) + clamp((gapTo - st.head) * 0.2, -2.5, 16)) * dt;
      s.taken = s.storm > s.x - 2 ? s.taken + dt : Math.max(0, s.taken - dt * 2);
      if (s.taken > 1.2) { s.done = true; say('caught'); }
    }
    if (s.x > course.len && !s.done) { s.done = true; s.won = true; say('home'); }
  };

  function ride(dt, hold, fx, fy) {
    const m = course.slope(s.x), a = Math.atan(m), ca = Math.cos(a), sa = Math.sin(a), pit = course.gapAt(s.x);
    let v = s.vx * ca + s.vy * sa;
    if (hold) s.held += dt; else s.held = 0;
    s.load = hold ? Math.min(1, s.load + dt * 2.4) : s.load;
    let mu = 1.5, k = 0.0222, g = 0.5;
    if (hold) { k *= 0.95; g = sa < 0 ? 0.85 : 0.6; mu += sa > -0.03 ? 1.2 : 0; }
    if (course.within(course.powder, s.x)) mu += lerp(9, 1.6, clamp((s.match - 0.3) / 0.45, 0, 1));
    else if (course.within(course.glaze, s.x)) { mu = 0.2; k *= 0.86; }
    if (s.down > 0) mu += 8;
    v += (fx * ca + fy * sa - G * sa * g - mu - k * v * Math.abs(v)) * dt;
    if (s.done) v -= 8 * dt;
    v = Math.max(v, s.done ? 0 : pit ? 9 : 5);  // in a chasm the kite hauls you up the ledges
    if (!pit) ledgeFor = null;
    let vx = v * ca, vy = v * sa;
    const nx = s.x + vx * dt, h = land(nx), m2 = course.slope(nx);
    let up = false;
    if (wasHeld && !hold && s.down <= 0) { vy = pop(vy, fy); up = true; }
    else {
      // Leave the snow when it falls away faster than you do.
      const stick = (hold ? G * 1.5 : G) - Math.min(fy * 0.4, G * 0.4), away = vy - stick * dt - m2 * vx;
      if (away > (hold ? 3.4 : 1.1) && !pit) { up = true; late = 0.2; carried = hold; }
      else if (pit && m2 < -2) up = true;
    }
    s.vx = vx; s.vy = vy; s.x = nx;
    if (up) { s.ground = false; s.air = 0; s.jumpX = nx; s.flip = 0; s.flipsNow = 0; s.y = Math.max(s.y + vy * dt, h) + 0.02; s.dive = 0; if (!hold) s.load = 0; } else s.y = h;
    s.body = lerp(s.body, a, ease(20, dt));
  }

  function pop(vy, fy) {
    const lip = course.lips.find(l => Math.abs(l.x - s.x + 2) < (l.kind === 'roll' ? 9 : 7)), good = !!lip && s.load > 0.35;
    const v = Math.max(vy, vy * 0.5) + 3.4 + 3.2 * s.load + (good ? 1.2 : 0) + Math.min(1.2, fy * 0.05);
    if (good) { gain(0.05); say('pop', 2); } else say('pop', s.load > 0.4 ? 1 : 0);
    s.load = 0; late = 0;
    return v;
  }

  function fly(dt, hold, fx, fy, c) {
    s.air += dt; late -= dt;
    // Letting go a moment after the edge still counts as a jump.
    if (wasHeld && !hold && carried) { if (late > 0) s.vy = pop(s.vy, fy); carried = false; s.load = 0; }
    if (!wasHeld && hold) carried = false;
    const diving = hold && (!carried || s.air > 0.45);
    s.dive = lerp(s.dive, diving ? 1 : 0, ease(12, dt));
    const lift = Math.min(fy * 0.72 * K.lift, (s.burst > 0 ? 1.5 : 0.32) * G * K.lift) * (1 - 0.8 * s.dive);
    s.vx += (fx * 0.55 - 0.0135 * s.vx * s.vx) * dt;
    s.vy += (lift - G * (1 + 0.8 * s.dive)) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    // A swipe turns one whole flip.
    if (c.flip && s.flip <= 0 && s.air > 0.06) { s.flip = 0.0001; s.flipDir = c.flip; say('flip'); }
    if (s.flip > 0) { s.flip += dt / 0.62; if (s.flip >= 1) { s.flip = 0; s.flipsNow++; } }
    const aim = Math.atan(lerp(s.vy / Math.max(8, s.vx) * 0.6, course.slope(s.x + s.vx * 0.15), clamp(1 - (s.y - land(s.x)) / 7, 0, 1)));
    s.body += wrapAngle(clamp(aim, -0.7, 0.7) - s.body) * ease(7, dt);
    const h = land(s.x);
    if (s.y <= h) touch(h);
  }

  function touch(h) {
    const a = Math.atan(course.slope(s.x)), ca = Math.cos(a), sa = Math.sin(a), pit = course.gapAt(s.x);
    const hit = Math.max(0, s.vx * sa - s.vy * ca), far = s.x - s.jumpX;
    let v = s.vx * ca + s.vy * sa;
    s.y = h; s.ground = true; s.load = 0; s.held = 0;
    if (s.air > 0.5) s.longest = Math.max(s.longest, far);
    if (pit && ledgeFor !== pit) {
      // Short of the good landing. The lower the ledge, the longer the climb.
      ledgeFor = pit; s.falls++;
      const above = pit.shelves.filter(q => q - 2.6 > s.x).length + (s.x > pit.far - 4.6 ? 0 : 1);
      v = Math.max(9, v * (0.86 - 0.13 * above)); gain(-0.05 - 0.06 * above);
      say('ledge', above);
    } else if (s.flip > 0.12 && s.flip < 0.8) {
      s.tumbles++; s.down = 0.7; v *= 0.55; gain(-0.22); say('tumble', hit);
    } else {
      if (s.flipsNow || s.flip >= 0.8) { const n = s.flipsNow + (s.flip >= 0.8 ? 1 : 0); s.flips += n; gain(0.05 * n); s.pips = Math.min(3, s.pips + n * 0.7); v += 1.5 * n; say('flipped', n); }
      if (hit > 23) { v *= 0.84; gain(-0.07); say('heavy', hit); }
      else if (s.air > 0.45 && (hit < 8 || (hit < 15.5 && course.slope(s.x) < -0.1))) { s.silk++; gain(0.07); v += 1.8; say('silk', hit); }
      else say('land', hit);
    }
    s.flip = 0; s.flipsNow = 0; s.dive = 0;
    v = Math.max(5, v); s.vx = v * ca; s.vy = v * sa;
  }

  function collect() {
    const kx = s.x + LINE * Math.cos(s.th), ky = s.y + 1.7 + LINE * Math.sin(s.th);
    while (lightI < lights.length && lights[lightI].x < s.x - 6) lightI++;
    for (let i = lightI; i < lights.length && lights[i].x < s.x + LINE + 6; i++) {
      const l = lights[i]; if (l.got) continue;
      const dx = l.x - (l.kite ? kx : s.x), dy = l.y - (l.kite ? ky : s.y + 1.2);
      if (dx * dx + dy * dy < (l.kite ? 9.5 : 12)) { l.got = s.t; s.lights++; s.chain++; s.chainT = 1.6; gain(0.009); s.events.push({ type: 'light', x: l.x, y: l.y, v: s.chain }); }
    }
  }

  function hitIce() {
    for (const b of course.ice) {
      if (b.broken || Math.abs(b.x - s.x) > 1.3) continue;
      const top = land(b.x) + b.h, over = s.y - top;
      if (over > -0.15) { if (!b.clear) { b.clear = 1; s.clear++; } continue; }
      b.broken = s.t;
      if (s.burst > 0 || s.loop > 0.1) { s.smashed++; gain(0.05); s.vx += 2; say('smash', b); }
      else if (over > -1.1) { s.vx *= 0.88; gain(-0.06); say('clip', b); }
      else { s.hits++; s.vx *= 0.62; s.vy *= 0.6; gain(-0.18); s.down = 0.25; say('crash', b); }
    }
  }
  return s;
}

/** Plays the course: keeps the kite in the wind, jumps at the lips. skill 1 is near perfect. */
export function makeBot(sim, skill = 1) {
  const c = { kite: 0.5, hold: false, loop: 0, flip: 0 }, { course } = sim;
  let pressed = 0, miss = -1;
  return dt => {
    c.loop = 0; c.flip = 0;
    const lead = course.windA(sim.x + sim.vx * 0.06);
    const wob = (1 - skill) * 0.5 * Math.sin(sim.t * 1.3) + (1 - skill) * 0.25 * Math.sin(sim.t * 3.1);
    c.kite = lerp(c.kite, lead + wob, ease(6 + skill * 14, dt));
    const v = sim.vx, i = course.lips.findIndex(l => l.x > sim.x - 1), next = course.lips[i], d = next ? next.x - sim.x : 999;
    if (i !== miss && next) { miss = i; pressed = (Math.sin(i * 12.9 + skill * 78) * 0.5 + 0.5) < skill ? 0 : 1; }
    if (sim.ground) {
      if (d < v * 0.6 + 2 && !pressed) c.hold = d > v * 0.045 + 0.4;
      else c.hold = d > v * 0.6 + 2 && course.slope(sim.x) < -0.12 && course.slope(sim.x + v * 0.3) < -0.05 && skill > 0.5;
    } else {
      const gap = course.gapAt(sim.x) || course.gapAt(sim.x + v * 0.7), h = sim.y - course.land(sim.x);
      const ice = course.ice.some(b => b.x > sim.x - 2 && b.x < sim.x + v * 0.6);
      c.hold = !gap && !ice && skill > 0.5 && sim.air > 0.4 && sim.vy < 3 && h > 1.5 && course.slope(sim.x + v * 0.35) < -0.1;
      if (skill > 0.8 && sim.vy > 7 && sim.air < 0.2 && sim.air > 0.07 && next && Math.floor(sim.jumpX) % 3 === 0) c.flip = -1;
      if (gap && sim.pips >= 1 && sim.vy < -4 && gap.far - sim.x > 12 && skill > 0.6) c.loop = 1;
    }
    return c;
  };
}

/** Places lights along the path a good run really takes through the jumps. */
export function strewLights(course) {
  const sim = makeSim(course, { flow: 0.4 }), bot = makeBot(sim, 0.97), arcs = course.arcs;
  const found = [];
  let last = -99, n = 0;
  while (!sim.done && n++ < 120 * 900) {
    sim.step(DT, bot(DT)); sim.events.length = 0;
    if (!sim.ground && sim.x - last > 4.6 && sim.air > 0.12 && sim.y - course.land(sim.x) > 1.5 && arcs.some(a => sim.x > a[0] && sim.x < a[1])) {
      last = sim.x; found.push({ x: sim.x, y: sim.y + 1.2, kite: false, got: 0 });
    }
  }
  course.par = sim.t;
  course.lights = course.lights.concat(found).sort((a, b) => a.x - b.x);
  for (const l of course.lights) l.got = 0;
  for (const b of course.ice) { b.broken = 0; b.clear = 0; }
  return course;
}
