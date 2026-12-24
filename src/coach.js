// Teaches by letting you do it. Each lesson waits for the moment it is needed,
// slows time while you find it, and never returns once you have done it.
import { clamp, lerp, ease } from './util.js';

export function makeCoach(sim, learned, done) {
  const { course } = sim;
  let slow = 1, good = 0, tries = 0, step = '', shown = 0, near = 0, tick = 0;
  const know = id => { if (!learned[id]) { learned[id] = 1; done?.(id); } };
  const self = {
    text: '', left: null, right: null, get slow() { return slow; },
    update(dt, ctl) {
      tick += dt;
      let want = 1, text = '', left = null, right = null;
      const v = Math.max(8, sim.vx), lip = course.lips.find(l => l.x > sim.x - 1 && l.kind !== 'roll'), d = lip ? lip.x - sim.x : 999;
      if (!learned.kite) {
        text = 'Slide your right thumb up and down to keep the kite on the wind line'; right = { mode: 'slide', to: sim.wind };
        good = sim.match > 0.7 && ctl.kite != null ? good + dt : Math.max(0, good - dt * 0.5); want = 0.75;
        if (good > 2.6) know('kite');
      } else if (!learned.jump && lip && sim.ground && d < v * 1.9) {
        const go = d < v * 0.2 + 1.5;
        if (!ctl.hold && !go) { text = lip.kind === 'ice' ? 'Ice ahead. Hold your left thumb down' : 'Hold your left thumb down'; left = { mode: 'hold' }; want = 0.42; }
        else if (go && ctl.hold) { text = 'Now let go'; left = { mode: 'release' }; want = 0.2; }
        else if (ctl.hold) { text = 'Keep holding until the red edge'; left = { mode: 'held' }; want = 0.7; }
      } else if (!learned.gap && lip?.kind === 'gap' && sim.ground && d < v * 2.6) {
        text = 'A chasm. Hold, then let go at the red edge'; left = { mode: ctl.hold ? 'held' : 'hold' }; want = 0.8;
      } else if (learned.jump && !learned.roll && sim.ground && course.lips.some(l => l.kind === 'roll' && l.x > sim.x && l.x < sim.x + 50)) {
        text = 'Hold on the way down, let go on the way up'; left = { mode: course.slope(sim.x) < 0 ? 'hold' : 'release' }; shown += dt;
        if (shown > 4) know('roll');
      } else if (learned.gap && !learned.dive && !sim.ground && sim.vy < -4 && !course.gapAt(sim.x) && sim.y - course.land(sim.x) > 4) {
        text = 'Hold in the air to drop onto the slope'; left = { mode: 'hold' }; want = 0.6;
        if (ctl.hold) know('dive');
      } else if (learned.roll && !learned.loop && sim.pips >= 1.6 && sim.ground && d > 70 && near < 7) {
        text = 'Flick your right thumb sideways to loop the kite for a burst'; right = { mode: 'flick' }; near += dt; want = 0.8;
      } else if (learned.loop && !learned.flip && !sim.ground && sim.air < 0.5 && sim.vy > 7 && tries < 5) {
        text = 'Swipe your left thumb sideways to flip'; left = { mode: 'swipe' }; want = 0.45;
      }
      if (text && text !== step) step = text;
      self.text = text; self.left = left; self.right = right;
      slow = lerp(slow, want, ease(want < slow ? 9 : 4, dt));
    },
    react(e) {
      if (e.type === 'pop' && e.v === 2 && learned.kite) { know('jump'); if (course.lips.some(l => l.kind === 'roll' && Math.abs(l.x - sim.x) < 12)) know('roll'); }
      if (e.type === 'silk' || e.type === 'land') { const g = course.gaps.find(q => sim.jumpX < q.lip + 4 && sim.x > q.far); if (g && learned.jump) know('gap'); }
      if (e.type === 'loop') know('loop');
      if (e.type === 'flip') { know('flip'); }
      if (e.type === 'pop' && learned.loop && !learned.flip) tries++;
    },
  };
  return self;
}
