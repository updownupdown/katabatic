// Menus and the little that is shown while riding, all drawn on the same canvas as the game.
//
// One system: the landscape is the backdrop, a rail of icons goes straight from page to page,
// panels take their colour from the sky behind. Four sizes of type (26, 19, 15, 13), steps of 8,
// corners of 16. Coral is the one thing to press next, gold is what you have won.
// Nothing you can press is smaller than 46 units on a screen 400 units high.
import { ROUTES } from './routes.js';
import { clamp, lerp, ease, smooth, hash, mix, alpha, TAU } from './util.js';
import { CORAL, CREAM, WINGS, drawRider } from './figure.js';
import { KITE_LIST, NIGHT_NEEDS, OPEN_ALL } from './save.js';
import { LEVELS } from './levels.js';
import { KITES } from './sim.js';
import { MOVES } from './moves.js';
import { RELICS, HOW } from './relics.js';
import { drawIcon } from './icons.js';

const F = (w, s) => `${w} ${s}px Archivo, system-ui, sans-serif`;
const BIG = F(700, 26), HEAD = F(700, 19), BODY = F(400, 15), BOLD = F(600, 15), TINY = F(600, 13);
const DARK = 'rgba(4,12,16,', SOFT = alpha(CREAM, 0.78), DIM = alpha(CREAM, 0.45), PEACH = '#ffb39a', GOLD = '#ffd98c', ONCORAL = '#1a0a0c', PAD = 16, RAIL = 92;
const PAGES = [['crossings', 'Crossings'], ['moves', 'Moves'], ['kites', 'Kites'], ['finds', 'Finds'], ['settings', 'Settings']];
export const MEDALS = [['hut', 'Reach the hut'], ['flow', 'Half the way in flow'], ['whole', 'No falls or crashes']];
export const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const relicHow = (d, j) => d.phrases.filter(p => p[0] === 'relic')[j]?.[1];

