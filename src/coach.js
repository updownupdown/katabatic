// Teaches by letting you do it. Each lesson waits for the moment it is needed,
// slows time while you find it, and never returns once you have done it.
import { lerp, ease, wrapAngle } from './util.js';

export function makeCoach(sim, learned, done) {
  const { course } = sim; let slow = 1, good = 0, tried = 0, shown = 0;
  const know = id => { if (!learned[id]) { learned[id] = 1; good = 0; shown = 0; done?.(id); } };
  const self = {
    text: '', left: null, right: null, get slow() { return slow; },
    update(dt, ctl) {
      let want = 1, text = '', left = null, right = null;
      const v = Math.max(8, sim.vx), x = sim.x, lip = course.lips.find(l => l.x > x - 1 && l.kind !== 'roll'), d = lip ? lip.x - x : 999;
      const deck = course.decks.find(q => q.x1 > x && q.x0 < x + 85), plan = sim.aim, air = !sim.ground && sim.air > 0.15 && plan && plan.t > 0.35;
      const say = (t, l, r, w) => { text = t; left = l; right = r; want = w; shown += dt; };
      if (sim.lost || sim.down) { /* let it pass */ }
      else if (!learned.low) { say('Kite low pulls you fast. Slide your right thumb down', null, { mode: 'to', to: 0 }, 0.8); good = sim.th < 0.34 && ctl.kite != null ? good + dt : 0; if (good > 1.4) know('low'); }
      else if (!learned.high && lip && d < v * 0.8 && sim.ground) { say('Top of a hill. Swing the kite up and it lifts you off', null, { mode: 'to', to: 1 }, 0.5); }
      else if (!learned.high && !sim.ground && sim.y - course.land(x) > 3) { say('High, you float and slow down. Low, you drop and speed up', null, { mode: 'to', to: 1 }, 0.6); good = sim.th > 0.75 ? good + dt : good; if (good > 0.4 || shown > 5) know('high'); }
      else if (!learned.jump && lip && sim.ground && d < v * 1.7 && lip.kind !== 'deck' && lip.kind !== 'hill') {
        const go = d < v * 0.2 + 1.5;
        if (!ctl.hold && !go) say(`${lip.kind === 'ice' ? 'Ice' : 'A chasm'} ahead. Hold your left thumb down`, { mode: 'hold' }, null, 0.4); else if (go && ctl.hold) say('Now let go', { mode: 'release' }, null, 0.2); else if (ctl.hold) say('Keep holding until the arrow sign', { mode: 'held' }, null, 0.65);
      } else if (learned.jump && !learned.turn && air) {
        const off = wrapAngle(sim.pitch - Math.atan(plan.slope));
        if (Math.abs(off) > 0.28) say(off > 0 ? 'Hold and slide forward to point your skis down the slope' : 'Hold and slide back to bring your tips up', { mode: off > 0 ? 'forward' : 'back' }, null, 0.4);
        if (ctl.hold && Math.abs(ctl.lean) > 0.35) { good += dt; if (good > 0.35) know('turn'); }
      } else if (!learned.under && deck && sim.ground && deck.x0 > x && sim.deck !== deck && deck.kind === 'arch') say('Low ice. Bring the kite down', null, { mode: 'to', to: 0 }, 0.7);
      else if (learned.jump && !learned.gap && lip?.kind === 'gap' && sim.ground && d < v * 2.4) say('Wide. Stay low for speed, then let go and swing the kite up', { mode: ctl.hold ? 'held' : 'hold' }, d < v * 0.35 ? { mode: 'to', to: 1 } : null, d < v * 0.6 ? 0.5 : 0.8);
      else if (!learned.thin && course.thin.some(q => q.x0 - x < 45 && q.x1 > x)) { say('Thin ice. Cross it fast, or hold your weight up with the kite', null, null, 0.85); if (shown > 3) know('thin'); }
      else if (learned.turn && !learned.tuck && sim.ground && course.slope(x) < -0.11 && course.slope(x + 28) < -0.09 && d > 60) { say('Downhill the wands lean forward. Hold and slide forward to match them', { mode: 'forward' }, null, 0.75); if (ctl.hold && ctl.lean > 0.5) good += dt; if (good > 0.6) know('tuck'); }
      else if (learned.gap && !learned.dig && lip?.kind === 'gap' && (lip.size === 'M' || lip.size === 'L') && sim.ground && d < v * 1.8) { say('Up a ramp the wands lean back. Hold and slide back, then let go at the edge', { mode: 'back' }, null, 0.6); }
      else if (learned.dig && !learned.loop && sim.cool <= 0 && !sim.ground && sim.vy < 3 && plan?.t > 0.8 && tried < 6) { say('Flick your right thumb sideways: the kite loops for a burst', null, { mode: 'flick' }, 0.5); }
      else if (learned.gap && !learned.streak && sim.streak >= 3 && sim.ground) { say('Clean landings in a row make you faster and lighter', null, null, 0.9); if (shown > 3.5) know('streak'); }
      self.text = text; self.left = left; self.right = right; slow = lerp(slow, want, ease(want < slow ? 9 : 4, dt));
    },
    react(e) {
      if (e.type === 'pop' && e.v && learned.high && (learned.jump || e.v === 2)) { if (learned.gap && sim.lean < -0.4) know('dig'); know('jump'); } if (e.type === 'loop') know('loop'); if (e.type === 'under' || e.type === 'snag') know('under');
      if ((e.type === 'silk' || e.type === 'land' || e.type === 'heavy') && learned.jump) { if (course.gaps.some(q => sim.jumpX < q.lip + 4 && sim.x > q.far)) know('gap'); tried++; }
    },
  };
  return self;
}
