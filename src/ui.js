// Menus and the little that is shown while riding. All of it is drawn on the same canvas as the game.
//
// The landscape is the backdrop everywhere. A rail on the left goes straight from
// one page to another, and panels take their colour from whatever sky is behind.
// Nothing you can press is smaller than 46 units on a screen 400 units high.
import { clamp, lerp, ease, hash, mix, alpha, TAU } from './util.js';
import { CORAL, CREAM, WINGS } from './view.js';
import { makeSky } from './sky.js';
import { KITE_LIST, NIGHT_NEEDS, OPEN_ALL } from './save.js';
import { LEVELS } from './levels.js';
import { KITES } from './sim.js';
import { MOVES } from './moves.js';
import { RELICS, HOW, relicCount } from './relics.js';
import { drawFind } from './drama.js';

const F = (w, s) => `${w} ${s}px Archivo, system-ui, sans-serif`;
const DARK = 'rgba(4,12,16,', SOFT = alpha(CREAM, 0.8), PEACH = '#ffb39a';
const PAGES = [['crossings', 'Crossings'], ['moves', 'Moves'], ['kites', 'Kites'], ['finds', 'Finds'], ['settings', 'Settings']];
export const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const km = m => `${(m / 1000).toFixed(1)} km`;

const relicHow = (d, j) => d.phrases.filter(p => p[0] === 'relic')[j]?.[1];

