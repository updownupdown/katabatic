// Every move in the game: what your thumbs do, when it helps, a short stretch of
// snow that calls for it, and a rider that shows it. The guide plays these live
// with the real physics, and "Try it" gives you the same snow to practise on.
import { clamp, lerp, ease, wrapAngle } from './util.js';
import { buildCourse } from './course.js';
import { LEVELS } from './levels.js';

const LOW = 0.12, HIGH = 1.3;
const landed = e => ['silk', 'land', 'heavy', 'sloppy'].includes(e.type);
/** Seconds until the snow. */
const toGo = s => (s.aim ? s.aim.t : 9);
const level = s => (!s.aim || s.air < 0.25 ? 0 : wrapAngle(s.pitch - Math.atan(s.aim.slope)));

// ride(s, d, m): what the thumbs do. d is metres to the next edge, m a memory for the run.
// ok(s, e, m): true each time the move has been done.
export const MOVES = [
  { id: 'fast', name: 'Go fast', how: 'Slide your right thumb down. A low kite pulls you along.', when: 'On open snow, and to gather speed before a jump.', look: 3, need: 1,
    snow: [['rest', 260]], back: 0, end: 230, ride: (s) => ({ kite: s.t < 1.2 ? 1.05 : LOW }), ok: (s, e, m, dt) => (m.t = s.vx > 30 ? (m.t || 0) + dt : 0) > 2 && !m.did && (m.did = true) },
  { id: 'float', name: 'Float', how: 'With speed up, slide your right thumb up at the top of a hill.', when: 'To sail over the next hill instead of climbing it. It costs speed.', look: 0, need: 2,
    snow: [['rest', 70], ['hills', 2, { size: 12 }]], back: 60, end: 175, ride: (s, d, m) => ({ kite: d < 6 && !m.up ? (m.up = 1, HIGH) : m.up && (!s.ground || s.air < 0.2 && s.x < m.x + 12) ? HIGH : (m.x = s.x, m.up && s.ground ? LOW : m.up ? HIGH : LOW) }), ok: (s, e) => e && landed(e) && s.x - s.jumpX > 48 },
  { id: 'jump', name: 'Jump', how: 'Hold your left thumb down, then let go at the arrow sign.', when: 'For standing ice, cracks and small chasms.', look: 1, need: 3,
    snow: [['rest', 60], ['ice'], ['gap', 'S']], back: 60, end: 175, ride: (s, d) => ({ kite: s.ground ? 0.2 : 0.6, hold: s.ground && d < s.vx * 0.75 && d > 1.6 }), ok: (s, e, m) => { if (e?.type === 'pop' && e.v === 2) m.pop = 1; if (e && landed(e) && m.pop) { m.pop = 0; return true; } } },
  { id: 'big', name: 'Big air', how: 'Come in low and fast. Let go at the edge and swing the kite right up.', when: 'For wide chasms. The swing gives you a surge of lift.', look: 7, need: 2,
    snow: [['rest', 90], ['gap', 'L']], back: 85, end: 130, ride: (s, d, m) => { if (s.ground && d < 5) m.up = 1; const hold = s.ground && d < s.vx * 0.75 && d > 1.6; return { kite: m.up && !(s.ground && s.x > m.x + 40) ? HIGH : (m.x = s.x, LOW), hold }; }, ok: (s, e) => e && landed(e) && s.x - s.jumpX > 62 },
  { id: 'soft', name: 'Soft landing', how: 'Keep the kite low to drop, then swing it up just before the snow.', when: 'After a high jump or a cliff. A heavy landing scrubs off your speed.', look: 3, need: 2,
    snow: [['rest', 70], ['drop', 24]], back: 50, end: 130, ride: (s, d, m) => { if (!s.ground && s.air > 0.3 && toGo(s) < 0.95) m.up = s.t; return { kite: s.t - (m.up ?? -9) < 0.9 ? HIGH : LOW }; }, ok: (s, e, m) => { if (!s.ground) { m.low = Math.min(m.low ?? 9, s.want); } if (e && landed(e)) { const good = s.air > 0.9 && e.v < 12 && m.low < 0.5 && s.want > 0.8; m.low = 9; return good; } } },
  { id: 'slope', name: 'Match slope', how: 'In the air, hold your left thumb and slide it: forward tips you down, back tips you up.', when: 'Every landing. Lean the way the ground goes and you keep your speed. The flags after big jumps lean the same way.', look: 2, need: 3,
    snow: [['rest', 70], ['gap', 'M']], back: 65, end: 120, ride: (s, d, m) => { if (s.ground) return { kite: d < 5 ? 1 : 0.2, hold: d < s.vx * 0.75 && d > 1.6 }; if (s.air < 0.6) return { kite: 1, hold: true, lean: -0.75, fixed: true }; return { kite: 0.9 }; }, ok: (s, e) => e?.type === 'silk' && s.air > 0.7 },
  { id: 'tuck', name: 'Tuck', how: 'Downhill, hold your left thumb and slide it forward.', when: 'On any long way down. It is your highest speed, but in deep snow your tips catch.', look: 5, need: 1,
    snow: [['glaze', 140], ['rest', 60]], back: 0, end: 175, ride: s => ({ kite: LOW, hold: s.t > 1.3, lean: s.t > 1.3 ? 1 : 0 }), ok: (s, e, m, dt) => (m.t = (m.t || 0) + (s.ground && s.lean > 0.6 ? dt : 0)) > 2.5 && !m.did && (m.did = true) },
  { id: 'dig', name: 'Dig in', how: 'Up a ramp, hold your left thumb and slide it back, then let go at the edge.', when: 'Before any edge you want to clear. The jump springs much higher. On flat snow it only brakes you.', look: 4, need: 2,
    snow: [['rest', 90], ['ice', { count: 2, tall: 3.6 }], ['gap', 'S']], back: 75, end: 110, ride: (s, d) => ({ kite: s.ground && d > 5 ? LOW : 1.1, hold: s.ground && d < s.vx * 0.8 && d > 1.6, lean: s.ground && d < s.vx * 0.55 ? -1 : 0 }), ok: (s, e, m) => { if (s.ground) m.load = Math.max(s.load, (m.load || 0) * 0.98); if (e?.type === 'pop' && m.load > 1.2) { m.load = 0; return true; } } },
  { id: 'loop', name: 'Kite loop', how: 'Flick your right thumb sideways. The kite whips round and hauls you.', when: 'When a jump is falling short. The kite needs five seconds before the next one.', look: 7, need: 2,
    snow: [['rest', 80], ['gap', 'L']], back: 75, end: 130, ride: (s, d, m) => { const go = !s.ground && s.air > 0.75 && !m.go; if (go) m.go = 1; return { kite: s.ground && d > 6 ? 0.3 : 1, hold: s.ground && d < s.vx * 0.7 && d > 1.6, loop: go ? 1 : 0 }; }, ok: (s, e) => e?.type === 'loop' && !s.ground },
  { id: 'flip', name: 'Flip', how: 'High in the air, hold your left thumb and keep it slid back until you are all the way round.', when: 'When you have room to spare. It fills your flow and readies the kite loop.', look: 2, need: 1,
    snow: [['rest', 80], ['gap', 'M'], ['drop', 24]], back: 70, end: 260, ride: (s, d, m) => { if (s.ground) return { kite: d < 5 ? HIGH : 0.15, hold: d < s.vx * 0.75 && d > 1.6 }; if (s.air < 0.1) m.go = toGo(s) > 1.9; if (m.go && s.turned < 5.4) return { kite: HIGH, hold: true, lean: -1, fixed: true }; return { kite: 0.9 }; }, ok: (s, e) => e?.type === 'flipped' },
  { id: 'under', name: 'Duck under', how: 'Bring the kite right down before low ice.', when: 'For arches, and to shoot the fast ice under a bridge.', look: 1, need: 2,
    snow: [['rest', 90], ['arch'], ['rest', 40]], back: -10, end: 190, ride: s => { const D = s.course.decks.find(q => q.x1 > s.x - 14); return { kite: D && D.x0 - s.x < 48 ? LOW : 0.95 }; }, ok: (s, e) => e?.type === 'under' },
  { id: 'light', name: 'Ride light', how: 'Raise the kite until your skis barely touch.', when: 'Over deep snow, which drags at your skis. The less you weigh, the less speed it takes.', look: 1, need: 2,
    snow: [['rest', 80], ['powder', 64], ['rest', 60]], back: -10, end: 235, ride: s => { const q = s.course.powder.find(z => z[1] > s.x); return { kite: q && q[0] - s.x < 10 ? 1.05 : LOW }; }, ok: (s, e, m, dt) => { const q = s.course.powder.find(z => s.x > z[0] && s.x < z[1]); if (q) { if (m.on !== q) { m.on = q; m.w = m.n = 0; } m.w += (s.ground ? s.weight : 0) * dt; m.n += dt; } else if (m.on && s.x > m.on[1]) { m.on = null; return s.lost <= 0 && m.w / m.n < 0.5; } } },
];

