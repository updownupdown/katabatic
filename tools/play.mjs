// Runs the whole real game (main.js) in Node with a pretend page, and touches it like two thumbs would.
import { createCanvas } from './dom.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
export async function openGame({ w = 915, h = 412, dpr = 1.5, store = {} } = {}) {
  const on = {}, listen = (n, f) => (on[n] ||= []).push(f), fire = (n, e) => (on[n] || []).forEach(f => f({ preventDefault() {}, timeStamp: clock, ...e }));
  let clock = 0, raf = null;
  const cv = createCanvas(10, 10); cv.style = {}; cv.addEventListener = listen; cv.setPointerCapture = () => {};
  globalThis.document = { createElement: () => createCanvas(1, 1), getElementById: id => (id === 'game' ? cv : {}), addEventListener: listen, body: { classList: { add() {} } }, documentElement: {}, hidden: false };
  Object.assign(globalThis, { location: { protocol: 'http:', search: '' }, innerWidth: w, innerHeight: h, devicePixelRatio: dpr, addEventListener: listen, requestAnimationFrame: f => { raf = f; }, matchMedia: () => ({ matches: true }), history: { pushState() {} }, getComputedStyle: () => ({}), localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  await import('../src/main.js?' + Math.random()); await new Promise(r => setTimeout(r, 5));
  const K = globalThis.__kata, css = h / 400;
  const g = {
    K, store, get s() { return K.s; },
    frames(n, each) { for (let i = 0; i < n; i++) { if (each?.(i) === false) return i; clock += 1000 / 60; const f = raf; raf = null; f(clock); } return n; },
    touch: (type, id, x, y) => fire('pointer' + type, { pointerId: id, clientX: x * css, clientY: y * css }),
    tap(id) { g.frames(2); const q = K.s.hits.find(z => z.id === id); if (!q) throw new Error(`no button ${id} on ${K.s.screen}: ${K.s.hits.map(z => z.id)}`); const X = Math.min(q.x + q.w / 2, 880), Y = q.y + q.h / 2; g.touch('down', 9, X, Y); g.frames(2); g.touch('up', 9, X, Y); g.frames(2); },
    shot(name) { mkdirSync('shots', { recursive: true }); writeFileSync(`shots/${name}.png`, cv.toBuffer('image/png')); },
    fire,
  };
  return g;
}
/** A person's thumbs, roughly: late by `lag` seconds, never quite on the line. */
export function thumbs(g, { lag = 0.16, wob = 0.08, jump = true } = {}) {
  let ry = 230, rOn = false, lOn = false, seen = [], n = 0;
  return () => {
    const { sim } = g.s, { course } = sim; n++;
    seen.push(course.windA(sim.x + 2)); const want = seen[Math.max(0, seen.length - 1 - Math.round(lag * 60))] + wob * Math.sin(n / 31) + wob * 0.5 * Math.sin(n / 11);
    if (!rOn) { g.touch('down', 2, 760, ry); rOn = true; }
    const err = want - g.s.input.target; ry -= Math.max(-9, Math.min(9, err * 68 * 0.35)); g.touch('move', 2, 760, ry);
    const lip = course.lips.find(l => l.x > sim.x - 1), d = lip ? lip.x - sim.x : 999, hold = jump && sim.ground && d < sim.vx * 0.6 + 2 && d > sim.vx * 0.05 + 0.5;
    if (hold && !lOn) { g.touch('down', 1, 110, 270); lOn = true; } else if (!hold && lOn) { g.touch('up', 1, 110, 270); lOn = false; }
  };
}