export function makeUI() {
  let hits = [], pressed = null, owner = null, box0 = null, drag = null, moved = 0, fade = 0, edge = 0, inset = 30, tone = '#10242c', ink = '#040c10', deep = '#10242c', tallest = null, pale = false;
  const slides = {};             // each scrolling list keeps its own place

  const text = (c, s, x, y, font, col = CREAM, align = 'left') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  // A press area is cut to the window it is drawn in, so nothing that has slid out of sight can be pressed.
  let port = null; const hit = (id, x, y, w, h) => { let X = x + w, Y = y + h; if (port) { x = Math.max(x, port[0]); y = Math.max(y, port[1]); X = Math.min(X, port[2]); Y = Math.min(Y, port[3]); } if (X - x > 4 && Y - y > 4) hits.push({ id, x, y, w: X - x, h: Y - y }); };
  /** Draw and press only inside this rectangle, until shut(). */
  const open = (c, x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); port = [x, y, x + w, y + h]; }, shut = c => { c.restore(); port = null; };
  /** Break a line of text to fit a width. */
  const wrap = (c, s, font, w) => { c.font = font; const out = []; let line = ''; for (const word of s.split(' ')) { const next = line ? line + ' ' + word : word; if (c.measureText(next).width > w && line) { out.push(line); line = word; } else line = next; } if (line) out.push(line); return out; };
  const para = (c, s, x, y, font, w, gap, col, align) => { const l = wrap(c, s, font, w); l.forEach((q, i) => text(c, q, x, y + i * gap, font, col, align)); return y + l.length * gap; };

  function button(c, id, label, x, y, w, o = {}) {
    const h = o.h || 48, down = pressed === id, main = o.main;
    if (main) box(c, x, y, w, h, h / 2, down ? '#ff8a74' : CORAL);
    else { box(c, x, y, w, h, h / 2, down ? alpha(CREAM, 0.3) : alpha(ink, 0.5)); c.strokeStyle = alpha(CREAM, 0.42); c.lineWidth = 1.4; c.beginPath(); c.roundRect(x + 0.7, y + 0.7, w - 1.4, h - 1.4, h / 2); c.stroke(); }
    if (o.sub) { text(c, label, x + w / 2, y + h / 2 - 1, F(700, 19), main ? '#1a0a0c' : CREAM, 'center'); text(c, o.sub, x + w / 2, y + h / 2 + 17, F(400, 14), main ? '#3d1512' : SOFT, 'center'); }
    else text(c, label, x + w / 2, y + h / 2 + 6, F(600, 17), main ? '#1a0a0c' : CREAM, 'center');
    hit(id, x - 3, y - 3, w + 6, h + 6);
  }
  const flag = (c, x, y, s, on) => {
    c.strokeStyle = CREAM; c.globalAlpha *= on ? 1 : 0.5; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s); c.stroke();
    c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x + s * 0.35, y - s * 1.05, x + s * 0.72, y - s * 0.76); c.lineTo(x, y - s * 0.5); c.closePath();
    if (on) { c.fillStyle = CORAL; c.fill(); } else { c.lineWidth = 1.2; c.stroke(); } if (!on) c.globalAlpha *= 2;
  };
  const tick = (c, x, y, col = CORAL) => { c.strokeStyle = col; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x - 1.5, y + 4); c.lineTo(x + 6, y - 5); c.stroke(); };
  const canopy = (c, r, top, main) => { for (const [o, q, col] of [[0.95, -0.02, main], [0.95, 0.52, top]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-r, r * 0.4); c.bezierCurveTo(-r * 0.95, -r * o, r * 0.95, -r * o, r, r * 0.4); c.bezierCurveTo(r * 0.72, -r * q, -r * 0.72, -r * q, -r, r * 0.4); c.fill(); } };

  /** One small drawing for each page. */
  function icon(c, id, x, y, on) {
    c.save(); c.translate(x, y); c.strokeStyle = on ? CORAL : CREAM; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    if (id === 'crossings') { c.moveTo(-12, 8); c.lineTo(-4, -5); c.lineTo(1, 2); c.lineTo(5, -3); c.lineTo(12, 8); c.closePath(); }
    else if (id === 'moves') { c.moveTo(-12, 8); c.quadraticCurveTo(-1, -17, 10, 2); c.moveTo(10, 2); c.lineTo(10.5, -5); c.moveTo(10, 2); c.lineTo(3.5, 0); }
    else if (id === 'kites') { c.moveTo(-11, -1); c.bezierCurveTo(-9, -12, 9, -12, 11, -1); c.bezierCurveTo(6, -5, -6, -5, -11, -1); c.moveTo(-11, -1); c.lineTo(0, 10); c.lineTo(11, -1); }
    else if (id === 'finds') { c.arc(0, -4, 7.5, 0.75 * Math.PI, 2.25 * Math.PI); c.lineTo(0, 7); c.closePath(); c.moveTo(-2.5, 11); c.lineTo(2.5, 11); }
    else if (id === 'settings') { for (const [Y, k] of [[-6, 4], [1, -4], [8, 6]]) { c.moveTo(-11, Y); c.lineTo(k - 3.5, Y); c.moveTo(k + 3.5, Y); c.lineTo(11, Y); c.moveTo(k + 3, Y); c.arc(k, Y, 3, 0, TAU); } }
    else { c.moveTo(4, -8); c.lineTo(-5, 0); c.lineTo(4, 8); }
    c.stroke(); c.restore();
  }
  const railW = () => edge + 86, calm = q => mix(ink, deep, q);   // plain panels, for words that sit beside a moving scene
  /** The dimmed landscape, the rail, and a heading. Gives back where the page begins. */
  function page(c, W, H, dt, at, title, o = {}) {
    fade = Math.min(1, fade + dt * 4); if (!o.clear) { c.fillStyle = alpha(ink, 0.62); c.fillRect(0, 0, W, H); }
    const w = railW(), mid = edge + 43; c.fillStyle = o.clear ? calm(0.1) : alpha(ink, 0.55); c.fillRect(0, 0, w, H);
    if (pressed === 'back') box(c, mid - 26, 8, 52, 48, 14, alpha(CREAM, 0.16)); icon(c, 'back', mid, 32); hit('back', 0, 0, w, 62);
    if (!o.held) PAGES.forEach(([id, name], i) => { const y = 62 + i * 67, on = id === at; if (on || pressed === id) box(c, mid - 37, y, 74, 62, 14, alpha(CREAM, on ? 0.13 : 0.2)); icon(c, id, mid, y + 22, on); text(c, name, mid, y + 51, F(600, 13.5), on ? CREAM : SOFT, 'center'); if (!on) hit(id, 0, y - 2, w, 66); });
    if (title) text(c, title, w + 24, 47, F(700, 28)); return w + 24;
  }
  const tally = (c, W, st) => { const s = `${st.flags} of ${LEVELS.length * 3}`; c.font = F(600, 15); const w = c.measureText(s).width; text(c, s, W - inset, 45, F(600, 15), CREAM, 'right'); flag(c, W - inset - w - 24, 48, 20, true); };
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
    const X = W * 0.3, Y = y(X, 0); c.strokeStyle = CREAM; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X + 48, Y - 78); c.lineTo(X + 4, Y - 15); c.lineTo(X + 74, Y - 46); c.stroke();
    c.fillStyle = CORAL; c.beginPath(); c.moveTo(X + 46, Y - 80); c.bezierCurveTo(X + 72, Y - 88, X + 88, Y - 66, X + 75, Y - 44); c.bezierCurveTo(X + 74, Y - 62, X + 64, Y - 74, X + 46, Y - 80); c.fill();
    c.strokeStyle = def.look.ink || '#04100f'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y - 2); c.lineTo(X + 2, Y - 8); c.lineTo(X - 4, Y - 13); c.lineTo(X - 7, Y - 20); c.stroke(); c.fillStyle = CORAL; c.beginPath(); c.arc(X - 5, Y - 27, 4, 0, TAU); c.fill(); c.strokeStyle = CORAL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X - 13, Y - 1); c.lineTo(X + 12, Y - 1); c.stroke();
    c.restore(); return cv;
  }

  /** The ride just gone, start to hut: brighter where you were in flow, a mark where you fell, a light for a find. */
  function strip(c, r, x, y, w, h, show) {
    let lo = 1e9, hi = -1e9; for (const v of r.land) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const Y = i => y + h - 4 - (r.land[i] - lo) / Math.max(12, hi - lo) * (h - 12), n = 100 * show; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = alpha(CREAM, 0.22); c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 100; i++) c.lineTo(x + w * i / 100, Y(i)); c.stroke(); c.lineWidth = 3.4;
    for (let i = 0; i < Math.min(n, r.trace.length); i++) { c.strokeStyle = mix('#7d8f9c', CORAL, clamp(((r.trace[i] ?? r.trace[i - 1] ?? 0) - 0.15) * 1.5, 0, 1)); c.beginPath(); c.moveTo(x + w * i / 100, Y(i)); c.lineTo(x + w * (i + 1) / 100, Y(i + 1)); c.stroke(); }
    for (const [good, X] of r.marks) { const i = clamp(X / r.len * 100, 0, 100); if (i > n) continue; const a = x + w * i / 100, b = Y(Math.round(i)) - 8; if (good) { c.fillStyle = '#ffd98c'; c.beginPath(); c.arc(a, b, 3.6, 0, TAU); c.fill(); } else { c.strokeStyle = CREAM; c.lineWidth = 1.8; c.beginPath(); c.moveTo(a - 3, b - 3); c.lineTo(a + 3, b + 3); c.moveTo(a + 3, b - 3); c.lineTo(a - 3, b + 3); c.stroke(); } }
  }

  const self = {
    get hits() { return hits; },
    begin(ins, look) { hits = []; for (const k in slides) slides[k].seen = false; edge = ins || 0; inset = Math.max(26, edge); if (look) { ink = look.ink || '#04100f'; pale = !!look.hud; deep = look.snow[4]; tone = mix(ink, deep, 0.5); } },
    enter() { fade = 0; pressed = null; owner = null; drag = null; hits = []; for (const k in slides) slides[k].v = 0; },
    get fade() { return fade; },

    title(c, W, H, dt, st) {
      fade = Math.min(1, fade + dt * 1.6);
      const g = c.createLinearGradient(W * 0.36, 0, W * 0.8, 0); g.addColorStop(0, alpha(ink, 0)); g.addColorStop(1, alpha(ink, pale ? 0.8 : 0.5)); if (pale) g.addColorStop(0.45, alpha(ink, 0.62)); c.fillStyle = g; c.fillRect(W * 0.36, 0, W * 0.64, H);
      const q = c.createLinearGradient(0, H - 120, 0, H); q.addColorStop(0, alpha(ink, 0)); q.addColorStop(0.45, alpha(ink, 0.62)); q.addColorStop(1, alpha(ink, 0.85)); c.fillStyle = q; c.fillRect(0, H - 120, W, 120);
      const size = Math.min(68, W * 0.094), w = size * 4.62, x = W - inset - w - Math.max(0, W - 760) * 0.12; c.save(); c.globalAlpha = fade; text(c, 'Katabatic', x - 3, 118, F(700, size));
      text(c, 'The wind that runs down off the ice', x + 1, 146, F(400, Math.min(16, w / 17.5)), CREAM); c.restore();
      button(c, 'play', 'Ride', x, 176, Math.min(236, w), { main: true, h: 66, sub: st.next });
      const tw = Math.min(142, (W - inset * 2) / PAGES.length), x0 = W / 2 - tw * PAGES.length / 2;
      PAGES.forEach(([id, name], i) => { const X = x0 + i * tw; if (pressed === id) box(c, X + 6, H - 76, tw - 12, 68, 14, alpha(CREAM, 0.18)); icon(c, id, X + tw / 2, H - 50); text(c, name, X + tw / 2, H - 20, F(600, 15), CREAM, 'center'); hit(id, X, H - 84, tw, 84); });
    },

    crossings(c, W, H, dt, st) {
      const cw = 218, ch = 278, gap = 14, y = 70, list = st.cards, x0 = page(c, W, H, dt, 'crossings', 'Crossings'), at = slide('crossings', list.length * (cw + gap) - gap - (W - x0 - inset), dt, x0 - 24, 60, W, 300); tally(c, W, st);
      open(c, railW(), 0, W, H);
      list.forEach((d, i) => {
        const x = x0 + i * (cw + gap) - at + (1 - ease(3, fade * 1.6)) * (30 + i * 12); if (x > W || x + cw < railW()) return;
        const img = d.img ||= (st.budget-- > 0 ? poster(d.def, cw, ch, st.scale) : null), down = pressed === 'go:' + i;
        c.save(); if (down) { c.translate(x + cw / 2, y + ch / 2); c.scale(0.97, 0.97); c.translate(-x - cw / 2, -y - ch / 2); }
        c.beginPath(); c.roundRect(x, y, cw, ch, 18); c.fillStyle = d.def.look.snow[4]; c.fill(); c.clip(); if (img) c.drawImage(img, x, y, cw, ch);
        const g = c.createLinearGradient(0, y + ch - 142, 0, y + ch), dk = d.def.look.ink || '#04100f'; g.addColorStop(0, alpha(dk, 0)); g.addColorStop(0.42, alpha(dk, 0.72)); g.addColorStop(1, alpha(dk, 0.92)); c.fillStyle = g; c.fillRect(x, y + ch - 142, cw, 142);
        if (!d.open) { c.fillStyle = alpha(dk, 0.55); c.fillRect(x, y, cw, ch); }
        const own = RELICS[d.def.id]; if (own) { box(c, x + cw - 104, y + 10, 94, 32, 16, alpha(dk, 0.6)); own.forEach((r, j) => { const X = x + cw - 86 + j * 29, Y = y + 26; if (d.finds?.[j]) drawFind(c, r.icon, X, Y, 22, '#ffd98c', 1.9); else { c.fillStyle = alpha(CREAM, 0.4); c.beginPath(); c.arc(X, Y, 2.6, 0, TAU); c.fill(); } }); }
        text(c, d.def.name, x + 16, y + ch - 82, F(700, 20)); para(c, d.open ? d.def.sub : d.why, x + 16, y + ch - 62, F(400, 14.5), cw - 30, 17, alpha(CREAM, 0.88));
        if (d.open && !d.def.endless) { for (let j = 0; j < 3; j++) flag(c, x + 18 + j * 24, y + ch - 13, 18, d.flags[j]); }
        text(c, d.best || (d.km && !d.def.endless ? km(d.km) : ''), x + cw - 16, y + ch - 15, F(600, 14.5), CREAM, 'right');
        c.restore(); if (d.open) hit('go:' + i, x, y, cw, ch);
      });
      shut(c);
      const key = [['Reach the hut'], ['In flow half the way'], ['No falls or crashes']]; let X = x0; c.font = F(400, 14);
      for (const [s] of key) { flag(c, X, 385, 14, true); text(c, s, X + 15, 384, F(400, 14), SOFT); X += c.measureText(s).width + 36; if (X > W - 130) break; }
    },
    reveal(i, W) { const s = slides.crossings ||= { at: 0, v: 0 }; s.at = clamp(i * 232 - (W - railW() - 24 - inset - 218) / 2, 0, Math.max(0, (LEVELS.length + 1) * 232 - 14 - (W - railW() - 24 - inset))); s.v = 0; s.to = null; },

    /** The guide: a list on the left, and on the right the move itself, ridden for real. */
    moves(c, W, H, dt, st) {
      const x0 = page(c, W, H, dt, 'moves', '', { clear: true, held: st.held }) - 24, lw = W < 640 ? 142 : 166, row = 50, m = MOVES[st.move], show = st.show;
      c.fillStyle = calm(0.32); c.fillRect(x0, 0, lw, H);
      const at = slide('moves', MOVES.length * row + 16 - H, dt, x0, 0, lw, H, true); open(c, x0, 0, lw, H);
      MOVES.forEach((q, i) => { const y = 8 + i * row - at; if (y > H || y + row < 0) return; const on = i === st.move; if (on || pressed === 'move:' + i) box(c, x0 + 6, y + 1, lw - 12, row - 2, 12, on ? CORAL : alpha(CREAM, 0.18)); text(c, q.name, x0 + 18, y + row / 2 + 6, F(600, 16), on ? '#1a0a0c' : CREAM); if (st.known[q.id]) tick(c, x0 + lw - 24, y + row / 2, on ? '#1a0a0c' : PEACH); hit('move:' + i, x0, y, lw, row); });
      shut(c);
      const px = x0 + lw, pw = W - px, tx = px + 22, bw = 104, tw = pw - 22 - Math.max(16, edge); c.font = F(600, 16.5); const lay = q => { const how = wrap(c, q.how, F(600, 16.5), tw), when = wrap(c, q.when, F(400, 15), tw - (pw > 440 ? bw + 20 : 0)); return { how, when, h: (pw > 440 ? 52 : 60) + how.length * 21 + (pw > 440 ? Math.max(66, when.length * 19 + 16) : when.length * 19 + 14) }; };
      // One height for every move, so the page doesn't jump as you go down the list.
      if (tallest?.pw !== pw) tallest = { pw, h: Math.max(...MOVES.map(q => lay(q).h)) }; const { how, when } = lay(m), y = H - tallest.h;
      c.fillStyle = calm(0.18); c.fillRect(px, y, pw, tallest.h);
      text(c, m.name, tx, y + 33, F(700, 24)); how.forEach((l, i) => text(c, l, tx, y + (pw > 440 ? 58 : 68) + i * 21, F(600, 16.5))); when.forEach((l, i) => text(c, l, tx, y + (pw > 440 ? 62 : 72) + how.length * 21 + i * 19, F(400, 15), alpha(CREAM, 0.86)));
      const wideText = pw > 440; button(c, 'try', 'Try it', W - Math.max(16, edge) - bw, wideText ? H - 58 : y + 8, bw, { main: true, h: wideText ? 48 : 40 });
      if (show) self.pads(c, px + 22, 20, pw - 22 - Math.max(16, edge), show, st.set.swap);
    },
    /** Two small thumbs, doing what the rider's thumbs do. */
    pads(c, x, y, w, k, swap) {
      const left = swap ? x + w - 34 : x + 34, right = swap ? x + 34 : x + w - 34, my = y + 44, u = clamp((k.kite - 0.12) / 1.2, 0, 1);
      c.lineCap = 'round'; c.strokeStyle = alpha(CREAM, 0.4); c.lineWidth = 3; c.beginPath(); c.moveTo(right, my + 34); c.lineTo(right, my - 34); if (k.hold) { c.moveTo(left - 28, my); c.lineTo(left + 28, my); } c.stroke();
      const thumb = (X, Y, on) => { c.fillStyle = on ? CORAL : alpha(CREAM, 0.28); c.beginPath(); c.arc(X, Y, on ? 15 : 12, 0, TAU); c.fill(); c.strokeStyle = CREAM; c.lineWidth = 1.8; c.stroke(); };
      if (k.loop > 0) { c.strokeStyle = CORAL; c.lineWidth = 3; c.beginPath(); c.moveTo(right - 24, my + 34 - 68 * u); c.lineTo(right + 24, my + 34 - 68 * u); c.stroke(); }
      thumb(right + (k.loop > 0 ? 18 : 0), my + 34 - 68 * u, true); thumb(left + 26 * (k.hold ? k.lean : 0), my, k.hold);
      text(c, 'Kite', right, my + 66, F(600, 14), CREAM, 'center'); text(c, k.hold ? (k.lean > 0.3 ? 'Hold, forward' : k.lean < -0.3 ? 'Hold, back' : 'Hold') : 'Skis', left + (k.hold && Math.abs(k.lean) > 0.3 ? (swap ? -14 : 14) : 0), my + 40, F(600, 14), CREAM, 'center');
    },

    kites(c, W, H, dt, st) {
      const n = KITE_LIST.length, x0 = page(c, W, H, dt, 'kites', 'Kites'), gap = 14, room = W - x0 - inset, w = clamp((room - gap * (n - 1)) / n, 150, 210), at = slide('kites', n * (w + gap) - gap - room, dt, x0 - 24, 60, W, 320), y = 76, h = 286; tally(c, W, st);
      open(c, railW(), 0, W, H);
      KITE_LIST.forEach((k, i) => {
        const x = x0 + i * (w + gap) - at, open = OPEN_ALL || st.flags >= k.need, on = st.kite === k.id, col = WINGS[k.id], q = KITES[k.id];
        box(c, x, y, w, h, 18, pressed === 'kite:' + k.id ? mix(tone, CREAM, 0.2) : alpha(tone, 0.88)); if (on) { c.strokeStyle = CORAL; c.lineWidth = 3; c.beginPath(); c.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 17); c.stroke(); }
        const r = [40, 33, 50, 43][i]; c.save(); c.globalAlpha = open ? 1 : 0.35; c.translate(x + w / 2, y + 54); c.rotate(-0.25 + 0.05 * Math.sin((st.now || 0) * 1.4 + i)); c.strokeStyle = CREAM; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-r, r * 0.4); c.lineTo(0, 60); c.lineTo(r, r * 0.4); c.stroke(); canopy(c, r, col.top, col.main); c.restore();
        text(c, k.name, x + 16, y + 137, F(700, 20)); if (on) tick(c, x + w - 24, y + 130); if (open) para(c, k.text, x + 16, y + 156, F(400, 14), w - 26, 16.5, alpha(CREAM, 0.86));
        if (!open) para(c, `Win ${k.need} flags to fly it`, x + 16, y + 178, F(400, 14.5), w - 28, 18, SOFT);
        else [['Speed', (q.pull - 0.84) / 0.33], ['Float', (q.lift - 0.92) / 0.38], ['Turning', (q.quick - 5) / 16]].forEach(([s, v], j) => { const Y = y + 212 + j * 20; text(c, s, x + 16, Y, F(400, 14.5), SOFT); const bx = x + 78, bw = w - 94; box(c, bx, Y - 8, bw, 6, 3, alpha(CREAM, 0.2)); box(c, bx, Y - 8, bw * clamp(v, 0.12, 1), 6, 3, col.main); });
        if (open) { text(c, on ? 'You fly this one' : 'Tap to fly', x + 16, y + h - 10, F(600, 14), on ? PEACH : SOFT); hit('kite:' + k.id, x, y, w, h); }
      });
      shut(c);
    },

    /** The shelf at home: what the Vesper party left on each crossing, or a hint where to look. */
    finds(c, W, H, dt, st) {
      const cw = 296, ch = 300, gap = 14, y = 72, x0 = page(c, W, H, dt, 'finds', 'Finds'), room = W - x0 - inset, at = slide('finds', LEVELS.length * (cw + gap) - gap - room, dt, x0 - 24, 60, W, 330), got = Object.values(st.finds).reduce((n, q) => n + q.filter(Boolean).length, 0);
      text(c, `${got} of ${relicCount}`, W - inset, 45, F(600, 15), CREAM, 'right'); if (W > 720) text(c, 'The Vesper party crossed here a long time ago', x0 + 92, 45, F(400, 15), SOFT);
      open(c, railW(), 0, W, H);
      LEVELS.forEach((d, i) => {
        const x = x0 + i * (cw + gap) - at; if (x > W || x + cw < railW()) return; box(c, x, y, cw, ch, 18, alpha(tone, 0.9)); text(c, d.name, x + 18, y + 31, F(700, 18));
        RELICS[d.id].forEach((r, j) => { const Y = y + 46 + j * 84, on = st.finds[d.id]?.[j]; box(c, x + 16, Y, 50, 50, 14, alpha(CREAM, on ? 0.14 : 0.06)); if (on) drawFind(c, r.icon, x + 41, Y + 25, 34, '#ffd98c', 1.6); else text(c, '?', x + 41, Y + 32, F(600, 20), alpha(CREAM, 0.45), 'center'); text(c, on ? r.name : 'Not found yet', x + 78, Y + 14, F(600, 15.5), on ? CREAM : SOFT); para(c, on ? r.note : HOW[relicHow(d, j)] || '', x + 78, Y + 32, F(400, 14), cw - 94, 16.5, alpha(CREAM, on ? 0.88 : 0.72)); });
      });
      shut(c);
    },

    settings(c, W, H, dt, st) {
      const x0 = page(c, W, H, dt, 'settings', 'Settings'), s = st.set, gap = 12, cw = Math.min(400, (W - x0 - inset - gap) / 2), one = cw < 205, w = one ? W - x0 - inset : cw;
      const one0 = one, rows = [
        ['music', 'Music', s.music], ['help', 'Landing help', ['Off', 'Light', 'Strong'], s.help], ['sound', 'Wind and skis', s.sound], ['gain', 'Kite thumb', ['Calm', 'Normal', 'Quick'], [0.8, 1, 1.3].indexOf(s.gain)],
        ['buzz', 'Vibration', s.buzz], ['ghost', 'Race your best ride', s.ghost], ['swap', 'Kite side', ['Left', 'Right'], s.swap ? 0 : 1], ['saver', 'Save battery', s.saver], ['forget', 'Lessons', st.forgot ? 'Will show again' : 'Show again'],
      ], rh = one0 ? 58 : 52, step = one0 ? 70 : 61, at = one ? slide('settings', rows.length * step - 12 - (H - 72), dt, x0, 60, w, H) : 0;
      if (one) slides.settings.vert = true; open(c, railW(), 62, W, H);
      rows.forEach(([id, name, v, i], n) => {
        const x = one ? x0 : x0 + (n % 2) * (cw + gap), y = 72 + (one ? n : Math.floor(n / 2)) * step - at, r = x + w - 16; if (y > H || y < 0) return;
        box(c, x, y, w, rh, 16, pressed === 'set:' + id ? mix(tone, CREAM, 0.2) : alpha(tone, 0.88)); text(c, name, x + 16, y + rh / 2 + 6, F(600, 16));
        if (typeof v === 'boolean') { box(c, r - 46, y + rh / 2 - 13, 46, 26, 13, v ? CORAL : alpha(CREAM, 0.22)); c.fillStyle = CREAM; c.beginPath(); c.arc(v ? r - 13 : r - 33, y + rh / 2, 9.5, 0, TAU); c.fill(); }
        else if (Array.isArray(v)) { text(c, v[i], r, y + rh / 2 + 1, F(600, 16), PEACH, 'right'); v.forEach((_, j) => box(c, r - (v.length - j) * 15 + 4, y + rh / 2 + 10, 11, 4, 2, j === i ? CORAL : alpha(CREAM, 0.28))); }
        else text(c, v, r, y + rh / 2 + 6, F(600, 16), PEACH, 'right');
        hit('set:' + id, x, y - 5, w, rh + 10);
      });
      shut(c); text(c, st.version, W - inset, 45, F(400, 14), alpha(CREAM, 0.6), 'right');
    },

    pause(c, W, H, dt, st) {
      fade = Math.min(1, fade + dt * 5); c.fillStyle = alpha(ink, 0.42 * fade); c.fillRect(0, 0, W, H);
      const w = Math.min(420, W - inset * 2), x = W - inset - w, i = w - 44, X = x + 22, third = (i - 20) / 3; box(c, x, 22, w, 356, 22, alpha(ink, 0.8));
      text(c, 'Paused', X, 66, F(700, 28)); const sub = st.left != null ? `${st.name}, ${st.left}` : st.name; text(c, sub, X, 89, F(400, 15), SOFT);
      button(c, 'resume', 'Carry on', X, 108, i, { main: true, h: 60 });
      if (st.practice) { button(c, 'restart', 'Start again', X, 182, i / 2 - 5, { h: 52 }); button(c, 'leave', 'Back to moves', X + i / 2 + 5, 182, i / 2 - 5, { h: 52 }); }
      else { button(c, 'restart', 'Restart', X, 182, third, { h: 52 }); button(c, 'moves', 'Moves', X + third + 10, 182, third, { h: 52 }); button(c, 'leave', 'Leave', X + third * 2 + 20, 182, third, { h: 52 }); }
      [['music', 'Music'], ['sound', 'Wind and skis']].forEach(([id, name], j) => { const y = 252 + j * 56, on = st.set[id], r = X + i - 4; if (pressed === 'set:' + id) box(c, X - 8, y, i + 16, 52, 12, alpha(CREAM, 0.14)); text(c, name, X + 4, y + 32, F(600, 16)); box(c, r - 46, y + 13, 46, 26, 13, on ? CORAL : alpha(CREAM, 0.22)); c.fillStyle = CREAM; c.beginPath(); c.arc(on ? r - 13 : r - 33, y + 26, 9.5, 0, TAU); c.fill(); hit('set:' + id, x, y, w, 54); });
    },

    result(c, W, H, dt, r) {
      fade = Math.min(1, fade + dt * 1.1); const e = 1 - (1 - fade) ** 3, w = Math.min(436, W - inset * 2), x = W - inset - w + (1 - e) * 60, y = 24, X = x + 24, i = w - 48; c.save(); c.globalAlpha = e;
      box(c, x, y, w, 352, 22, alpha(ink, 0.84)); text(c, r.title, X, y + 44, F(700, 27)); text(c, r.line, X, y + 68, F(400, 15.5), alpha(CREAM, 0.88));
      r.goals.forEach(([name, val, on], j) => { const Y = y + 100 + j * 27, a = clamp(fade * 5 - 1.6 - j, 0, 1); flag(c, X + 4, Y + 5, 20, on && a > 0); text(c, name, X + 34, Y, F(600, 16), on ? CREAM : SOFT); text(c, val, X + i, Y, F(600, 16), on ? PEACH : SOFT, 'right'); });
      c.fillStyle = alpha(CREAM, 0.16); c.fillRect(X, y + 169, i, 1); if (r.trace?.length) strip(c, r, X, y + 176, i, 38, clamp(fade * 1.5 - 0.2, 0, 1));
      if (r.tip) { text(c, 'Try this next time', X, y + 234, F(600, 14.5), PEACH); para(c, r.tip.text, X, y + 253, F(400, 14.5), i, 17, CREAM); }
      else r.facts.forEach(([v, n], j) => { const fx = X + i * [0, 0.235, 0.5, 0.82][j]; text(c, v, fx, y + 244, F(700, 20)); text(c, n, fx, y + 262, F(400, 14), SOFT); });
      c.restore();
      if (fade > 0.35) { const by = y + 284, n = r.next || r.tip ? 3 : 2, wm = (i - 10 * (n - 1)) * (n === 3 ? 0.38 : 0.56), wo = (i - 10 * (n - 1) - wm) / (n - 1); button(c, r.next ? 'next' : 'again', r.next ? 'Next' : 'Again', X, by, wm, { main: true, h: 52 }); if (r.next) button(c, 'again', 'Again', X + wm + 10, by, wo, { h: 52 }); else if (r.tip) button(c, 'learn', 'Show me', X + wm + 10, by, wo, { h: 52 }); button(c, 'leave', 'Leave', X + i - wo, by, wo, { h: 52 }); }
    },

    hud(c, W, H, sim, st) {
      const T = sim.course.def.look.hud || CREAM;
      const w = Math.min(330, W * 0.38), x = W / 2 - w / 2, u = clamp(sim.x / sim.course.len, 0, 1), day = sim.course.def.endless;
      c.globalAlpha = 0.9 * st.show;
      if (!day) { box(c, x, 19, w, 3, 1.5, alpha(T, 0.28)); box(c, x, 19, w * u, 3, 1.5, alpha(T, 0.85)); if (sim.course.def.storm) box(c, x, 17, w * clamp(sim.storm / sim.course.len, 0, 1), 7, 3.5, '#93b1ab'); if (st.ghost != null) { c.strokeStyle = T; c.lineWidth = 1.6; c.beginPath(); c.arc(x + w * clamp(st.ghost / sim.course.len, 0, 1), 20.5, 4, 0, TAU); c.stroke(); } c.fillStyle = CORAL; c.beginPath(); c.arc(x + w * u, 20.5, 5, 0, TAU); c.fill(); }
      else text(c, `${Math.floor(sim.x)} m`, W / 2, 27, F(700, 20), T, 'center');
      text(c, `${Math.round(Math.hypot(sim.vx, sim.vy) * 3.6)} km/h`, x - 16, 26, F(600, 14), T, 'right');
      // the streak, as six small strokes under the speed it gives you
      if (sim.streak) for (let i = 0; i < 6; i++) { const X = x - 16 - 6 * 9 + i * 9 + 3, on = i < sim.streak; c.globalAlpha = (on ? 0.95 : 0.25) * st.show; c.strokeStyle = on ? CORAL : T; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, 40); c.lineTo(X + 3, 34); c.stroke(); } c.globalAlpha = 0.9 * st.show;
      c.fillStyle = sim.course.def.look.light; c.beginPath(); c.arc(x + w + 20, 21, 3.6, 0, TAU); c.fill(); text(c, String(sim.lights), x + w + 30, 26, F(600, 14), T);
      // ropes left: one for every fall you can still afford
      if (!sim.course.def.practice) for (let i = 0; i < 3; i++) { const on = i < sim.ropes, X = W / 2 - 16 + i * 16; c.globalAlpha = (on ? 0.95 : 0.5) * st.show; c.beginPath(); c.arc(X, 39, on ? 4.6 : 4, 0, TAU); if (on) { c.fillStyle = CORAL; c.fill(); } else { c.strokeStyle = T; c.lineWidth = 1.2; c.stroke(); } }
      c.globalAlpha = 0.65 * st.show; c.fillStyle = T; c.fillRect(W - inset - 19, 17, 4, 15); c.fillRect(W - inset - 11, 17, 4, 15); c.globalAlpha = 1;
      hits.push({ id: 'pause', x: W - inset - 44, y: 0, w: 62 + inset, h: 58 });
    },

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
    showRow(i, H) { const s = slides.moves ||= { at: 0, v: 0 }; s.to = clamp(i * 50 - H / 2 + 33, 0, Math.max(0, MOVES.length * 50 + 16 - H)); },
    nightNeeds: NIGHT_NEEDS,
  };
  return self;
}
