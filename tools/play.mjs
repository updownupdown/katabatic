// Runs the whole real game (main.js) in Node with a pretend page, and touches it like two thumbs would.
import { createCanvas } from './dom.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
export async function openGame({ w = 915, h = 412, dpr = 1.5, store = {}, search = '' } = {}) {
  const on = {}, listen = (n, f) => (on[n] ||= []).push(f), fire = (n, e) => (on[n] || []).forEach(f => f({ preventDefault() {}, timeStamp: clock, ...e }));
  let clock = 1, raf = null; performance.now = () => clock;
  const cv = createCanvas(10, 10), mv = createCanvas(10, 10), box = () => { const kids = [], el = createCanvas(1, 1); return Object.assign(el, { style: {}, kids, append: k => kids.push(k), replaceChildren() { kids.length = 0; }, addEventListener: listen, setPointerCapture() {}, animate: () => ({ play() {}, pause() {} }) }); }, els = { game: cv, menu: mv, stage: box(), back: box() }; cv.style = {}; mv.style = {};
  globalThis.document = { createElement: n => (n === 'canvas' ? Object.assign(createCanvas(1, 1), { style: {}, animate: () => ({ play() {}, pause() {} }) }) : box()), getElementById: id => els[id] || {}, addEventListener: listen, body: { classList: { add() {} } }, fullscreenElement: null, exits: 0, exitFullscreen() { this.exits++; this.fullscreenElement = null; fire('fullscreenchange', {}); return Promise.resolve(); }, documentElement: { requestFullscreen() { document.fullscreenElement = this; fire('fullscreenchange', {}); return Promise.resolve(); } }, hidden: false };
  const past = [null], hist = { get state() { return past.at(-1); }, get depth() { return past.length; }, pushState(s) { past.push(s); } };
  Object.assign(globalThis, { location: { protocol: 'http:', search }, innerWidth: w, innerHeight: h, devicePixelRatio: dpr, addEventListener: listen, requestAnimationFrame: f => { raf = f; }, matchMedia: () => ({ matches: true }), history: hist, getComputedStyle: () => ({}), localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  await import('../src/main.js?' + Math.random()); await new Promise(r => setTimeout(r, 5));
  const K = globalThis.__kata, css = h / 400;
  const g = {
    K, store, get s() { return K.s; },
    frames(n, each) { for (let i = 0; i < n; i++) { if (each?.(i) === false) return i; clock += 1000 / 60; const f = raf; raf = null; f(clock); } return n; },
    touch: (type, id, x, y) => fire('pointer' + type, { pointerId: id, clientX: x * css, clientY: y * css }),
    tap(id) { g.frames(2); const q = K.s.hits.find(z => z.id === id); if (!q) throw new Error(`no button ${id} on ${K.s.screen}: ${K.s.hits.map(z => z.id)}`); const X = Math.min(q.x + q.w / 2, 880), Y = q.y + q.h / 2; g.touch('down', 9, X, Y); g.frames(2); g.touch('up', 9, X, Y); g.frames(2); },
    shot(name) { mkdirSync('shots', { recursive: true }); writeFileSync(`shots/${name}.png`, g.look().toBuffer('image/png')); },
    /** Everything on the screen, sheet over sheet, as you would see it. */
    look() { const o = createCanvas(cv.width, cv.height), c = o.getContext('2d'); if (K.s.flat) { c.scale(cv.width / K.s.W, cv.height / K.s.H); K.back.paint(c, clock / 1000 % 21); c.setTransform(1, 0, 0, 1, 0, 0); } else c.drawImage(cv, 0, 0); if (mv.style.visibility !== 'hidden') { c.globalAlpha = +(mv.style.opacity ?? 1); c.drawImage(mv, 0, 0, cv.width, cv.height); c.globalAlpha = 1; } return o; },
    fire,
    /** The phone's back gesture: it leaves full screen if there is one, and otherwise goes back a step. */
    back() { clock += 900; if (document.fullscreenElement) document.exitFullscreen(); else if (past.length > 1) { past.pop(); fire('popstate', {}); } else g.closed = true; },
    /** The phone takes full screen away by itself. */
    get full() { return !!document.fullscreenElement; }, get exits() { return document.exits; }, get steps() { return past.length; },
  };
  return g;
}
/** A rider's thumbs: decides like the bots do, but only through touches on the glass. */
export function thumbs(g, make, rider, seed = 1) {
  let bot = null, sim = null, ry = 230, rOn = false, lOn = false;
  return () => {
    const s = g.s; if (s.sim !== sim) { sim = s.sim; bot = make(sim, rider, seed); }
    let want; for (let i = 0; i < 2; i++) want = bot(1 / 120);
    if (!rOn) { ry = 230; g.touch('down', 2, 760, ry); rOn = true; }
    ry -= Math.max(-14, Math.min(14, (want.kite - s.input.target) * 73 * 0.6)); g.touch('move', 2, 760, ry);
    if (want.hold && !lOn) { g.touch('down', 1, 130, 270); lOn = true; } else if (!want.hold && lOn) { g.touch('up', 1, 130, 270); lOn = false; }
    if (lOn) g.touch('move', 1, 130 + (want.lean ? Math.sign(want.lean) * (9 + 44 * Math.abs(want.lean)) : 0), 270);
  };
}
