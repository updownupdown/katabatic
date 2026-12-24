// Two thumbs, turned into: a kite angle, a hold, a lean and a loop.
//
// Right thumb: sliding up and down moves the kite by the same amount from
//   wherever it was, so putting a thumb down never makes it jump. A quick
//   sideways flick loops it.
// Left thumb: hold to press the skis down, let go to jump. While held, sliding
//   forward or back leans you: tuck or dig in on the snow, turn in the air.
import { clamp } from './util.js';
import { KITE_LO, KITE_HI } from './sim.js';

const TRAVEL = 92;               // screen units (of 400) for the kite's whole range
const REACH = 44, DEAD = 9;      // how far to slide for a full lean, and how much is ignored

const thumb = () => ({ on: false, id: null, x: 0, y: 0, x0: 0, y0: 0 });

export function makeInput() {
  const L = thumb(), R = thumb(), keys = new Set(), ctl = { kite: null, hold: false, lean: 0, loop: 0 };
  let target = 0.6, slowX = 0, slowY = 0, lock = 0, loopQ = 0, swap = false, gain = 1, getTh = () => 0.6, keyed = false;
  const self = {
    L, R, ctl,
    set(o) { swap = !!o.swap; gain = o.gain || 1; },
    /** Lets the kite thumb pick up from where the kite is. */
    follow(fn) { getTh = fn; },
    down(id, x, y, W) {
      const left = (x < W / 2) !== swap, T = left ? L : R; if (T.on) return;
      T.on = true; T.id = id; T.x = T.x0 = x; T.y = T.y0 = y;
      if (!left) { target = clamp(getTh(), KITE_LO, KITE_HI); slowX = x; slowY = y; }
    },
    move(id, x, y) {
      if (L.on && L.id === id) {
        L.x = x; L.y = y; const far = REACH + DEAD + 8;
        // Past full lean the starting point comes along, so turning back always bites at once.
        if (x - L.x0 > far) L.x0 = x - far; if (L.x0 - x > far) L.x0 = x + far;
      } else if (R.on && R.id === id) { const dy = y - R.y; R.x = x; R.y = y; target = clamp(target - dy * gain * (KITE_HI - KITE_LO) / TRAVEL, KITE_LO, KITE_HI); }
    },
    up(id) { for (const T of [L, R]) if (T.on && T.id === id) { T.on = false; T.id = null; } },
    clear() { L.on = R.on = false; L.id = R.id = null; keys.clear(); loopQ = 0; target = 0.6; },
    key(k, on) { if (on) { if (!keys.has(k)) { if (k === 'ArrowRight') loopQ = 1; if (k === 'ArrowLeft') loopQ = -1; } keys.add(k); } else keys.delete(k); },
    get any() { return L.on || R.on || keys.size > 0; },
    get keyed() { return keys.size > 0; },
    get target() { return target; },
    /** Read once per frame. */
    read(dt) {
      lock -= dt; const up = keys.has('ArrowUp'), dn = keys.has('ArrowDown');
      if (up || dn) { keyed = true; target = clamp(target + (up ? 1 : -1) * 2.2 * dt, KITE_LO, KITE_HI); }
      if (R.on) {
        keyed = false; const kx = R.x - slowX, ky = R.y - slowY, a = 1 - Math.exp(-dt * 11); slowX += kx * a; slowY += ky * a;
        if (Math.abs(kx) > 20 && Math.abs(kx) > Math.abs(ky) * 1.5 && lock <= 0) { lock = 0.45; loopQ = Math.sign(kx); }
      }
      ctl.kite = R.on || keyed ? target : null;
      const dx = L.on ? L.x - L.x0 : 0, side = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
      ctl.lean = side || clamp(Math.sign(dx) * Math.max(0, Math.abs(dx) - DEAD) / REACH, -1, 1);
      ctl.hold = L.on || keys.has(' ') || keys.has('s') || side !== 0; ctl.loop = loopQ; loopQ = 0; return ctl;
    },
  };
  return self;
}
