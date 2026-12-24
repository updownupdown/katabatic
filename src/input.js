// Two thumbs, turned into: a kite angle, a hold, a flip and a loop.
//
// Right thumb: sliding up and down moves the kite by the same amount from
//   wherever it was, so putting a thumb down never makes it jump. A quick
//   sideways flick loops it.
// Left thumb: hold to press down, let go to jump. A sideways swipe in the air flips.
import { clamp } from './util.js';

const LO = -0.02, HI = 1.4;
const TRAVEL = 96;               // screen units (of 400) for the kite's whole range

const thumb = () => ({ on: false, id: null, x: 0, y: 0, x0: 0, y0: 0, t: 0 });

export function makeInput() {
  const L = thumb(), R = thumb(), keys = new Set();
  const ctl = { kite: null, hold: false, flip: 0, loop: 0 };
  let target = 0.6, slowX = 0, slowY = 0, lock = 0, swiped = false, clock = 0, flipQ = 0, loopQ = 0, swap = false, gain = 1, getTh = () => 0.6;

  const self = {
    L, R, ctl,
    set(o) { swap = !!o.swap; gain = o.gain || 1; },
    /** Lets the kite thumb pick up from where the kite is. */
    follow(fn) { getTh = fn; },
    down(id, x, y, W) {
      const left = (x < W / 2) !== swap, T = left ? L : R;
      if (T.on) return;
      T.on = true; T.id = id; T.x = T.x0 = x; T.y = T.y0 = y; T.t = clock;
      if (left) swiped = false; else { target = clamp(getTh(), LO, HI); slowX = x; slowY = y; }
    },
    move(id, x, y) {
      if (L.on && L.id === id) {
        L.x = x; L.y = y;
        const dx = x - L.x0;
        if (!swiped && Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(y - L.y0) * 1.2) { swiped = true; flipQ = dx < 0 ? -1 : 1; }
        // Coming back past the middle arms the next flip without lifting.
        else if (swiped && Math.abs(dx) < 10) swiped = false;
      } else if (R.on && R.id === id) {
        const dy = y - R.y; R.x = x; R.y = y;
        target = clamp(target - dy * gain * (HI - LO) / TRAVEL, LO, HI);
      }
    },
    up(id) { for (const T of [L, R]) if (T.on && T.id === id) { T.on = false; T.id = null; } },
    clear() { L.on = R.on = false; L.id = R.id = null; keys.clear(); flipQ = loopQ = 0; target = 0.6; },
    key(k, on) { if (on) { if (!keys.has(k)) { if (k === 'a') flipQ = -1; if (k === 'd') flipQ = 1; if (k === 'ArrowRight') loopQ = 1; if (k === 'ArrowLeft') loopQ = -1; } keys.add(k); } else keys.delete(k); },
    get any() { return L.on || R.on || keys.size > 0; },
    get target() { return target; },
    /** Read once per frame. */
    read(dt, airborne) {
      clock += dt; lock -= dt;
      const up = keys.has('ArrowUp'), dn = keys.has('ArrowDown');
      if (up || dn) target = clamp(target + (up ? 1 : -1) * 1.9 * dt, LO, HI);
      if (R.on) {
        const kx = R.x - slowX, ky = R.y - slowY, a = 1 - Math.exp(-dt * 11);
        slowX += kx * a; slowY += ky * a;
        if (Math.abs(kx) > 20 && Math.abs(kx) > Math.abs(ky) * 1.5 && lock <= 0) { lock = 0.45; loopQ = Math.sign(kx); }
      }
      ctl.kite = R.on || keyKite() ? target : null;
      // In the air, wait a moment before diving, in case this is the start of a swipe.
      const wide = Math.abs(L.x - L.x0) > 12;
      ctl.hold = keys.has(' ') || keys.has('s') || (L.on && !swiped && !(airborne && (wide || clock - L.t < 0.07)));
      ctl.flip = airborne ? flipQ : 0; ctl.loop = loopQ; flipQ = 0; loopQ = 0;
      return ctl;
    },
  };
  let keyed = false;
  function keyKite() { if (keys.has('ArrowUp') || keys.has('ArrowDown')) keyed = true; return keyed && !L.on && !R.on; }
  return self;
}
