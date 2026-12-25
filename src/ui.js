// Menus and the little that is shown while riding, all drawn on the same canvas as the game.
//
// One system: the landscape is the backdrop, a rail of icons goes straight from page to page,
// panels take their colour from the sky behind. Four sizes of type (26, 19, 15, 13), steps of 8,
// corners of 16. Coral is the one thing to press next, gold is what you have won.
// Nothing you can press is smaller than 46 units on a screen 400 units high.
import { clamp, lerp, ease, hash, mix, alpha, TAU } from './util.js';
import { CORAL, CREAM, WINGS, scarfFor } from './view.js';
import { makeSky } from './sky.js';
import { KITE_LIST, NIGHT_NEEDS, OPEN_ALL } from './save.js';
import { LEVELS } from './levels.js';
import { KITES } from './sim.js';
import { MOVES } from './moves.js';
import { RELICS, HOW } from './relics.js';
import { drawIcon } from './icons.js';

const F = (w, s) => `${w} ${s}px Archivo, system-ui, sans-serif`;
const BIG = F(700, 26), HEAD = F(700, 19), BODY = F(400, 15), BOLD = F(600, 15), TINY = F(600, 13);
const DARK = 'rgba(4,12,16,', SOFT = alpha(CREAM, 0.78), DIM = alpha(CREAM, 0.45), PEACH = '#ffb39a', GOLD = '#ffd98c', ONCORAL = '#1a0a0c', PAD = 16, RAIL = 72;
const PAGES = [['crossings', 'Crossings'], ['moves', 'Moves'], ['kites', 'Kites'], ['finds', 'Finds'], ['settings', 'Settings']];
export const MEDALS = [['hut', 'Reach the hut'], ['flow', 'Half the way in flow'], ['whole', 'No falls or crashes']];
export const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const relicHow = (d, j) => d.phrases.filter(p => p[0] === 'relic')[j]?.[1];