export function makeUI() {
  let hits = [], pressed = null, owner = null, box0 = null, drag = null, moved = 0, fade = 0, edge = 0, inset = 30, tone = '#10242c', ink = '#040c10', deep = '#10242c', tallest = null, pale = false, shadeH = null, stale = false, dpr = 2, back = null, note = null, red = null;
  const zoneA = {}, slides = {}, heart = {};             // each scrolling list keeps its own place

  const text = (c, s, x, y, font, col = CREAM, align = 'left') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const ring = (c, x, y, w, h, r, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.roundRect(x + lw / 2, y + lw / 2, w - lw, h - lw, r - lw / 2); c.stroke(); };
  // A press area is cut to the window it is drawn in, so nothing that has slid out of sight can be pressed.
  let port = null; const hit = (id, x, y, w, h) => { let X = x + w, Y = y + h; if (port) { x = Math.max(x, port[0]); y = Math.max(y, port[1]); X = Math.min(X, port[2]); Y = Math.min(Y, port[3]); } if (X - x > 4 && Y - y > 4) hits.push({ id, x, y, w: X - x, h: Y - y }); };
  /** Draw and press only inside this rectangle, until shut(). */
  const open = (c, x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); port = [x, y, x + w, y + h]; }, shut = c => { c.restore(); port = null; };
  /** Break a line of text to fit a width. */
  const wrap = (c, s, font, w) => { c.font = font; const out = []; let line = ''; for (const word of s.split(' ')) { const next = line ? line + ' ' + word : word; if (c.measureText(next).width > w && line) { out.push(line); line = word; } else line = next; } if (line) out.push(line); return out; };
  const para = (c, s, x, y, font, w, gap, col, align) => { const l = wrap(c, s, font, w); l.forEach((q, i) => text(c, q, x, y + i * gap, font, col, align)); return y + l.length * gap; };
  /** While pressed, a thing sinks a little. Everything you can press does the same. */
  const sink = (c, id, x, y, w, h, fn) => { if (pressed !== id) return fn(false); c.save(); c.translate(x + w / 2, y + h / 2); c.scale(0.965, 0.965); c.translate(-x - w / 2, -y - h / 2); fn(true); c.restore(); };

  // One corner for everything: panels, cards and buttons all turn on PAD. Only small tags, switches and coins are round.
  /** main: coral. stack: the icon sits over a small label. */
  function button(c, id, label, x, y, w, o = {}) {
    const h = o.h || 48, r = PAD, col = o.main ? ONCORAL : CREAM;
    sink(c, id, x, y, w, h, down => {
      box(c, x, y, w, h, r, o.main ? (down ? '#ff8a74' : CORAL) : alpha(CREAM, down ? 0.26 : 0.13));
      if (o.stack) { drawIcon(c, o.icon, x + w / 2, y + h / 2 - 9, 25, o.off ? DIM : col); if (o.off) { c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w / 2 - 13, y + h / 2 + 3); c.lineTo(x + w / 2 + 13, y + h / 2 - 21); c.stroke(); } text(c, label, x + w / 2, y + h - 10, TINY, o.off ? DIM : col, 'center'); return; }
      c.font = o.sub ? HEAD : F(700, 17); const tw = Math.max(c.measureText(label).width, o.sub ? (c.font = TINY, c.measureText(o.sub).width) : 0), iw = o.icon ? (o.big || 22) + 9 : 0, X = x + (w - tw - iw) / 2;
      if (o.icon) drawIcon(c, o.icon, X + iw / 2 - 4, y + h / 2, o.big || 22, col, 2.2, o.icon === 'play');
      if (o.sub) { text(c, label, X + iw, y + h / 2 - 1, HEAD, col); text(c, o.sub, X + iw, y + h / 2 + 16, TINY, o.main ? '#4a1812' : SOFT); } else text(c, label, X + iw, y + h / 2 + 6, F(700, 17), col);
    });
    hit(id, x - 4, y - 4, w + 8, h + 8);
  }
  /** A medal is a coin with its own sign: the hut, the wave of flow, the shield of an unbroken ride. */
  function medal(c, x, y, r, icon, on) { c.fillStyle = on ? GOLD : alpha(CREAM, 0.1); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (!on) { c.strokeStyle = alpha(CREAM, 0.35); c.lineWidth = 1.3; c.stroke(); } drawIcon(c, icon, x, y, r * 1.25, on ? '#3a2408' : alpha(CREAM, 0.55), 2.3); }
  const toggle = (c, r, y, on) => { box(c, r - 46, y - 13, 46, 26, 13, on ? CORAL : alpha(CREAM, 0.22)); c.fillStyle = CREAM; c.beginPath(); c.arc(on ? r - 13 : r - 33, y, 9.5, 0, TAU); c.fill(); };
  /** One to four small peaks: how hard a crossing is. */
  const peaks = (c, x, y, n) => { for (let i = 0; i < 4; i++) { c.fillStyle = i < n ? CREAM : alpha(CREAM, 0.3); c.beginPath(); c.moveTo(x + i * 13, y); c.lineTo(x + 5.5 + i * 13, y - 10); c.lineTo(x + 11 + i * 13, y); c.fill(); } };

  const railW = () => edge + RAIL, calm = q => mix(ink, deep, q);   // plain panels, for words that sit beside a moving scene
  /** The dimmed landscape and the rail. Gives back where the page begins. */
  function page(c, W, H, dt, at, o = {}) {
    fade = Math.min(1, fade + dt * 4); if (!o.clear) { c.fillStyle = alpha(ink, 0.62); c.fillRect(0, 0, W, H); }
    const w = railW(), mid = edge + RAIL / 2; c.fillStyle = o.clear ? calm(0.1) : alpha(ink, 0.5); c.fillRect(0, 0, w, H); const pw = RAIL - 12;
    sink(c, 'back', mid - 24, 8, 48, 44, down => { if (down) box(c, mid - 26, 8, 52, 44, PAD, alpha(CREAM, 0.16)); drawIcon(c, 'back', mid, 30, 26, CREAM, 2.2); }); hit('back', 0, 0, w, 57);
    if (!o.held) PAGES.forEach(([id, name], i) => { const y = 58 + i * 68, on = id === at; sink(c, id, mid - pw / 2, y, pw, 62, down => { if (on || down) box(c, mid - pw / 2, y, pw, 62, PAD, alpha(CREAM, on ? 0.14 : 0.2)); drawIcon(c, id, mid, y + 23, 27, on ? CORAL : CREAM); text(c, name, mid, y + 52, TINY, on ? CREAM : SOFT, 'center'); }); if (!on) hit(id, 0, y - 1, w, 68); });
    return w + PAD;
  }
  /** Glide a list along with the finger, and let it settle softly at the ends. */
  function slide(id, max, dt, x, y, w, h, vert) {
    const s = slides[id] ||= { at: 0, v: 0 }; s.max = Math.max(0, max); s.vert = vert; s.box = [x, y, w, h]; s.seen = true;
    if (drag?.s !== s) { if (s.to != null) { s.at = lerp(s.at, s.to, ease(10, dt)); if (Math.abs(s.at - s.to) < 0.5) s.to = null; } s.at += s.v * dt; s.v *= Math.exp(-dt * 3.2); if (s.at < 0) s.at = lerp(s.at, 0, ease(14, dt)); if (s.at > s.max) s.at = lerp(s.at, s.max, ease(14, dt)); }
    return s.at;
  }

  /** The picture on a crossing's card, painted beforehand by tools/posters.mjs. It loads by itself, off to the side. */
  const pictures = new Map(), picture = def => { const name = def.endless ? 'night-' + def.look.name : def.id; let p = pictures.get(name); if (!p && typeof Image !== 'undefined') { p = new Image(); pictures.set(name, p); p.onload = () => { p.ready = true; stale = true; }; p.src = `posters/${name}.webp`; if (p.complete && p.width) p.ready = true; } return p?.ready ? p : null; };
  /** Something with a lot of words or shapes in it, drawn once and then moved about as a picture. `state` says when it is out of date. */
  const drawn = new Map(); function card(c, id, state, x, y, w, h, fn) {
    let q = drawn.get(id); if (!q || q.state !== state || q.dpr !== dpr) { const cv = q?.dpr === dpr && q.w === w ? q.cv : document.createElement('canvas'); if (cv !== q?.cv) { cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); } const k = cv.getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, w, h); fn(k); q = { cv, state, dpr, w }; drawn.set(id, q); }
    c.drawImage(q.cv, x, y, w, h);
  }

  /** The way ahead, start to hut, as the ground really runs: a tent for each shelter, and a break with the red sign of the ride wherever a wide chasm waits. */
  function route(c, r, x, y, w, h, dk) {
    const n = r.rise.length - 1, lo = Math.min(...r.rise), hi = Math.max(...r.rise), k = h / Math.max(58, hi - lo), mid = y + h / 2 + (hi + lo) / 2 * k, X = u => x + w * u, Y = u => { const i = clamp(u * n, 0, n - 0.001), j = Math.floor(i); return mid - lerp(r.rise[j], r.rise[j + 1], i - j) * k; };
    const cuts = r.wide.map(([a, b]) => { const m = (a + b) / 2, q = Math.max((b - a) / 2, 4.8 / w); return [m - q, m + q, m]; }); c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); let from = 0; for (const [a, b] of [...cuts, [1, 1]]) { c.moveTo(X(from), Y(from)); for (let i = Math.ceil(from * n); i < a * n; i++) c.lineTo(X(i / n), Y(i / n)); c.lineTo(X(a), Y(a)); from = b; }
    c.strokeStyle = alpha(dk, 0.7); c.lineWidth = 5; c.stroke(); c.strokeStyle = CREAM; c.lineWidth = 1.9; c.stroke();
    c.fillStyle = CORAL; for (const [, , m] of cuts) { const a = X(m), b = Y(m); c.beginPath(); c.moveTo(a, b - 3.4); c.lineTo(a + 3.4, b); c.lineTo(a, b + 3.4); c.lineTo(a - 3.4, b); c.fill(); }
    for (const u of r.rests) { const a = X(u), b = Math.min(Y(u - 0.02), Y(u), Y(u + 0.02)) - 5; c.beginPath(); c.moveTo(a - 5, b); c.lineTo(a, b - 8.5); c.lineTo(a + 5, b); c.closePath(); c.strokeStyle = alpha(dk, 0.7); c.lineWidth = 3; c.stroke(); c.fillStyle = '#ffb45e'; c.fill(); } c.restore();
  }

  /** The ride just gone, start to hut: brighter where you were in flow, a mark where you fell, a light for a find. */
  function strip(c, r, x, y, w, h, show) {
    let lo = 1e9, hi = -1e9; for (const v of r.land) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const Y = i => y + h - 4 - (r.land[i] - lo) / Math.max(12, hi - lo) * (h - 12), n = 100 * show; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = alpha(CREAM, 0.22); c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 100; i++) c.lineTo(x + w * i / 100, Y(i)); c.stroke(); c.lineWidth = 3.4;
    for (let i = r.from || 0; i < Math.min(n, r.trace.length); i++) { c.strokeStyle = mix('#7d8f9c', CORAL, clamp(((r.trace[i] ?? r.trace[i - 1] ?? 0) - 0.15) * 1.5, 0, 1)); c.beginPath(); c.moveTo(x + w * i / 100, Y(i)); c.lineTo(x + w * (i + 1) / 100, Y(i + 1)); c.stroke(); }
    for (const [good, X] of r.marks) { const i = clamp(X / r.len * 100, 0, 100); if (i > n) continue; const a = x + w * i / 100, b = Y(Math.round(i)) - 8; if (good) { c.fillStyle = c.strokeStyle = GOLD; c.lineWidth = 1.6; c.beginPath(); c.arc(a, b, 3.6, 0, TAU); good === 2 ? c.stroke() : c.fill(); } else { c.strokeStyle = CREAM; c.lineWidth = 1.8; c.beginPath(); c.moveTo(a - 3, b - 3); c.lineTo(a + 3, b + 3); c.moveTo(a + 3, b - 3); c.lineTo(a - 3, b + 3); c.stroke(); } }
  }

  const self = {
    get hits() { return hits; },
    /** True while something on the page is still moving, so it has to be drawn again. */
    get busy() { return stale || fade < 1 || !!drag || Object.values(slides).some(s => s.seen && (Math.abs(s.v) > 4 || s.to != null || s.at < -0.5 || s.at > s.max + 0.5)); },
    begin(ins, look, scale) { hits = []; stale = false; if (scale) dpr = scale; for (const k in slides) slides[k].seen = false; edge = ins || 0; inset = Math.max(20, edge); if (look) { ink = look.ink || '#04100f'; pale = !!look.hud; back = look; deep = look.snow[4]; tone = mix(ink, deep, 0.5); } },
    enter() { fade = 0; pressed = null; owner = null; drag = null; hits = []; for (const k in slides) slides[k].v = 0; },
    get fade() { return fade; },
    /** How much of the result can be seen: a slow, even fade. */
    get shown() { return smooth(0, 0.5, fade); },
    preload(list) { for (const d of list) if (d.def) picture(d.def); },
    /** How much of the guide the rail and the list of moves take up. */
    guideW: W => RAIL + (W < 640 ? 148 : 172),

    title(c, W, H, dt, st) {
      fade = Math.min(1, fade + dt * 1.6);
      const g0 = W * (pale ? 0.16 : 0.36), g = c.createLinearGradient(g0, 0, W * 0.8, 0); g.addColorStop(0, alpha(ink, 0)); g.addColorStop(1, alpha(ink, pale ? 0.8 : 0.5)); if (pale) g.addColorStop(0.6, alpha(ink, 0.62)); c.fillStyle = g; c.fillRect(g0, 0, W - g0, H);
      const q = c.createLinearGradient(0, H - 116, 0, H); q.addColorStop(0, alpha(ink, 0)); q.addColorStop(0.45, alpha(ink, 0.62)); q.addColorStop(1, alpha(ink, 0.85)); c.fillStyle = q; c.fillRect(0, H - 116, W, 116);
      const size = Math.min(68, W * 0.094), w = size * 4.62, x = W - inset - w - 8 - Math.max(0, W - 760) * 0.12; c.save(); c.globalAlpha = fade; text(c, 'Katabatic', x - 3, 124, F(700, size)); text(c, 'The wind that runs down off the ice', x + 1, 151, F(400, Math.min(15, w / 18))); c.restore();
      button(c, 'play', 'Ride', x, 178, Math.min(236, w), { main: true, h: 66, icon: 'play', big: 30, sub: st.next });
      const won = Object.values(st.finds).reduce((n, f) => n + f.filter(Boolean).length, 0), all = LEVELS.length * 3; if (st.flags || won) { let X = x + 14; for (const [icon, n] of [['whole', st.flags], ['finds', won]]) { drawIcon(c, icon, X, 267, 19, GOLD, 2.1); text(c, `${n}/${all}`, X + 15, 272, BOLD, CREAM); c.font = BOLD; X += c.measureText(`${n}/${all}`).width + 48; } }
      const tw = Math.min(136, (W - inset * 2) / PAGES.length), x0 = W / 2 - tw * PAGES.length / 2;
      PAGES.forEach(([id, name], i) => { const X = x0 + i * tw; sink(c, id, X, H - 74, tw, 66, down => { if (down) box(c, X + 8, H - 74, tw - 16, 66, PAD, alpha(CREAM, 0.18)); drawIcon(c, id, X + tw / 2, H - 49, 29, CREAM); text(c, name, X + tw / 2, H - 18, TINY, CREAM, 'center'); }); hit(id, X, H - 82, tw, 82); });
    },

    crossings(c, W, H, dt, st) {
      const cw = 196, gap = 12, y = PAD, ch = H - PAD * 2, list = st.cards, x0 = page(c, W, H, dt, 'crossings'), at = slide('crossings', list.length * (cw + gap) - gap - (W - x0 - inset), dt, x0 - PAD, 0, W, H);
      open(c, railW(), 0, W, H);
      list.forEach((d, i) => {
        const x = x0 + i * (cw + gap) - at + (1 - ease(3, fade * 1.6)) * (30 + i * 12), id = 'go:' + i; if (x > W || x + cw < railW()) return;
        const img = picture(d.def), dk = d.def.look.ink || '#04100f', got = d.finds ? d.finds.filter(Boolean).length : 0, whole = got === 3 && d.flags.filter(Boolean).length === 3;
        sink(c, id, x, y, cw, ch, () => card(c, id, [d.def.id, !!img, d.open, got, d.flags, d.best].join(), x, y, cw, ch, c => {
          box(c, 0, 0, cw, ch, PAD, d.def.look.snow[4]); if (img) c.drawImage(img, 0, 0, cw, ch); if (!d.open) { box(c, 0, 0, cw, ch, PAD, alpha(dk, 0.55)); drawIcon(c, 'lock', cw / 2, 130, 40, CREAM); }
          if (!d.def.endless) { box(c, 10, 10, 70, 26, 13, alpha(dk, 0.5)); peaks(c, 20, 28, Math.ceil((i + 1) / 2)); box(c, cw - 72, 10, 62, 26, 13, alpha(dk, 0.5)); drawIcon(c, 'finds', cw - 58, 23, 17, got ? GOLD : CREAM); text(c, `${got}/3`, cw - 20, 28, TINY, got ? GOLD : CREAM, 'right'); }
          if (d.open && ROUTES[d.def.id]) route(c, ROUTES[d.def.id], 14, ch - 122, cw - 28, 38, dk);
          text(c, d.def.name, 14, ch - 54, HEAD);
          if (!d.open) para(c, d.why, 14, ch - 34, TINY, cw - 28, 16, SOFT); else if (d.def.endless) text(c, d.best ? `Best ${d.best}` : 'A new road every day', 14, ch - 24, TINY, SOFT); else MEDALS.forEach(([icon], j) => medal(c, 27 + j * 31, ch - 26, 13, icon, d.flags[j]));
          if (d.best && !d.def.endless) { text(c, d.best, cw - 14, ch - 21, BOLD, CREAM, 'right'); c.font = BOLD; drawIcon(c, 'clock', cw - 25 - c.measureText(d.best).width, ch - 26, 15, SOFT, 2.2); }
          if (whole) ring(c, 0, 0, cw, ch, PAD, GOLD, 3);
        })); if (d.open) hit(id, x, y, cw, ch);
      });
      shut(c);
    },
    reveal(i, W) { const s = slides.crossings ||= { at: 0, v: 0 }, room = W - railW() - PAD - inset; s.at = clamp(i * 208 - (room - 196) / 2, 0, Math.max(0, (LEVELS.length + 1) * 208 - 12 - room)); s.v = 0; s.to = null; },

    /** The guide: a list on the left, and on the right the move itself, ridden for real. */
    moves(c, W, H, dt, st) {
      const x0 = page(c, W, H, dt, 'moves', { clear: true, held: st.held }) - PAD, lw = self.guideW(W) - RAIL, row = 48, m = MOVES[st.move];
      c.fillStyle = calm(0.32); c.fillRect(x0, 0, lw, H);
      const at = slide('moves', MOVES.length * row + 16 - H, dt, x0, 0, lw, H, true); open(c, x0, 0, lw, H);
      MOVES.forEach((q, i) => { const y = 8 + i * row - at, id = 'move:' + i, on = i === st.move, col = on ? ONCORAL : CREAM; if (y > H || y + row < 0) return; sink(c, id, x0 + 6, y, lw - 12, row, down => { if (on || down) box(c, x0 + 6, y + 1, lw - 12, row - 2, PAD, on ? CORAL : alpha(CREAM, 0.18)); drawIcon(c, q.id, x0 + 25, y + row / 2, 21, col, 2.1); text(c, q.name, x0 + 43, y + row / 2 + 5, BOLD, col); if (st.known[q.id]) drawIcon(c, 'check', x0 + lw - 18, y + 14, 13, on ? ONCORAL : GOLD, 3.4); }); hit(id, x0, y, lw, row); });
      shut(c);
      const px = x0 + lw, right = W - Math.max(PAD, edge), tx = px + PAD, wide = W - px > 440, bw = 106, tw = right - tx - (wide ? bw + PAD : 0), lay = q => { const how = wrap(c, q.how, BOLD, tw), when = wrap(c, q.when, BODY, tw); return { how, when, h: (wide ? 0 : 50) + 38 + (how.length + when.length) * 19 + 14 }; };
      // One height for every move, so the page doesn't jump as you go down the list.
      if (tallest?.tw !== tw) tallest = { tw, h: Math.max(...MOVES.map(q => lay(q).h)) }; const { how, when } = lay(m), y = H - tallest.h;
      c.fillStyle = calm(0.18); c.fillRect(px, y, W - px, tallest.h); text(c, m.name, tx, y + 28, HEAD); how.forEach((l, i) => text(c, l, tx, y + 50 + i * 19, BOLD)); when.forEach((l, i) => text(c, l, tx, y + 50 + (how.length + i) * 19, BODY, SOFT));
      button(c, 'try', 'Try it', right - bw, wide ? y + (tallest.h - 48) / 2 : H - 56, bw, { main: true, h: 48, icon: 'play' });
      // the window the scene shows through, and where the two thumbs go in it
      self.stage = { x: px, w: W - px, h: y, tx, tw: right - tx };
    },
    /** Two small thumbs, doing what the rider's thumbs do. */
    pads(c, x, y, w, k, swap) {
      const left = swap ? x + w - 50 : x + 50, right = swap ? x + 38 : x + w - 38, my = y + 44, u = clamp((k.kite - 0.12) / 1.2, 0, 1);
      box(c, left - 56, y - 2, 112, 98, PAD, alpha(ink, 0.55)); box(c, right - 34, y - 10, 68, 126, PAD, alpha(ink, 0.55));
      c.lineCap = 'round'; c.strokeStyle = alpha(CREAM, 0.4); c.lineWidth = 3; c.beginPath(); c.moveTo(right, my + 34); c.lineTo(right, my - 34); if (k.hold) { c.moveTo(left - 28, my); c.lineTo(left + 28, my); } c.stroke();
      const thumb = (X, Y, on) => { c.fillStyle = on ? CORAL : alpha(CREAM, 0.28); c.beginPath(); c.arc(X, Y, on ? 15 : 12, 0, TAU); c.fill(); c.strokeStyle = CREAM; c.lineWidth = 1.8; c.stroke(); };
      if (k.loop > 0) { c.strokeStyle = CORAL; c.lineWidth = 3; c.beginPath(); c.moveTo(right - 24, my + 34 - 68 * u); c.lineTo(right + 24, my + 34 - 68 * u); c.stroke(); }
      thumb(right + (k.loop > 0 ? 18 : 0), my + 34 - 68 * u, true); thumb(left + 26 * (k.hold ? k.lean : 0), my, k.hold);
      text(c, 'Kite', right, my + 66, F(600, 14), CREAM, 'center'); text(c, k.hold ? (k.lean > 0.3 ? 'Hold, forward' : k.lean < -0.3 ? 'Hold, back' : 'Hold') : 'Skis', left, my + 40, F(600, 14), CREAM, 'center');
    },

    kites(c, W, H, dt, st) {
      const n = KITE_LIST.length, x0 = page(c, W, H, dt, 'kites'), gap = 12, room = W - x0 - inset, w = clamp((room - gap * (n - 1)) / n, 150, 210), at = slide('kites', n * (w + gap) - gap - room, dt, x0 - PAD, 0, W, H), y = PAD, h = H - PAD * 2; open(c, railW(), 0, W, H);
      KITE_LIST.forEach((k, i) => {
        const x = x0 + i * (w + gap) - at, id = 'kite:' + k.id, free = OPEN_ALL || st.flags >= k.need, on = st.kite === k.id, col = WINGS[k.id], q = KITES[k.id];
        sink(c, id, x, y, w, h, () => card(c, id, [on, free, tone].join(), x, y, w, h, c => {
          box(c, 0, 0, w, h, PAD, alpha(tone, 0.92)); 
          // the same rider as in the ride, under this kite, on a sliver of the same snow
          const S = back.snow, z = Math.min(1, w / 176), gx = q => 170 - 10 * Math.sin((q + 24) / w * 2.6); c.save(); c.beginPath(); c.roundRect(0, 0, w, 182, [PAD, PAD, 0, 0]); c.clip(); if (!free) c.globalAlpha = 0.35; [[0, S[0]], [2.5, S[1]], [13, S[2]]].forEach(([d, col]) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 190); for (let q = 0; q <= w; q += 6) c.lineTo(q, gx(q) + d); c.lineTo(w, 190); c.fill(); });
          drawRider(c, { x: 48 * z, y: gx(48 * z) + 1, k: 9.6 * z, th: 0.86, look: back, kite: k.id, t: 0.5 + i, slope: 0.06, line: 9.8, vx: 26 }); c.restore(); if (on) { ring(c, 0, 0, w, h, PAD, CORAL, 3); c.fillStyle = CORAL; c.beginPath(); c.arc(w - 22, 22, 12, 0, TAU); c.fill(); drawIcon(c, 'check', w - 22, 22, 17, ONCORAL, 3); }
          text(c, k.name, 14, 210, HEAD); para(c, free ? k.text : `Win ${k.need} medals`, 14, 230, BODY, w - 24, 18, SOFT);
          if (free) [['speed', (q.pull - 0.84) / 0.33], ['float', (q.lift - 0.92) / 0.38], ['turn', (q.quick - 5) / 16]].forEach(([s, v], j) => { const Y = h - 80 + j * 28, bx = 86, bw = w - 100; drawIcon(c, s, 24, Y, 18, SOFT, 2.1); text(c, ['Speed', 'Float', 'Turn'][j], 40, Y + 5, TINY, SOFT); box(c, bx, Y - 3, bw, 6, 3, alpha(CREAM, 0.2)); box(c, bx, Y - 3, bw * clamp(v, 0.12, 1), 6, 3, col.main); });
        })); if (free) hit(id, x, y, w, h);
      });
      shut(c);
    },

    /** The shelf at home: what the Vesper party left on each crossing, or a hint where to look. */
    finds(c, W, H, dt, st) {
      const cw = 272, gap = 12, y = PAD, ch = H - PAD * 2, x0 = page(c, W, H, dt, 'finds'), room = W - x0 - inset, at = slide('finds', LEVELS.length * (cw + gap) - gap - room, dt, x0 - PAD, 0, W, H); open(c, railW(), 0, W, H);
      LEVELS.forEach((d, i) => {
        const x = x0 + i * (cw + gap) - at, own = st.finds[d.id] || [], n = own.filter(Boolean).length; if (x > W || x + cw < railW()) return; const L = d.look, dk = L.ink || '#04100f';
        card(c, 'find:' + i, own.join(), x, y, cw, ch, c => {
          box(c, 0, 0, cw, ch, PAD, alpha(mix(dk, L.snow[4], 0.55), 0.95)); if (n === 3) ring(c, 0, 0, cw, ch, PAD, GOLD, 3); text(c, d.name, 14, 32, HEAD); drawIcon(c, 'finds', cw - 52, 26, 18, n ? GOLD : SOFT); text(c, `${n}/3`, cw - 14, 31, TINY, n ? GOLD : SOFT, 'right');
          RELICS[d.id].forEach((r, j) => { const Y = 52 + j * 106, on = own[j]; box(c, 12, Y, 58, 58, PAD, alpha(CREAM, on ? 0.15 : 0.06)); if (on) drawIcon(c, r.icon, 41, Y + 29, 38, GOLD, 1.6); else drawIcon(c, 'finds', 41, Y + 29, 28, alpha(CREAM, 0.3), 1.6); if (on) text(c, r.name, 82, Y + 15, BOLD); para(c, on ? r.note : HOW[relicHow(d, j)] || '', 82, Y + (on ? 34 : 24), F(400, 14), cw - 94, 17, SOFT); });
        });
      });
      shut(c);
    },

    settings(c, W, H, dt, st) {
      const x0 = page(c, W, H, dt, 'settings'), s = st.set, gap = 12, room = W - x0 - inset, one = room < 440, w = one ? room : (room - gap) / 2;
      const rows = [['music', 'Music', s.music], ['sound', 'Wind and skis', s.sound], ['buzz', 'Vibration', s.buzz], ['ghost', 'Race a ghost', s.ghost], ['saver', 'Save battery', s.saver], ['swap', 'Kite side', ['Left', 'Right'], s.swap ? 0 : 1], ['gain', 'Kite thumb', ['Calm', 'Normal', 'Quick'], [0.8, 1, 1.3].indexOf(s.gain)], ['help', 'Landing help', ['Off', 'Light', 'Strong'], s.help], ['forget', 'Show lessons again', st.forgot ? 'check' : 'restart']];
      const rh = 58, step = 68, at = slide('settings', one ? rows.length * step + PAD - 10 + 24 - H : 0, dt, x0, 0, W, H, true); open(c, railW(), 0, W, H);
      rows.forEach(([id, name, v, i], n) => {
        const x = one ? x0 : x0 + (n > 4 ? 1 : 0) * (w + gap), y = PAD + (one ? n : n % 5) * step - at, r = x + w - 14, mid = y + rh / 2, key = 'set:' + id; if (y > H || y + rh < 0) return;
        sink(c, key, x, y, w, rh, down => { box(c, x, y, w, rh, PAD, down ? mix(tone, CREAM, 0.2) : alpha(tone, 0.9)); drawIcon(c, id, x + 27, mid, 23, SOFT); text(c, name, x + 50, mid + 5, BOLD);
          if (typeof v === 'boolean') toggle(c, r, mid, v); else if (Array.isArray(v)) { text(c, v[i], r, mid + 1, BOLD, PEACH, 'right'); v.forEach((_, j) => box(c, r - (v.length - j) * 15 + 4, mid + 10, 11, 4, 2, j === i ? CORAL : alpha(CREAM, 0.28))); } else drawIcon(c, v, r - 12, mid, 22, PEACH, 2.2); }); hit(key, x, y - 4, w, rh + 8);
      });
      text(c, st.version, one ? x0 + w : W - inset, one ? PAD + rows.length * step + 14 - at : H - PAD - 4, TINY, DIM, 'right'); shut(c);
    },

    pause(c, W, H, dt, st) {
      fade = Math.min(1, fade + dt * 5); c.fillStyle = alpha(ink, 0.42 * fade); c.fillRect(0, 0, W, H);
      const w = Math.min(332, W - inset * 2), x = W - inset - w, y = 20, X = x + PAD, i = w - PAD * 2, third = (i - 16) / 3, h = 80; box(c, x, y, w, 360, PAD, alpha(ink, 0.82));
      text(c, st.name, X + 2, y + 38, F(700, 22)); if (st.left != null) text(c, st.left, X + 2, y + 59, BODY, SOFT);
      button(c, 'resume', 'Carry on', X, y + 76, i, { main: true, h: 72, icon: 'play', big: 30 });
      const row = (list, Y) => list.forEach(([id, name, icon, off], j) => button(c, id, name, X + j * (third + 8), Y, third, { h, icon, stack: true, off }));
      row([['restart', 'Restart', 'restart'], ...(st.practice ? [] : [['moves', 'Moves', 'moves']]), ['leave', st.practice ? 'Moves' : 'Leave', 'leave']], y + 164); row([['set:music', 'Music', 'music', !st.set.music], ['set:sound', 'Sound', 'sound', !st.set.sound], ['set:buzz', 'Vibration', 'buzz', !st.set.buzz]], y + 252);
    },

    result(c, W, H, dt, r) {
      // The whole panel fades in as one sheet, in its place: see `shown`. Only the medals and the line move after that.
      fade = Math.min(1, fade + dt * 0.8); const w = Math.min(424, W - inset * 2), x = W - inset - w, y = 16, X = x + 20, i = w - 40; c.save();
      box(c, x, y, w, H - 32, PAD, alpha(ink, 0.86)); text(c, r.title, X, y + 38, BIG); text(c, r.line, X, y + 60, BODY, SOFT);
      if (r.goals) r.goals.forEach(([icon, val, on], j) => { const col = X + i * (j + 0.5) / 3, a = clamp(fade * 5 - 1.6 - j, 0, 1); medal(c, col, y + 97, 19 + 5 * Math.sin(Math.PI * a) * (on ? 1 : 0), icon, on && a > 0.3); text(c, val, col, y + 133, BOLD, on ? GOLD : SOFT, 'center'); });
      if (r.trace?.length) strip(c, r, X, y + 146, i, 42, clamp(fade * 1.5 - 0.2, 0, 1));
      if (r.tip) { drawIcon(c, MOVES[r.tip.move]?.id || 'moves', X + 16, y + 225, 30, PEACH, 2); const l = wrap(c, r.tip.text, BODY, i - 46); l.forEach((q, j) => text(c, q, X + 44, y + 230 - (l.length - 1) * 9 + j * 18, BODY)); }
      else r.facts.forEach(([icon, v, n], j) => { const fx = X + i * (j + 0.5) / 4; drawIcon(c, icon, fx, y + 206, 19, SOFT); text(c, v, fx, y + 234, HEAD, CREAM, 'center'); text(c, n, fx, y + 251, F(400, 13), SOFT, 'center'); });
      c.restore();
      { const by = y + H - 32 - 84, small = r.shelter ? 70 : 76, side = [...(r.next || r.shelter ? [['again', r.shelter ? 'Restart' : 'Again', 'restart']] : []), ...(r.tip ? [['learn', 'Show me', 'moves']] : []), ['leave', 'Leave', 'leave']], wm = i - side.length * (small + 8);
        button(c, r.next ? 'next' : r.shelter ? 'shelter' : 'again', r.next ? 'Next' : r.shelter ? 'Ride on' : r.whole ? 'Whole way' : 'Again', X, by, wm, { main: true, h: 68, icon: r.next || r.shelter ? 'next' : 'restart', big: 26, sub: r.shelter ? 'From shelter' : null }); side.forEach(([id, name, icon], j) => button(c, id, name, X + wm + 8 + j * (small + 8), by, small, { h: 68, stack: true, icon })); }
    },

    hud(c, W, H, sim, st) {
      const def = sim.course.def, T = def.look.hud || CREAM, w = Math.min(330, W * 0.36), x = W / 2 - w / 2, len = sim.course.len, y = 22;
      // a breath of shade under the readings, so they show on cloud and snow alike
      if (!shadeH || shadeH.ink !== ink) { shadeH = c.createLinearGradient(0, 0, 0, 70); const k = pale ? def.look.snow[0] : ink; shadeH.addColorStop(0, alpha(k, pale ? 0.45 : 0.34)); shadeH.addColorStop(1, alpha(k, 0)); shadeH.ink = ink; } c.globalAlpha = st.show; c.fillStyle = shadeH; c.fillRect(0, 0, W, 70);
      c.globalAlpha = 0.9 * st.show;
      if (def.endless) text(c, `${Math.floor(sim.x)} m`, W / 2, y + 7, HEAD, T, 'center');
      else { const u = clamp(sim.x / len, 0, 1); box(c, x, y - 1.5, w, 3, 1.5, alpha(T, 0.28)); box(c, x, y - 1.5, w * u, 3, 1.5, alpha(T, 0.85)); if (def.storm) box(c, x, y - 3.5, w * clamp(sim.storm / len, 0, 1), 7, 3.5, '#93b1ab'); c.fillStyle = T; for (const [a] of sim.course.rests) if (a > 150 && a < len - 220) { c.globalAlpha = (sim.x > a ? 1 : 0.6) * st.show; const X = x + w * a / len; c.beginPath(); c.moveTo(X - 6, y - 4); c.lineTo(X, y - 14); c.lineTo(X + 6, y - 4); c.fill(); } c.globalAlpha = 0.9 * st.show; if (st.ghost != null) { c.strokeStyle = T; c.lineWidth = 1.6; c.beginPath(); c.arc(x + w * clamp(st.ghost / len, 0, 1), y, 4, 0, TAU); c.stroke(); } if (!def.practice) drawIcon(c, 'hut', x + w + 1, y - 4, 16, T, 2.3); c.fillStyle = CORAL; c.beginPath(); c.arc(x + w * u, y, 5, 0, TAU); c.fill(); }
      if (st.split) { const a = clamp((sim.t - st.split.at) * 5, 0, 1) * clamp((3.4 - sim.t + st.split.at) * 2, 0, 1); if (a > 0) { c.globalAlpha = a * st.show; c.font = BOLD; const q = c.measureText(st.split.text).width + 24; box(c, W / 2 - q / 2, y + 11, q, 24, 12, alpha(ink, 0.6)); text(c, st.split.text, W / 2, y + 28, BOLD, st.split.good ? GOLD : CREAM, 'center'); c.globalAlpha = 0.9 * st.show; } }
      // left: speed, and the streak that feeds it. Right: hearts, one for each fall you can still afford, and lights.
      text(c, String(Math.round(Math.hypot(sim.vx, sim.vy) * 3.6)), x - 48, y + 7, HEAD, T, 'right'); text(c, 'km/h', x - 44, y + 7, TINY, alpha(T, 0.7));
      if (sim.streak) for (let i = 0; i < 6; i++) { const X = x - 66 + i * 9, on = i < sim.streak; c.globalAlpha = (on ? 0.95 : 0.25) * st.show; c.strokeStyle = on ? CORAL : T; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, y + 20); c.lineTo(X + 3, y + 14); c.stroke(); }
      if (heart.sim !== sim) { Object.assign(heart, { sim, n: sim.ropes, t: 0, d: 0 }); note = null; } if (sim.ropes !== heart.n) { heart.d = sim.ropes - heart.n; heart.n = sim.ropes; heart.t = 1; } heart.t = Math.max(0, heart.t - (st.dt || 0) * 1.1);
      if (!def.practice) {
        // u runs from 0 as a heart comes or goes. A lost one jolts, swells and splits where it stood; a new one just settles into its place.
        const u = heart.t ? 1 - heart.t : 1, gone = heart.d < 0 && u < 1, back = heart.d > 0 && u < 1, at = i => x + w + 36 + i * 19, jolt = gone && u < 0.22 ? Math.sin(u * 150) * 2.2 : 0;
        if (gone) { const q = c.createRadialGradient(at(1), y, 4, at(1), y, 54); q.addColorStop(0, alpha('#ff2d22', 0.55)); q.addColorStop(1, alpha('#ff2d22', 0)); c.globalAlpha = (1 - u) * st.show; c.fillStyle = q; c.fillRect(at(1) - 54, y - 54, 108, 108); }
        for (let i = 0; i < 3; i++) { const on = i < sim.ropes, mine = back && i === sim.ropes - 1; c.globalAlpha = (on ? (mine ? clamp(u * 4, 0, 1) : 1) : 0.5) * st.show; drawIcon(c, 'heart', at(i) + jolt, y, on ? 16 * (mine ? 1 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 1.6)) : 1) : 16, on ? CORAL : T, 2, on); }
        if (gone) { const X = at(sim.ropes) + jolt + 4 * smooth(0, 0.14, u), grow = 16 * (1 + 0.7 * smooth(0, 0.14, u)), f = clamp((u - 0.24) / 0.76, 0, 1); c.globalAlpha = (1 - f * f) * st.show; for (const s of [-1, 1]) { c.save(); c.translate(X + s * 9 * f, y + 30 * f * f); c.rotate(s * 0.7 * f); c.beginPath(); c.moveTo(0, -20); c.lineTo(2.4, -5); c.lineTo(-2.4, 0); c.lineTo(2.4, 5); c.lineTo(0, 20); c.lineTo(s * 22, 20); c.lineTo(s * 22, -20); c.clip(); drawIcon(c, 'heart', 0, 0, grow, u < 0.14 ? '#ffffff' : CORAL, 2, true); c.restore(); } }
        // Past a shelter: its tent stands beside the hearts for a moment. You can start again from there.
        if (note?.kind === 'shelter') { c.globalAlpha = 0.95 * clamp(note.t * 4, 0, 1) * clamp((2.4 - note.t) * 2, 0, 1) * st.show; drawIcon(c, 'tent', at(3) + 6, y - 1, 18, '#ffb45e', 2.2); }
      }
      c.globalAlpha = 0.9 * st.show; c.fillStyle = def.look.light; c.beginPath(); c.arc(x + w + 34, y + 20, 3.6, 0, TAU); c.fill(); text(c, String(sim.lights), x + w + 44, y + 25, TINY, T);
      c.globalAlpha = 0.8 * st.show; c.fillStyle = T; c.beginPath(); c.roundRect(W - inset - 18, y - 9, 5, 18, 1.5); c.roundRect(W - inset - 8, y - 9, 5, 18, 1.5); c.fill(); c.globalAlpha = 1; hits.push({ id: 'pause', x: W - inset - 48, y: 0, w: 66 + inset, h: 62 });
    },

    /** A shelter passed, or a heart gone. What changed shows in the row of hearts itself, never in the middle of the ride. */
    tell(kind, v, def) { if (!def.practice) note = { kind, v, t: 0 }; },
    /** A heart lost: red closes in from the sides for a moment. */
    notice(c, W, H, dt) {
      const n = note; if (!n) return; n.t += dt; if (n.t > 2.4) { note = null; return; } if (n.kind !== 'heart') return; const u = n.t;
      if (!red || red.W !== W) { red = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.6); red.addColorStop(0, alpha('#e0201c', 0)); red.addColorStop(1, alpha('#e0201c', 0.8)); red.W = W; }
      c.globalAlpha = clamp(u * 8, 0, 1) * clamp((2 - u) * 2.5, 0, 1) * Math.exp(-Math.max(0, u - 0.35) * 1.9); c.fillStyle = red; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    },

    /** The first seconds of a crossing: where you are, and which medals are still to be won. */
    intro(c, W, H, def, t, flags) {
      const a = clamp((t - 0.25) * 2.6, 0, 1) * clamp((3.3 - t) * 2, 0, 1); if (a <= 0) return; const T = def.look.hud || CREAM, up = 8 * (1 - ease(3, t)), edge = q => { c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = alpha(pale ? def.look.snow[0] : ink, 0.45); c.strokeText(q[0], W / 2, q[1]); };
      c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.font = F(700, 34); edge([def.name, 98 + up]); text(c, def.name, W / 2, 98 + up, F(700, 34), T, 'center'); c.font = BOLD; edge([def.sub, 121 + up]); text(c, def.sub, W / 2, 121 + up, BOLD, T, 'center');
      if (!def.endless) MEDALS.forEach(([icon], j) => { const X = W / 2 + (j - 1) * 34; if (!flags[j]) { c.fillStyle = alpha(ink, 0.5); c.beginPath(); c.arc(X, 146 + up, 13, 0, TAU); c.fill(); } medal(c, X, 146 + up, 13, icon, flags[j]); }); c.restore();
    },
    /** After a pause: the ride holds still until your kite thumb is back on the glass. */
    ready(c, W, H, input, swap) { const s = 'Put your kite thumb down to ride', y = H * 0.3; c.font = HEAD; const w = c.measureText(s).width + 44; box(c, W / 2 - w / 2, y - 28, w, 44, PAD, alpha(ink, 0.62)); text(c, s, W / 2, y + 1, HEAD, CREAM, 'center'); self.zones(c, W, H, input, 2, swap, { left: null, right: null }); },

    /** Lesson text and a ghost thumb that shows the move. */
    coach(c, W, H, k, t, swap) {
      if (!k.text) return;
      const lines = wrap(c, k.text, F(600, 19), Math.min(520, W * 0.62)), h = 20 + lines.length * 25, wd = Math.max(...lines.map(l => c.measureText(l).width)) + 44;
      box(c, W / 2 - wd / 2, 62, wd, h, PAD, DARK + '.62)'); lines.forEach((l, i) => text(c, l, W / 2, 62 + 28 + i * 25, F(600, 19), CREAM, 'center'));
      const spot = (g, x) => {
        let X = x, Y = H * 0.68, r = 25, ring = 0; const u = (t * 0.9) % 1;
        const go = Math.sin(Math.min(1, u * 1.7) * Math.PI / 2);
        if (g.mode === 'to') Y = H * 0.66 + (g.to ? -1 : 1) * (go * 78 - 39);
        if (g.mode === 'hold') ring = u; if (g.mode === 'held') { r = 22; ring = 0.02; } if (g.mode === 'release') { r = 25 + u * 12; c.globalAlpha = 1 - u; }
        if (g.mode === 'flick') X -= 46 * go; if (g.mode === 'forward') X += 44 * go; if (g.mode === 'back') X -= 40 * go;
        c.fillStyle = alpha(CREAM, 0.34); c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.stroke();
        if (ring) { c.globalAlpha = 1 - ring; c.beginPath(); c.arc(X, Y, r + ring * 24, 0, TAU); c.stroke(); } c.globalAlpha = 1;
      };
      if (k.left) spot(k.left, W * (swap ? 0.88 : 0.12)); if (k.right) spot(k.right, W * (swap ? 0.12 : 0.88));
    },

    /** On the very first rides: where each thumb goes. Each side fades once that thumb is down. */
    zones(c, W, H, input, t, swap, k, T = CREAM) {
      const a = clamp(t * 1.2, 0, 1) * clamp(9 - t, 0, 1); if (a <= 0) return; const y = H * 0.68;
      for (const [Q, x, name, up, busy] of [[input.R, W * (swap ? 0.12 : 0.88), 'Kite', true, k.right], [input.L, W * (swap ? 0.88 : 0.12), 'Skis', false, k.left]]) {
        zoneA[name] = lerp(zoneA[name] ?? 1, Q.on ? 0 : 1, 0.12); const q = a * zoneA[name]; if (q < 0.02) continue; if (busy) { c.globalAlpha = q; const w = 58; box(c, x - w / 2, y - 104, w, 26, 13, alpha(ink, 0.55)); text(c, name, x, y - 86, BOLD, CREAM, 'center'); c.globalAlpha = 1; continue; }
        c.globalAlpha = 0.5 * q; c.fillStyle = ink; c.beginPath(); c.arc(x, y, 58, 0, TAU); c.fill(); T = CREAM; c.globalAlpha = 0.6 * q; c.strokeStyle = T; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke();
        c.beginPath(); for (const s of [-1, 1]) { const o = 40 * s, h = 6 * s; if (up) { c.moveTo(x - 7, y + o); c.lineTo(x, y + o + h); c.lineTo(x + 7, y + o); } else { c.moveTo(x + o, y - 7); c.lineTo(x + o + h, y); c.lineTo(x + o, y + 7); } } c.stroke(); c.globalAlpha = 0.9 * q; text(c, name, x, y + 5, BOLD, T, 'center'); c.globalAlpha = 1;
      }
    },
    touches(c, input, T = CREAM) {
      for (const Q of [input.L, input.R]) if (Q.on) { c.fillStyle = T; c.strokeStyle = T; c.lineWidth = 1.4; c.globalAlpha = 0.1; c.beginPath(); c.arc(Q.x, Q.y, 32, 0, TAU); c.fill(); c.globalAlpha = 0.24; c.stroke(); c.globalAlpha = 1; }
    },

    // ---- presses
    down(x, y, id) {
      if (owner != null && owner !== id) return null;   // one finger at a time
      owner = id; moved = 0; const h = [...hits].reverse().find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); pressed = h?.id ?? null; box0 = h;
      const s = Object.values(slides).find(q => q.seen && x >= q.box[0] && x <= q.box[0] + q.box[2] && y >= q.box[1] && y <= q.box[1] + q.box[3]); drag = s ? { s, id, x, y } : null; if (s) { s.v = 0; s.to = null; } return pressed;
    },
    move(x, y, id, dt) {
      if (owner !== id) return; if (box0 && (x < box0.x - 12 || x > box0.x + box0.w + 12 || y < box0.y - 12 || y > box0.y + box0.h + 12)) pressed = null;   // sliding off a button lets it go
      if (!drag) return; const { s } = drag, d = s.vert ? y - drag.y : x - drag.x; moved += Math.hypot(x - drag.x, y - drag.y); drag.x = x; drag.y = y; if (moved > 9) pressed = null; if (s.max <= 0) return; s.at -= d * (s.at < 0 || s.at > s.max ? 0.4 : 1); s.v = lerp(s.v, -d / Math.max(0.006, dt), 0.4); },
    up(id) { if (owner !== id) return null; owner = null; drag = null; const p = pressed; pressed = null; return p; },
    /** Bring a move into view in the list. */
    showRow(i, H) { const s = slides.moves ||= { at: 0, v: 0 }; s.to = clamp(i * 48 - H / 2 + 32, 0, Math.max(0, MOVES.length * 48 + 16 - H)); },
    nightNeeds: NIGHT_NEEDS,
  };
  return self;
}