const made = new Map();
/** The guide's own bit of snow, or a longer one to practise on. */
export function snowFor(move, practice) {
  const key = move.id + (practice ? '+' : ''); if (made.has(key)) return made.get(key);
  const look = LEVELS[move.look].look, phrases = practice ? [['rest', 60], ...Array.from({ length: 7 }, () => move.snow).flat()] : [...move.snow, ['rest', 200]];
  const def = { id: 'try-' + move.id, sight: 'camp', name: move.name, look, seed: 5, grade: 0.055, key: LEVELS[move.look].key, phrases, practice: move.id }, course = buildCourse(def); if (!practice) course.sightsAt = [];
  made.set(key, course); return course;
}

/** The rider in the guide. Call per step, like a bot. */
export function showMove(move, sim) {
  const m = {}, c = { kite: 0.4, hold: false, lean: 0, loop: 0 };
  const first = sim.course.lips[0]?.x ?? 90; sim.x = Math.max(4, move.back > 0 ? first - move.back : 4); sim.y = sim.course.land(sim.x); sim.vx = move.id === 'fast' ? 14 : 30; sim.vy = sim.vx * sim.course.slope(sim.x); sim.th = sim.want = move.id === 'fast' ? 1 : 0.2;
  let aim = 0, nudges = 0; const from = sim.x, self = (dt = 1 / 120) => { const l = sim.course.lips.find(q => q.x > sim.x - 1), o = move.ride(sim, l ? l.x - sim.x : 999, m); c.kite = lerp(c.kite, o.kite, ease(15, dt));
    // Thumbs like a person's: in the air, one slow slide when the skis are well off the slope, then let them settle.
    if (sim.ground) aim = o.lean || 0;
    else if (o.fixed) aim = o.lean;
    else { const e = level(sim); if (!aim) { if (Math.abs(e) > 0.34 && nudges < 2) { aim = 0.62 * Math.sign(e); nudges++; } } else if (e * Math.sign(aim) < 0.1 + Math.abs(sim.om) * 0.09) aim = 0; }
    if (sim.ground) nudges = 0;
    c.hold = !!o.hold || (!sim.ground && (aim !== 0 || Math.abs(c.lean) > 0.08)); c.lean = c.hold ? lerp(c.lean, aim, ease(sim.ground ? 9 : 6, dt)) : 0; c.loop = o.loop || 0; return c; };
  self.ctl = c; self.over = () => sim.x > from + Math.max(move.back, 0) + move.end || sim.t > 13 || sim.lost > 0; return self;
}

/** Practice: the same words as the guide, and a count of how often you have done it. */
export function makePractice(move, sim, done) {
  const m = {}; let n = 0, cheer = 0;
  const hit = () => { if (n >= move.need) return; n++; cheer = 2.2; if (n >= move.need) done(); };
  const self = {
    text: move.how, left: null, right: null, slow: 1, get n() { return n; },
    update(dt) { cheer -= dt; if (move.ok(sim, null, m, dt)) hit(); self.text = n >= move.need ? 'You have it. Pause when you want to stop.' : cheer > 0 ? `Yes. ${move.need - n} more` : move.how; },
    react(e) { if (move.ok(sim, e, m, 0)) hit(); },
  };
  return self;
}
