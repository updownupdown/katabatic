// What lies behind the menus: the same country as the rides, but made of a few finished pictures.
//
// Sky, far land, near land, snow and rider are each painted once and handed to the browser, which slides them
// by itself. No frame of it is drawn by the game, so a page only has to draw its own words when they change.
import { clamp, hash, mix, alpha, TAU } from './util.js';
import { makeSky } from './sky.js';
import { drawRider } from './figure.js';

const TILE = 1600, LAP = 21, RIDER = 0.245, K = 8.6, FRAMES = 8, FLUTTER = 0.74, SNOW = [520, 400];   // LAP: seconds for the snow to go round once
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
/** The line of the snow: rolling, and the same again after one tile. */
const rise = x => { const u = x / TILE * TAU; return 17 * Math.sin(u * 2 + 0.6) + 8 * Math.sin(u * 5 + 2) + 2.5 * Math.sin(u * 11 + 1); };

export function makeBackdrop(root) {
  let layers = [], moves = [], W = 0, H = 0, css = 1, look = null, on = false, key = '';

  function build(scale) {
    const s = Math.min(scale, 1.6), sky = makeSky(look), S = look.snow, base = H * 0.735, top = base - 32, X = W * RIDER; layers = [];
    const still = canvas(W * s, H * s), c0 = still.getContext('2d'); c0.scale(s, s); sky.resize(W, H, s); sky.picture(c0, 0.45); layers.push({ cv: still, x: 0, y: 0, w: W, h: H });
    // Two moments of the same northern lights, fading into each other: they seem to move, and cost nothing.
    for (const i of [0, 1]) { const cv = sky.lights(clamp(look.aurora.base + 0.45, 0, 1), 60 + i * 5); if (cv) layers.push({ cv, x: 0, y: 0, w: W, h: H * 0.8, fade: i }); }
    for (const L of sky.strips()) { const w = L.tw + W, cv = canvas(w * s, L.h * s), c = cv.getContext('2d'); c.scale(s, s); for (let x = 0; x < w; x += L.tw) c.drawImage(L.cv, x, 0, L.tw + 0.5, L.h); layers.push({ cv, x: 0, y: L.top, w, h: L.h, run: L.tw, lap: LAP * L.tw / TILE * 7 / L.par ** 0.8, fill: L.kind === 'bergs' ? null : L.mist }); }
    const gw = TILE + W, gh = H - top + 6, ground = canvas(gw * s, gh * s), c = ground.getContext('2d'); c.scale(s, s); c.translate(0, -top);
    [[0, S[0]], [3.6, S[1]], [25, S[2]], [56, S[3]], [104, S[4]]].forEach(([d, col], b) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H + 10); for (let x = 0; x <= gw; x += 8) c.lineTo(x, base + rise(x) + d + (b > 1 ? 0.28 * b * 4 * Math.sin(x / TILE * TAU * 4 + b) : 0)); c.lineTo(gw, H + 10); c.fill(); });
    c.strokeStyle = alpha(S[0], 0.55); c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); for (let o = 0; o < gw; o += TILE) for (let i = 0; i < 46; i++) { const x = o + (i + hash(i) * 0.7) * TILE / 46, y = base + rise(x) + 9 + 9 * hash(i * 3), l = 9 + 14 * hash(i * 5); c.moveTo(x, y); c.lineTo(x + l, y + rise(x + l) - rise(x)); } c.stroke();
    c.fillStyle = mix(S[4], S[3], 0.45); for (let o = 0; o < gw; o += TILE) for (let i = 0; i < 13; i++) { const x = o + (i + 0.2 + 0.5 * hash(i * 7)) * TILE / 13, y = base + rise(x) + 122 + 26 * hash(i * 9), l = 16 + 26 * hash(i * 2); c.beginPath(); c.ellipse(x, y, l, 2.2 + 2 * hash(i), 0.05, 0, TAU); c.fill(); }
    layers.push({ cv: ground, x: 0, y: top, w: gw, h: gh, run: TILE, lap: LAP });
    // The rider is the one from the ride itself, with a scarf that flutters through a few drawings.
    const rw = 250, rh = 190, ox = 62, oy = 168, strip = canvas(rw * FRAMES * s, rh * s), q = strip.getContext('2d'); q.scale(s, s); for (let i = 0; i < FRAMES; i++) { q.save(); q.beginPath(); q.rect(i * rw, 0, rw, rh); q.clip(); drawRider(q, { x: i * rw + ox, y: oy, k: K, th: 0.55, look, t: i * TAU / 17 / FRAMES, vx: 30 }); q.restore(); }
    layers.push({ cv: strip, x: X - ox, y: base - oy, w: rw * FRAMES, h: rh, flip: rw, ox, oy, ride: x => rise((x + X) % TILE) });
    if (look.weather?.motes || look.weather?.flakes || look.storm) { /* the falling snow below is enough */ }
    const sw = W + SNOW[0], sh = H + SNOW[1], flakes = canvas(sw, sh), f = flakes.getContext('2d'); f.fillStyle = look.hud ? '#ffffff' : S[0]; for (let i = 0; i < 26; i++) { const r = 0.7 + 1.7 * hash(i * 3) ** 2; f.globalAlpha = 0.3 + 0.5 * hash(i * 5); for (let x = hash(i) * SNOW[0]; x < sw; x += SNOW[0]) for (let y = hash(i * 7) * SNOW[1]; y < sh; y += SNOW[1]) { f.beginPath(); f.arc(x, y, r, 0, TAU); f.fill(); } }
    layers.push({ cv: flakes, x: 0, y: -SNOW[1], w: sw, h: sh, fall: 17 });
  }

  /** Give the finished pictures to the page and tell the browser how each one moves. */
  function mount() {
    if (!root?.append) return; root.replaceChildren(); moves = [];
    const go = (el, frames, lap, o) => { const m = el.animate?.(frames, { duration: lap * 1000, iterations: Infinity, ...o }); if (m) moves.push(m); };
    for (const L of layers) {
      const put = (el, x, y, w, h) => { el.style.cssText = `position:absolute;left:${x * css}px;top:${y * css}px;width:${w * css}px;height:${h * css}px;`; return el; }, slide = (x, y) => ({ transform: `translate3d(${x * css}px,${y * css}px,0)` });
      if (L.flip) {   // the rider follows the snow; inside, a strip of drawings steps past
        const box = document.createElement('div'); put(box, L.x, L.y, L.flip, L.h); box.style.overflow = 'hidden'; box.style.transformOrigin = `${L.ox * css}px ${L.oy * css}px`; box.append(put(L.cv, 0, 0, L.w, L.h)); root.append(box); const at = [];
        for (let i = 0; i <= 80; i++) { const x = TILE * i / 80, a = Math.atan2(L.ride(x + 4) - L.ride(x - 4 + TILE), 8); at.push({ transform: `translate3d(0,${L.ride(x) * css}px,0) rotate(${a}rad)` }); } go(box, at, LAP); go(L.cv, [slide(0, 0), slide(-L.w, 0)], FLUTTER, { easing: `steps(${FRAMES})` }); continue;
      }
      root.append(put(L.cv, L.x, L.y, L.w, L.h)); if (L.fill) { const el = document.createElement('div'); put(el, 0, L.y + L.h - 1, W, H); el.style.background = L.fill; root.append(el); }
      if (L.run) go(L.cv, [slide(0, 0), slide(-L.run, 0)], L.lap); else if (L.fall) go(L.cv, [slide(0, 0), slide(-SNOW[0], SNOW[1])], L.fall); else if (L.fade != null) go(L.cv, L.fade ? [{ opacity: 0.1 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0.1 }], 6.5, { direction: 'alternate', easing: 'ease-in-out' });
    }
    if (!on) moves.forEach(m => m.pause());
  }

  return {
    get look() { return look; }, get moving() { return on; },
    resize(l, w, h, scale, c) { const k = [w, h, scale, c].join(); if (l === look && k === key) return; look = l; W = w; H = h; css = c; key = k; build(scale); mount(); },
    /** Let it run, or hold it still: nobody is looking, or the battery matters more. */
    run(go) { if (go === on) return; on = go; for (const m of moves) go ? m.play() : m.pause(); },
    show(yes) { if (root?.style) root.style.display = yes ? 'block' : 'none'; },
    /** The same scene on a canvas, `t` seconds in. For test pictures only. */
    paint(c, t = 3) { for (const L of layers) { c.save(); if (L.flip) { const x = TILE * (t / LAP % 1); c.translate(L.x + L.ox, L.y + L.oy + L.ride(x)); c.rotate(Math.atan2(L.ride(x + 4) - L.ride(x - 4 + TILE), 8)); const n = Math.floor(t / FLUTTER * FRAMES) % FRAMES, u = L.cv.width / FRAMES; c.drawImage(L.cv, n * u, 0, u, L.cv.height, -L.ox, -L.oy, L.flip, L.h); } else { if (L.fade != null) c.globalAlpha = L.fade ? 0.5 : 0.65; const f = L.fall ? t / L.fall % 1 : 0; c.drawImage(L.cv, L.x - (L.run ? L.run * (t / L.lap % 1) : 0) - SNOW[0] * f, L.y + SNOW[1] * f, L.w, L.h); if (L.fill) { c.fillStyle = L.fill; c.fillRect(0, L.y + L.h - 1, W, H); } } c.restore(); } },
  };
}