export function makeUI() {
  let hits = [], pressed = null, owner = null, box0 = null, drag = null, moved = 0, fade = 0, edge = 0, inset = 30, tone = '#10242c', ink = '#040c10', deep = '#10242c', tallest = null, pale = false, shadeH = null;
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

  /** main: coral. stack: the icon sits over a small label. */
  function button(c, id, label, x, y, w, o = {}) {
    const h = o.h || 48, r = o.stack ? 16 : h / 2, col = o.main ? ONCORAL : CREAM;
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
  const canopy = (c, r, top, main) => { for (const [o, q, col] of [[0.95, -0.02, main], [0.95, 0.52, top]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-r, r * 0.4); c.bezierCurveTo(-r * 0.95, -r * o, r * 0.95, -r * o, r, r * 0.4); c.bezierCurveTo(r * 0.72, -r * q, -r * 0.72, -r * q, -r, r * 0.4); c.fill(); } };
  /** The rider hanging from a kite, small: scarf and helmet in their own colour. */
  const hanger = (c, x, y, own, t) => { c.save(); c.translate(x, y); c.rotate(0.25); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = own; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-1, 7); c.quadraticCurveTo(-9, 4 + 2 * Math.sin(t * 5), -19, 7 + 2 * Math.sin(t * 5 + 1.5)); c.stroke(); c.strokeStyle = ink; c.lineWidth = 6.5; c.beginPath(); c.moveTo(-0.5, 9); c.lineTo(-2, 17); c.stroke(); c.lineWidth = 4.4; c.beginPath(); c.moveTo(-2, 18); c.lineTo(3, 23); c.lineTo(0, 29); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(0, 9); c.lineTo(0, 0); c.stroke(); c.fillStyle = own; c.beginPath(); c.arc(0, 3.4, 4, 0, TAU); c.fill(); c.strokeStyle = CORAL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-12, 31); c.lineTo(11, 31); c.lineTo(15, 28.5); c.stroke(); c.restore(); };
  /** One to four small peaks: how hard a crossing is. */
  const peaks = (c, x, y, n) => { for (let i = 0; i < 4; i++) { c.fillStyle = i < n ? CREAM : alpha(CREAM, 0.3); c.beginPath(); c.moveTo(x + i * 13, y); c.lineTo(x + 5.5 + i * 13, y - 10); c.lineTo(x + 11 + i * 13, y); c.fill(); } };

  const railW = () => edge + RAIL, calm = q => mix(ink, deep, q);   // plain panels, for words that sit beside a moving scene
  /** The dimmed landscape and the rail. Gives back where the page begins. */
  function page(c, W, H, dt, at, o = {}) {
    fade = Math.min(1, fade + dt * 4); if (!o.clear) { c.fillStyle = alpha(ink, 0.62); c.fillRect(0, 0, W, H); }
    const w = railW(), mid = edge + RAIL / 2; c.fillStyle = o.clear ? calm(0.1) : alpha(ink, 0.5); c.fillRect(0, 0, w, H);
    sink(c, 'back', mid - 24, 8, 48, 44, down => { if (down) box(c, mid - 26, 8, 52, 44, PAD, alpha(CREAM, 0.16)); drawIcon(c, 'back', mid, 30, 26, CREAM, 2.2); }); hit('back', 0, 0, w, 57);
    if (!o.held) PAGES.forEach(([id, name], i) => { const y = 58 + i * 68, on = id === at; sink(c, id, mid - 32, y, 64, 62, down => { if (on || down) box(c, mid - 32, y, 64, 62, PAD, alpha(CREAM, on ? 0.14 : 0.2)); drawIcon(c, id, mid, y + 23, 27, on ? CORAL : CREAM); text(c, name, mid, y + 52, F(600, 12.5), on ? CREAM : SOFT, 'center'); }); if (!on) hit(id, 0, y - 1, w, 68); });
    return w + PAD;
  }
  /** Glide a list along with the finger, and let it settle softly at the ends. */
  function slide(id, max, dt, x, y, w, h, vert) {
    const s = slides[id] ||= { at: 0, v: 0 }; s.max = Math.max(0, max); s.vert = vert; s.box = [x, y, w, h]; s.seen = true;
    if (drag?.s !== s) { if (s.to != null) { s.at = lerp(s.at, s.to, ease(10, dt)); if (Math.abs(s.at - s.to) < 0.5) s.to = null; } s.at += s.v * dt; s.v *= Math.exp(-dt * 3.2); if (s.at < 0) s.at = lerp(s.at, 0, ease(14, dt)); if (s.at > s.max) s.at = lerp(s.at, s.max, ease(14, dt)); }
    return s.at;
  }

  /** A poster of a crossing: its own sky, lights and snow, tall enough to hold its name. */
  function poster(def, w, h, s) {
    const cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    const c = cv.getContext('2d'), sky = makeSky(def.look), S = def.look.snow, k = h / 330; c.scale(s, s);
    c.save(); c.scale(k, k); const W = w / k, H = 330;
    sky.resize(W, H * 0.92, s * k); for (let i = 0; i < 30; i++) sky.draw(c, i === 29 ? 0.3 : 0.2, 40 + hash(def.seed) * 90, def.seed * 900, 0.9);
    sky.ridges(c, def.seed * 40, -14);
    const y = (x, b) => H - 134 + 15 * Math.sin(x / 62 + def.seed + b * 0.12) + 5 * Math.sin(x / 25 + def.seed * 2);
    [0, 8, 26, 50].forEach((d, b) => { c.fillStyle = S[b]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, y(x, b) + d); c.lineTo(W + 6, H); c.fill(); });
    const X = W * 0.3, Y = y(X, 0); c.strokeStyle = CREAM; c.lineWidth = 0.9; c.beginPath(); c.moveTo(X + 48, Y - 78); c.lineTo(X + 4, Y - 15); c.lineTo(X + 74, Y - 46); c.stroke();
    c.fillStyle = CORAL; c.beginPath(); c.moveTo(X + 46, Y - 80); c.bezierCurveTo(X + 72, Y - 88, X + 88, Y - 66, X + 75, Y - 44); c.bezierCurveTo(X + 74, Y - 62, X + 64, Y - 74, X + 46, Y - 80); c.fill();
    c.strokeStyle = def.look.ink || '#04100f'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y - 2); c.lineTo(X + 2, Y - 8); c.lineTo(X - 4, Y - 13); c.lineTo(X - 7, Y - 20); c.stroke(); const own = scarfFor('ember', def.look); c.strokeStyle = own; c.lineWidth = 2.8; c.beginPath(); c.moveTo(X - 6, Y - 22); c.quadraticCurveTo(X - 14, Y - 25, X - 24, Y - 21); c.stroke(); c.fillStyle = own; c.beginPath(); c.arc(X - 5, Y - 27, 4.2, 0, TAU); c.fill(); c.strokeStyle = CORAL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X - 13, Y - 1); c.lineTo(X + 12, Y - 1); c.stroke();
    c.restore(); return cv;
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
    begin(ins, look) { hits = []; for (const k in slides) slides[k].seen = false; edge = ins || 0; inset = Math.max(20, edge); if (look) { ink = look.ink || '#04100f'; pale = !!look.hud; deep = look.snow[4]; tone = mix(ink, deep, 0.5); } },
    enter() { fade = 0; pressed = null; owner = null; drag = null; hits = []; for (const k in slides) slides[k].v = 0; },
    get fade() { return fade; },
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
        const img = d.img ||= (st.budget-- > 0 ? poster(d.def, cw, ch, st.scale) : null), dk = d.def.look.ink || '#04100f', got = d.finds ? d.finds.filter(Boolean).length : 0;
        sink(c, id, x, y, cw, ch, () => {
          c.save(); c.beginPath(); c.roundRect(x, y, cw, ch, PAD); c.fillStyle = d.def.look.snow[4]; c.fill(); c.clip(); if (img) c.drawImage(img, x, y, cw, ch);
          const g = c.createLinearGradient(0, y + ch - 150, 0, y + ch); g.addColorStop(0, alpha(dk, 0)); g.addColorStop(0.5, alpha(dk, 0.7)); g.addColorStop(1, alpha(dk, 0.9)); c.fillStyle = g; c.fillRect(x, y + ch - 150, cw, 150); if (!d.open) { c.fillStyle = alpha(dk, 0.55); c.fillRect(x, y, cw, ch); drawIcon(c, 'lock', x + cw / 2, y + 130, 40, CREAM); }
          if (!d.def.endless) { box(c, x + 10, y + 10, 70, 26, 13, alpha(dk, 0.5)); peaks(c, x + 20, y + 28, Math.ceil((i + 1) / 2)); box(c, x + cw - 72, y + 10, 62, 26, 13, alpha(dk, 0.5)); drawIcon(c, 'finds', x + cw - 58, y + 23, 17, got ? GOLD : CREAM); text(c, `${got}/3`, x + cw - 20, y + 28, TINY, got ? GOLD : CREAM, 'right'); }
          text(c, d.def.name, x + 14, y + ch - 54, HEAD);
          if (!d.open) para(c, d.why, x + 14, y + ch - 34, TINY, cw - 28, 16, SOFT); else if (d.def.endless) text(c, d.best ? `Best ${d.best}` : 'A new road every day', x + 14, y + ch - 24, TINY, SOFT); else MEDALS.forEach(([icon], j) => medal(c, x + 27 + j * 31, y + ch - 26, 13, icon, d.flags[j]));
          if (d.best && !d.def.endless) { text(c, d.best, x + cw - 14, y + ch - 21, BOLD, CREAM, 'right'); c.font = BOLD; drawIcon(c, 'clock', x + cw - 25 - c.measureText(d.best).width, y + ch - 26, 15, SOFT, 2.2); }
          c.restore(); if (got === 3 && d.flags.filter(Boolean).length === 3) ring(c, x, y, cw, ch, PAD, GOLD, 3);
        }); if (d.open) hit(id, x, y, cw, ch);
      });
      shut(c);
    },
    reveal(i, W) { const s = slides.crossings ||= { at: 0, v: 0 }, room = W - railW() - PAD - inset; s.at = clamp(i * 208 - (room - 196) / 2, 0, Math.max(0, (LEVELS.length + 1) * 208 - 12 - room)); s.v = 0; s.to = null; },

    /** The guide: a list on the left, and on the right the move itself, ridden for real. */
    moves(c, W, H, dt, st) {
      const x0 = page(c, W, H, dt, 'moves', { clear: true, held: st.held }) - PAD, lw = self.guideW(W) - RAIL, row = 48, m = MOVES[st.move], show = st.show;
      c.fillStyle = calm(0.32); c.fillRect(x0, 0, lw, H);
      const at = slide('moves', MOVES.length * row + 16 - H, dt, x0, 0, lw, H, true); open(c, x0, 0, lw, H);
      MOVES.forEach((q, i) => { const y = 8 + i * row - at, id = 'move:' + i, on = i === st.move, col = on ? ONCORAL : CREAM; if (y > H || y + row < 0) return; sink(c, id, x0 + 6, y, lw - 12, row, down => { if (on || down) box(c, x0 + 6, y + 1, lw - 12, row - 2, 14, on ? CORAL : alpha(CREAM, 0.18)); drawIcon(c, q.id, x0 + 25, y + row / 2, 21, col, 2.1); text(c, q.name, x0 + 43, y + row / 2 + 5, BOLD, col); if (st.known[q.id]) drawIcon(c, 'check', x0 + lw - 18, y + 14, 13, on ? ONCORAL : GOLD, 3.4); }); hit(id, x0, y, lw, row); });
      shut(c);
      const px = x0 + lw, right = W - Math.max(PAD, edge), tx = px + PAD, wide = W - px > 440, bw = 106, tw = right - tx - (wide ? bw + PAD : 0), lay = q => { const how = wrap(c, q.how, BOLD, tw), when = wrap(c, q.when, BODY, tw); return { how, when, h: (wide ? 0 : 50) + 38 + (how.length + when.length) * 19 + 14 }; };
      // One height for every move, so the page doesn't jump as you go down the list.
      if (tallest?.tw !== tw) tallest = { tw, h: Math.max(...MOVES.map(q => lay(q).h)) }; const { how, when } = lay(m), y = H - tallest.h;
      c.fillStyle = calm(0.18); c.fillRect(px, y, W - px, tallest.h); text(c, m.name, tx, y + 28, HEAD); how.forEach((l, i) => text(c, l, tx, y + 50 + i * 19, BOLD)); when.forEach((l, i) => text(c, l, tx, y + 50 + (how.length + i) * 19, BODY, SOFT));
      button(c, 'try', 'Try it', right - bw, wide ? y + (tallest.h - 48) / 2 : H - 56, bw, { main: true, h: 48, icon: 'play' }); if (show) self.pads(c, tx, 16, right - tx, show, st.set.swap);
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
        sink(c, id, x, y, w, h, down => {
          box(c, x, y, w, h, PAD, down ? mix(tone, CREAM, 0.2) : alpha(tone, 0.9)); if (on) { ring(c, x, y, w, h, PAD, CORAL, 3); c.fillStyle = CORAL; c.beginPath(); c.arc(x + w - 22, y + 22, 12, 0, TAU); c.fill(); drawIcon(c, 'check', x + w - 22, y + 22, 17, ONCORAL, 3); }
          const r = [48, 39, 60, 51][i] * Math.min(1, w / 176); c.save(); c.globalAlpha = free ? 1 : 0.35; c.translate(x + w / 2, y + 82); c.rotate(-0.25 + 0.05 * Math.sin((st.now || 0) * 1.4 + i)); c.strokeStyle = CREAM; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-r, r * 0.4); c.lineTo(0, 66); c.lineTo(r, r * 0.4); c.stroke(); canopy(c, r, col.top, col.main); hanger(c, 0, 66, scarfFor(k.id), (st.now || 0) + i); c.restore();
          text(c, k.name, x + 14, y + 203, HEAD); para(c, free ? k.text : `Win ${k.need} medals`, x + 14, y + 224, BODY, w - 24, 18, SOFT);
          if (free) [['speed', (q.pull - 0.84) / 0.33], ['float', (q.lift - 0.92) / 0.38], ['turn', (q.quick - 5) / 16]].forEach(([s, v], j) => { const Y = y + h - 86 + j * 29, bx = x + 86, bw = w - 100; drawIcon(c, s, x + 24, Y, 18, SOFT, 2.1); text(c, ['Speed', 'Float', 'Turn'][j], x + 40, Y + 5, TINY, SOFT); box(c, bx, Y - 3, bw, 6, 3, alpha(CREAM, 0.2)); box(c, bx, Y - 3, bw * clamp(v, 0.12, 1), 6, 3, col.main); });
        }); if (free) hit(id, x, y, w, h);
      });
      shut(c);
    },

    /** The shelf at home: what the Vesper party left on each crossing, or a hint where to look. */
    finds(c, W, H, dt, st) {
      const cw = 272, gap = 12, y = PAD, ch = H - PAD * 2, x0 = page(c, W, H, dt, 'finds'), room = W - x0 - inset, at = slide('finds', LEVELS.length * (cw + gap) - gap - room, dt, x0 - PAD, 0, W, H); open(c, railW(), 0, W, H);
      LEVELS.forEach((d, i) => {
        const x = x0 + i * (cw + gap) - at, own = st.finds[d.id] || [], n = own.filter(Boolean).length; if (x > W || x + cw < railW()) return; const L = d.look, dk = L.ink || '#04100f'; box(c, x, y, cw, ch, PAD, alpha(mix(dk, L.snow[4], 0.55), 0.95));
        c.save(); c.beginPath(); c.roundRect(x, y, cw, 42, [PAD, PAD, 0, 0]); c.clip(); const g = c.createLinearGradient(x, 0, x + cw, 0); L.sky.forEach((s, j) => g.addColorStop(j / (L.sky.length - 1), mix(s, dk, 0.42))); c.fillStyle = g; c.fillRect(x, y, cw, 42); c.restore(); if (n === 3) ring(c, x, y, cw, ch, PAD, GOLD, 3); text(c, d.name, x + 14, y + 29, HEAD); drawIcon(c, 'finds', x + cw - 52, y + 23, 18, n ? GOLD : SOFT); text(c, `${n}/3`, x + cw - 14, y + 28, TINY, n ? GOLD : SOFT, 'right');
        RELICS[d.id].forEach((r, j) => { const Y = y + 56 + j * 105, on = own[j]; box(c, x + 12, Y, 58, 58, PAD, alpha(CREAM, on ? 0.15 : 0.06)); if (on) drawIcon(c, r.icon, x + 41, Y + 29, 38, GOLD, 1.6); else drawIcon(c, 'finds', x + 41, Y + 29, 28, alpha(CREAM, 0.3), 1.6); if (on) text(c, r.name, x + 82, Y + 15, BOLD); para(c, on ? r.note : HOW[relicHow(d, j)] || '', x + 82, Y + (on ? 34 : 24), F(400, 14), cw - 94, 17, SOFT); });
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
      const w = Math.min(332, W - inset * 2), x = W - inset - w, y = 20, X = x + PAD, i = w - PAD * 2, third = (i - 16) / 3, h = 80; box(c, x, y, w, 360, 24, alpha(ink, 0.82));
      text(c, st.name, X + 2, y + 38, F(700, 22)); if (st.left != null) text(c, st.left, X + 2, y + 59, BODY, SOFT);
      button(c, 'resume', 'Carry on', X, y + 76, i, { main: true, h: 72, icon: 'play', big: 30 });
      const row = (list, Y) => list.forEach(([id, name, icon, off], j) => button(c, id, name, X + j * (third + 8), Y, third, { h, icon, stack: true, off }));
      row([['restart', 'Restart', 'restart'], ...(st.practice ? [] : [['moves', 'Moves', 'moves']]), ['leave', st.practice ? 'Moves' : 'Leave', 'leave']], y + 164); row([['set:music', 'Music', 'music', !st.set.music], ['set:sound', 'Sound', 'sound', !st.set.sound], ['set:buzz', 'Vibration', 'buzz', !st.set.buzz]], y + 252);
    },

    result(c, W, H, dt, r) {
      fade = Math.min(1, fade + dt * 1.1); const e = 1 - (1 - fade) ** 3, w = Math.min(424, W - inset * 2), x = W - inset - w + (1 - e) * 60, y = 16, X = x + 20, i = w - 40; c.save(); c.globalAlpha = e;
      box(c, x, y, w, H - 32, 24, alpha(ink, 0.86)); text(c, r.title, X, y + 38, BIG); text(c, r.line, X, y + 60, BODY, SOFT);
      if (r.goals) r.goals.forEach(([icon, val, on], j) => { const col = X + i * (j + 0.5) / 3, a = clamp(fade * 5 - 1.6 - j, 0, 1); medal(c, col, y + 97, 19 + 5 * Math.sin(Math.PI * a) * (on ? 1 : 0), icon, on && a > 0.3); text(c, val, col, y + 133, BOLD, on ? GOLD : SOFT, 'center'); });
      if (r.trace?.length) strip(c, r, X, y + 146, i, 42, clamp(fade * 1.5 - 0.2, 0, 1));
      if (r.tip) { drawIcon(c, MOVES[r.tip.move]?.id || 'moves', X + 16, y + 225, 30, PEACH, 2); const l = wrap(c, r.tip.text, BODY, i - 46); l.forEach((q, j) => text(c, q, X + 44, y + 230 - (l.length - 1) * 9 + j * 18, BODY)); }
      else r.facts.forEach(([icon, v, n], j) => { const fx = X + i * (j + 0.5) / 4; drawIcon(c, icon, fx, y + 206, 19, SOFT); text(c, v, fx, y + 234, HEAD, CREAM, 'center'); text(c, n, fx, y + 251, F(400, 13), SOFT, 'center'); });
      c.restore();
      if (fade > 0.35) { const by = y + H - 32 - 84, small = r.shelter ? 70 : 76, side = [...(r.next || r.shelter ? [['again', r.shelter ? 'Restart' : 'Again', 'restart']] : []), ...(r.tip ? [['learn', 'Show me', 'moves']] : []), ['leave', 'Leave', 'leave']], wm = i - side.length * (small + 8);
        button(c, r.next ? 'next' : r.shelter ? 'shelter' : 'again', r.next ? 'Next' : r.shelter ? 'Ride on' : r.whole ? 'Whole way' : 'Again', X, by, wm, { main: true, h: 68, icon: r.next || r.shelter ? 'next' : 'restart', big: 26, sub: r.shelter ? 'From shelter' : null }); side.forEach(([id, name, icon], j) => button(c, id, name, X + wm + 8 + j * (small + 8), by, small, { h: 68, stack: true, icon })); }
    },

    hud(c, W, H, sim, st) {
      const def = sim.course.def, T = def.look.hud || CREAM, w = Math.min(330, W * 0.36), x = W / 2 - w / 2, len = sim.course.len, y = 22;
      // a breath of shade under the readings, so they show on cloud and snow alike
      if (!shadeH || shadeH.ink !== ink) { shadeH = c.createLinearGradient(0, 0, 0, 70); const k = pale ? def.look.snow[0] : ink; shadeH.addColorStop(0, alpha(k, pale ? 0.45 : 0.34)); shadeH.addColorStop(1, alpha(k, 0)); shadeH.ink = ink; } c.globalAlpha = st.show; c.fillStyle = shadeH; c.fillRect(0, 0, W, 70);
      c.globalAlpha = 0.9 * st.show;
      if (def.endless) text(c, `${Math.floor(sim.x)} m`, W / 2, y + 7, HEAD, T, 'center');
      else { const u = clamp(sim.x / len, 0, 1); box(c, x, y - 1.5, w, 3, 1.5, alpha(T, 0.28)); box(c, x, y - 1.5, w * u, 3, 1.5, alpha(T, 0.85)); if (def.storm) box(c, x, y - 3.5, w * clamp(sim.storm / len, 0, 1), 7, 3.5, '#93b1ab'); c.fillStyle = T; for (const [a] of sim.course.rests) if (a > 150 && a < len - 220) { c.globalAlpha = (sim.x > a ? 0.95 : 0.55) * st.show; c.beginPath(); c.roundRect(x + w * a / len - 1.5, y - 5, 3, 10, 1.5); c.fill(); } c.globalAlpha = 0.9 * st.show; if (st.ghost != null) { c.strokeStyle = T; c.lineWidth = 1.6; c.beginPath(); c.arc(x + w * clamp(st.ghost / len, 0, 1), y, 4, 0, TAU); c.stroke(); } if (!def.practice) drawIcon(c, 'hut', x + w + 1, y - 4, 16, T, 2.3); c.fillStyle = CORAL; c.beginPath(); c.arc(x + w * u, y, 5, 0, TAU); c.fill(); }
      if (st.split) { const a = clamp((sim.t - st.split.at) * 5, 0, 1) * clamp((3.4 - sim.t + st.split.at) * 2, 0, 1); if (a > 0) { c.globalAlpha = a * st.show; c.font = BOLD; const q = c.measureText(st.split.text).width + 24; box(c, W / 2 - q / 2, y + 11, q, 24, 12, alpha(ink, 0.6)); text(c, st.split.text, W / 2, y + 28, BOLD, st.split.good ? GOLD : CREAM, 'center'); c.globalAlpha = 0.9 * st.show; } }
      // left: speed, and the streak that feeds it. Right: hearts, one for each fall you can still afford, and lights.
      text(c, String(Math.round(Math.hypot(sim.vx, sim.vy) * 3.6)), x - 48, y + 7, HEAD, T, 'right'); text(c, 'km/h', x - 44, y + 7, TINY, alpha(T, 0.7));
      if (sim.streak) for (let i = 0; i < 6; i++) { const X = x - 66 + i * 9, on = i < sim.streak; c.globalAlpha = (on ? 0.95 : 0.25) * st.show; c.strokeStyle = on ? CORAL : T; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, y + 20); c.lineTo(X + 3, y + 14); c.stroke(); }
      if (heart.sim !== sim) Object.assign(heart, { sim, n: sim.ropes, t: 0, d: 0 }); if (sim.ropes !== heart.n) { heart.d = sim.ropes - heart.n; heart.n = sim.ropes; heart.t = 1; } heart.t = Math.max(0, heart.t - 1 / 55);
      if (!def.practice) for (let i = 0; i < 3; i++) {
        const on = i < sim.ropes, X = x + w + 36 + i * 19, u = heart.t, mine = heart.d > 0 ? i === sim.ropes - 1 : i === sim.ropes; c.globalAlpha = (on ? 1 : 0.5) * st.show; drawIcon(c, 'heart', X, y, on && mine && heart.d > 0 ? 16 + 14 * u * Math.abs(Math.sin(u * 9)) : 16, on ? CORAL : T, 2, on);
        if (u && mine && heart.d < 0) { c.globalAlpha = u * st.show; drawIcon(c, 'heart', X, y + 46 * (1 - u) ** 2, 16 + 9 * (1 - u), CORAL, 2, true); }
      }
      c.globalAlpha = 0.9 * st.show; c.fillStyle = def.look.light; c.beginPath(); c.arc(x + w + 34, y + 20, 3.6, 0, TAU); c.fill(); text(c, String(sim.lights), x + w + 44, y + 25, TINY, T);
      c.globalAlpha = 0.8 * st.show; c.fillStyle = T; c.beginPath(); c.roundRect(W - inset - 18, y - 9, 5, 18, 1.5); c.roundRect(W - inset - 8, y - 9, 5, 18, 1.5); c.fill(); c.globalAlpha = 1; hits.push({ id: 'pause', x: W - inset - 48, y: 0, w: 66 + inset, h: 62 });
    },

    /** The first seconds of a crossing: where you are, and which medals are still to be won. */
    intro(c, W, H, def, t, flags) {
      const a = clamp((t - 0.25) * 2.6, 0, 1) * clamp((3.3 - t) * 2, 0, 1); if (a <= 0) return; const T = def.look.hud || CREAM, up = 8 * (1 - ease(3, t)), edge = q => { c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = alpha(pale ? def.look.snow[0] : ink, 0.45); c.strokeText(q[0], W / 2, q[1]); };
      c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.font = F(700, 34); edge([def.name, 98 + up]); text(c, def.name, W / 2, 98 + up, F(700, 34), T, 'center'); c.font = BOLD; edge([def.sub, 121 + up]); text(c, def.sub, W / 2, 121 + up, BOLD, T, 'center');
      if (!def.endless) MEDALS.forEach(([icon], j) => { const X = W / 2 + (j - 1) * 34; if (!flags[j]) { c.fillStyle = alpha(ink, 0.5); c.beginPath(); c.arc(X, 146 + up, 13, 0, TAU); c.fill(); } medal(c, X, 146 + up, 13, icon, flags[j]); }); c.restore();
    },
    /** After a pause: the ride holds still until your kite thumb is back on the glass. */
    ready(c, W, H, input, swap) { const s = 'Put your kite thumb down to ride', y = H * 0.3; c.font = HEAD; const w = c.measureText(s).width + 44; box(c, W / 2 - w / 2, y - 28, w, 44, 22, alpha(ink, 0.62)); text(c, s, W / 2, y + 1, HEAD, CREAM, 'center'); self.zones(c, W, H, input, 2, swap, { left: null, right: null }); },

    /** Lesson text and a ghost thumb that shows the move. */
    coach(c, W, H, k, t, swap) {
      if (!k.text) return;
      const lines = wrap(c, k.text, F(600, 19), Math.min(520, W * 0.62)), h = 20 + lines.length * 25, wd = Math.max(...lines.map(l => c.measureText(l).width)) + 44;
      box(c, W / 2 - wd / 2, 62, wd, h, 20, DARK + '.62)'); lines.forEach((l, i) => text(c, l, W / 2, 62 + 28 + i * 25, F(600, 19), CREAM, 'center'));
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
