// Riders that aren't you: one for the title screen, one that lays out the lights,
// and imperfect ones that tell us how hard a crossing is.
import { clamp, lerp, ease, rng, wrapAngle } from './util.js';
import { flight, makeSim, DT } from './sim.js';

const PERFECT = { lag: 0, wob: 0, time: 0, miss: 0, blur: 0 };

export function makeBot(sim, p = PERFECT, seed = 1) {
  const { course } = sim, R = rng(seed), g = () => (R() + R() + R() - 1.5) * 1.15, c = { kite: 0.4, hold: false, lean: 0, flip: 0, loop: 0 }, queue = [];
  let n = 0, wantTh = 0.3, tuck = false, lipN = null, start = 0.6, rel = 0.05, skip = false, over = true, wob = 0, wobTo = 0, last = 0.3, flips = false, sleepy = 0;
  const every = p.slow ? 14 : 8;                              // decide fifteen times a second
  const TH = [0.15, 0.45, 0.75, 1, 1.28];

  function decide() {
    const v = Math.max(8, sim.vx), x = sim.x, out = { th: 0.18, hold: false, lean: 0, loop: 0 };
    const deck = course.decks.find(d => d.x1 > x && d.x0 < x + 70), below = deck && sim.deck !== deck && sim.y < deck.top(Math.max(x, deck.x0)) - deck.thick;
    if (sim.ground) {
      const lip = course.lips.find(l => l.x > x - 1), d = lip ? lip.x - x : 999, s = course.slope(x);
      if (lip && lip !== lipN) { lipN = lip; start = 0.6 + g() * p.time * 2; rel = 0.05 + g() * p.time; skip = R() < p.miss || (lip.kind === 'roll' && R() < 0.4); over = R() < 0.6; }
      const big = lip && (lip.kind === 'deck' ? over : lip.kind === 'hill' || lip.size === 'M' || lip.size === 'L' || lip.size === 'XL' || lip.flat);
      if (course.within(course.powder, x + 2)) out.th = 0.85;
      for (const q of course.thin) if (x > q.x0 - 6 && x < q.x1) out.th = v > 28 - q.crack * 8 ? 0.15 : 1.15;
      if (lip && !skip && d < v * start + 2 && !(lip.kind === 'deck' && !over) && !(lip.kind === 'drop')) { out.hold = d > v * rel + 0.4; out.lean = lip.size === 'L' || lip.size === 'XL' || lip.flat ? (d < v * 0.45 ? -0.8 : 0) : 0; if (d < v * 0.2 && big) out.th = lip.size === 'M' ? 0.7 : 0.95; }
      else { if (!tuck && s < -0.13 && course.slope(x + v * 0.8) < -0.1 && d > v * 2) tuck = true; if (tuck && (course.slope(x + v * 0.12) > -0.07 || d < v)) tuck = false; if (tuck && !course.within(course.powder, x + 10)) { out.hold = true; out.lean = 0.9; } }
      if (below && deck.x0 - x < 50) out.th = 0.15;
    } else {
      let best = -1e9, plan = null;
      for (const a of TH) {
        if (below && deck.x0 - x < 44 && a > 0.4) continue;
        const f = flight(course, x, sim.y, sim.vx, sim.vy, a, sim.K, null, 6, p.slow ? 1 / 15 : 1 / 24);
        let q = f.lost ? -120 : f.ledge ? -35 : 0; q += f.deck ? 10 : 0; q -= Math.max(0, f.hit - 14) * 1.6; q += f.slope < -0.08 ? 6 : f.slope > 0.05 ? -5 : 0; q += (f.x - x) * 0.05 + f.vx * 0.35;
        for (const b of course.ice) if (!b.broken && Math.abs(b.x - f.x) < 6) q -= 25; q += (a === wantTh ? 2.5 : 0) + g() * p.blur;
        if (q > best) { best = q; wantTh = a; plan = f; }
      }
      out.th = wantTh; if (!plan) plan = sim.aim; if (plan?.lost && sim.cool <= 0) out.loop = 1;
      if (flips && sim.air < 0.1) flips = false; if (p.flip && sim.air < 0.15 && sim.vy > 8 && plan?.t > 2 && !flips && R() < 0.2) flips = true;
      if (plan) { const err = flips && sim.turned < 5.2 ? -1 : wrapAngle(sim.pitch + sim.om * (p.lag + 0.08) - Math.atan(plan.slope)); if (Math.abs(err) > 0.16 + p.lag * 0.4) { out.hold = true; out.lean = clamp(err * 1.9, -1, 1); if (Math.abs(out.lean) < 0.3) out.lean = 0.3 * Math.sign(err); } }
    }
    return out;
  }
  return dt => {
    c.loop = 0; if (n++ % every === 0) { if (n % 16 === 1) wobTo = wobTo * 0.8 + g() * p.wob; queue.push([sim.t + p.lag, decide()]); }
    wob += (wobTo - wob) * 0.05;
    while (queue.length && queue[0][0] <= sim.t) { const o = queue.shift()[1]; last = o.th; c.hold = o.hold; c.lean = o.lean; if (o.loop) c.loop = 1; }
    if (queue.length > 40) queue.length = 0;
    c.kite = lerp(c.kite, last + wob, ease(p.lag ? 9 : 16, dt)); return c;
  };
}

/** Places lights on the path a good run really takes: through the jumps, and along the bridges. */
export function strewLights(course) {
  const sim = makeSim(course, { flow: 0.4, ropes: 99 }), bot = makeBot(sim, { ...PERFECT, slow: true }), found = []; let last = -99, n = 0;
  while (!sim.done && n++ < 120 * 900) {
    sim.step(DT, bot(DT)); sim.events.length = 0;
    if (sim.lost) { while (found.length && found[found.length - 1].x > sim.lostAt - 90) found.pop(); }
    if (!sim.ground && !sim.lost && sim.x - last > 4.8 && sim.air > 0.12 && sim.y - course.land(sim.x) > 1.5 && course.arcs.some(a => sim.x > a[0] && sim.x < a[1])) { last = sim.x; found.push({ x: sim.x, y: sim.y + 1.2 }); }
  }
  course.par = sim.t; course.botFalls = sim.falls;
  for (const d of course.decks) if (d.lights) for (let x = d.lights[0]; x < d.lights[1]; x += 6) found.push({ x, y: d.top(x) + 1.4 });
  for (const d of course.decks) for (let i = found.length; i--;) { const l = found[i]; if (l.x > d.x0 - 1 && l.x < d.x1 + 1 && l.y < d.top(l.x) + 0.8 && l.y > d.top(l.x) - d.thick - 1) found.splice(i, 1); }
  course.lights = found.sort((a, b) => a.x - b.x); for (const l of course.lights) l.got = 0;
  return course;
}
