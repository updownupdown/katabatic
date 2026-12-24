// Menus and the little that is shown while riding. All of it is drawn on the same canvas as the game.
import { clamp, lerp, ease, hash, mix, alpha, TAU } from './util.js';
import { CORAL, CREAM, WINGS } from './view.js';
import { makeSky } from './sky.js';
import { KITE_LIST, NIGHT_NEEDS } from './save.js';
import { LEVELS } from './levels.js';

const F = (w, s) => `${w} ${s}px Archivo, system-ui, sans-serif`;
const DARK = 'rgba(4,12,16,';
export const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export function makeUI() {
  let hits = [], pressed = null, scroll = 0, scrollV = 0, scrollMax = 0, dragX = null, moved = 0, fade = 0, inset = 30;
  const thumbs = new Map();

  const text = (c, s, x, y, font, col = CREAM, align = 'left') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  /** Break a line of text to fit a width. */
  const wrap = (c, s, font, w) => { c.font = font; const out = []; let line = ''; for (const word of s.split(' ')) { const next = line ? line + ' ' + word : word; if (c.measureText(next).width > w && line) { out.push(line); line = word; } else line = next; } if (line) out.push(line); return out; };

  function button(c, id, label, x, y, w, o = {}) {
    const h = o.h || 46, down = pressed === id, main = o.main;
    c.globalAlpha = o.off ? 0.4 : 1;
    if (main) box(c, x, y, w, h, h / 2, down ? '#ff8a74' : CORAL);
    else { box(c, x, y, w, h, h / 2, DARK + (down ? '.7)' : '.42)')); c.strokeStyle = alpha(CREAM, 0.55); c.lineWidth = 1.5; c.beginPath(); c.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, h / 2); c.stroke(); }
    text(c, label, x + w / 2, y + h / 2 + 6, F(600, 17), main ? '#1a0a0c' : CREAM, 'center');
    c.globalAlpha = 1;
    if (!o.off) hits.push({ id, x: x - 4, y: y - 4, w: w + 8, h: h + 8 });
  }
  const flag = (c, x, y, s, on) => {
    c.strokeStyle = CREAM; c.globalAlpha = on ? 1 : 0.45; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s); c.stroke();
    c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x + s * 0.35, y - s * 1.05, x + s * 0.72, y - s * 0.76); c.lineTo(x, y - s * 0.5); c.closePath();
    if (on) { c.fillStyle = CORAL; c.fill(); } else { c.lineWidth = 1.2; c.stroke(); } c.globalAlpha = 1;
  };
  const back = (c) => { const down = pressed === 'back'; c.globalAlpha = down ? 0.6 : 1; box(c, inset, 22, 46, 46, 23, DARK + '.42)'); c.strokeStyle = CREAM; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(inset + 27, 36); c.lineTo(inset + 18, 45); c.lineTo(inset + 27, 54); c.stroke(); c.globalAlpha = 1; hits.push({ id: 'back', x: inset - 8, y: 12, w: 66, h: 66 }); };
  const shade = (c, W, H, a) => { c.fillStyle = DARK + a + ')'; c.fillRect(0, 0, W, H); };

  /** A small poster of a crossing: its own sky, lights and snow. */
  function poster(def, w, h, s) {
    const cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    const c = cv.getContext('2d'), sky = makeSky(def.look), S = def.look.snow, k = h / 250; c.scale(s, s);
    c.save(); c.scale(k, k); const W = w / k, H = 250;
    sky.resize(W, H * 1.2, s * k); for (let i = 0; i < 30; i++) sky.draw(c, i === 29 ? 0.3 : 0.2, 40 + hash(def.seed) * 90, def.seed * 900, 0.9);
    sky.ridges(c, def.seed * 40, -10);
    const y = (x, b) => H - 66 + 15 * Math.sin(x / 62 + def.seed + b * 0.12) + 5 * Math.sin(x / 25 + def.seed * 2);
    [0, 8, 24, 44].forEach((d, b) => { c.fillStyle = S[b]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, y(x, b) + d); c.lineTo(W + 6, H); c.fill(); });
    const X = W * 0.3, Y = y(X, 0); c.strokeStyle = CREAM; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X + 48, Y - 78); c.lineTo(X + 4, Y - 15); c.lineTo(X + 74, Y - 46); c.stroke();
    c.fillStyle = CORAL; c.beginPath(); c.moveTo(X + 46, Y - 80); c.bezierCurveTo(X + 72, Y - 88, X + 88, Y - 66, X + 75, Y - 44); c.bezierCurveTo(X + 74, Y - 62, X + 64, Y - 74, X + 46, Y - 80); c.fill();
    c.strokeStyle = def.look.ink || '#04100f'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y - 2); c.lineTo(X + 2, Y - 8); c.lineTo(X - 4, Y - 13); c.lineTo(X - 7, Y - 20); c.stroke(); c.fillStyle = CORAL; c.beginPath(); c.arc(X - 5, Y - 27, 4, 0, TAU); c.fill(); c.strokeStyle = CORAL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X - 13, Y - 1); c.lineTo(X + 12, Y - 1); c.stroke();
    c.restore(); return cv;
  }

  const self = {
    get hits() { return hits; },
    begin(ins) { hits = []; inset = Math.max(30, ins || 0); },
    enter() { fade = 0; pressed = null; scrollV = 0; },
    get fade() { return fade; },

    title(c, W, H, dt, st) {
      fade = Math.min(1, fade + dt * 1.6);
      const g = c.createLinearGradient(W * 0.36, 0, W * 0.78, 0); g.addColorStop(0, DARK + '0)'); g.addColorStop(1, DARK + '.55)'); c.fillStyle = g; c.fillRect(W * 0.36, 0, W * 0.64, H);
      const x = Math.max(inset, Math.min(W * 0.58, W - inset - 344)); c.save(); c.globalAlpha = fade; text(c, 'Katabatic', x - 3, 142, F(700, 66));
      text(c, 'The wind that runs down off the ice', x + 3, 170, F(400, 16)); c.restore();
      button(c, 'play', st.started ? 'Ride on' : 'Ride', x, 208, 176, { main: true, h: 54 });
      button(c, 'crossings', 'Crossings', x, 276, 128); button(c, 'kites', 'Kites', x + 138, 276, 88); button(c, 'settings', 'Settings', x + 236, 276, 106);
    },

    crossings(c, W, H, dt, st) {
      fade = Math.min(1, fade + dt * 3); shade(c, W, H, 0.66); back(c);
      text(c, 'Crossings', inset + 62, 53, F(700, 28)); flag(c, W - inset - 62, 55, 20, true); text(c, `${st.flags} of ${LEVELS.length * 3}`, W - inset - 42, 52, F(600, 15));
      const cw = 212, ch = 268, gap = 14, y = 92, list = st.cards; scrollMax = Math.max(0, inset * 2 + list.length * (cw + gap) - gap - W);
      if (dragX == null) { scroll += scrollV * dt; scrollV *= Math.exp(-dt * 3.2); if (scroll < 0) scroll = lerp(scroll, 0, ease(14, dt)); if (scroll > scrollMax) scroll = lerp(scroll, scrollMax, ease(14, dt)); }
      list.forEach((d, i) => {
        const x = inset + i * (cw + gap) - scroll; if (x > W || x + cw < 0) return;
        const img = d.img ||= (st.budget-- > 0 ? poster(d.def, cw, 150, st.scale) : null), down = pressed === 'go:' + i;
        c.save(); c.beginPath(); c.roundRect(x, y, cw, ch, 16); c.fillStyle = down ? '#1d3a44' : '#10242c'; c.fill(); c.clip();
        if (img) c.drawImage(img, x, y, cw, 150);
        if (!d.open) { c.fillStyle = 'rgba(8,20,26,.62)'; c.fillRect(x, y, cw, 150); }
        c.restore();
        text(c, d.def.name, x + 16, y + 178, F(700, 18), d.open ? CREAM : alpha(CREAM, 0.6));
        wrap(c, d.open ? d.def.sub : d.why, F(400, 13.5), cw - 30).slice(0, 2).forEach((l, j) => text(c, l, x + 16, y + 198 + j * 17, F(400, 13.5), alpha(CREAM, 0.78)));
        if (d.open && !d.def.endless) for (let j = 0; j < 3; j++) flag(c, x + 18 + j * 24, y + 252, 17, d.flags[j]);
        if (d.best) text(c, d.best, x + cw - 16, y + 251, F(600, 14), alpha(CREAM, 0.85), 'right');
        if (d.open) hits.push({ id: 'go:' + i, x, y, w: cw, h: ch, scroll: true });
      });
    },
    reveal(i, W) { scroll = clamp(30 + i * 226 - W / 2 + 106, 0, Math.max(0, 60 + (LEVELS.length + 1) * 226 - 14 - W)); scrollV = 0; },

    kites(c, W, H, dt, st) {
      shade(c, W, H, 0.7); back(c); text(c, 'Kites', inset + 62, 53, F(700, 28)); flag(c, W - inset - 62, 55, 20, true); text(c, `${st.flags} of ${LEVELS.length * 3}`, W - inset - 42, 52, F(600, 15));
      const n = KITE_LIST.length, gap = 14, w = Math.min(212, (W - inset * 2 - gap * (n - 1)) / n), x0 = (W - n * w - (n - 1) * gap) / 2;
      KITE_LIST.forEach((k, i) => {
        const x = x0 + i * (w + gap), y = 100, open = st.flags >= k.need, on = st.kite === k.id, col = WINGS[k.id];
        box(c, x, y, w, 240, 16, pressed === 'kite:' + k.id ? '#1d3a44' : '#10242c'); if (on) { c.strokeStyle = CORAL; c.lineWidth = 3; c.beginPath(); c.roundRect(x + 1.5, y + 1.5, w - 3, 237, 15); c.stroke(); }
        c.save(); c.globalAlpha = open ? 1 : 0.35; c.translate(x + w / 2, y + 82); c.rotate(-0.25); const r = [40, 33, 52, 44][i];
        for (const [o, q, cc] of [[0.95, -0.02, col.main], [0.95, 0.52, col.top]]) { c.fillStyle = cc; c.beginPath(); c.moveTo(-r, r * 0.4); c.bezierCurveTo(-r * 0.95, -r * o, r * 0.95, -r * o, r, r * 0.4); c.bezierCurveTo(r * 0.72, -r * q, -r * 0.72, -r * q, -r, r * 0.4); c.fill(); }
        c.strokeStyle = CREAM; c.lineWidth = 1.2; c.globalAlpha *= 0.7; c.beginPath(); c.moveTo(-r, r * 0.4); c.lineTo(0, 66); c.lineTo(r, r * 0.4); c.stroke(); c.restore();
        text(c, k.name, x + w / 2, y + 170, F(700, 18), open ? CREAM : alpha(CREAM, 0.6), 'center');
        wrap(c, open ? k.text : `Win ${k.need} flags to fly it`, F(400, 13.5), w - 26).forEach((l, j) => text(c, l, x + w / 2, y + 191 + j * 17, F(400, 13.5), alpha(CREAM, 0.78), 'center'));
        if (open) hits.push({ id: 'kite:' + k.id, x, y, w, h: 240 });
      });
    },

    settings(c, W, H, dt, st) {
      shade(c, W, H, 0.74); back(c); text(c, 'Settings', inset + 62, 53, F(700, 28));
      const rows = [
        ['music', 'Music', s => s.music ? 'On' : 'Off'], ['sound', 'Wind and skis', s => s.sound ? 'On' : 'Off'], ['buzz', 'Vibration', s => s.buzz ? 'On' : 'Off'], ['help', 'Kite help', s => ['Off', 'Light', 'Strong'][s.help]],
        ['gain', 'Kite thumb', s => ({ 0.8: 'Calm', 1: 'Normal', 1.3: 'Quick' })[s.gain]], ['swap', 'Kite side', s => s.swap ? 'Left' : 'Right'], ['saver', 'Save battery', s => s.saver ? 'On' : 'Off'], ['forget', 'Lessons', () => st.forgot ? 'Will show again' : 'Show again'],
      ], cw = Math.min(390, (W - inset * 2 - 20) / 2), x0 = (W - cw * 2 - 20) / 2;
      rows.forEach(([id, name, val], i) => {
        const x = x0 + (i % 2) * (cw + 20), y = 94 + Math.floor(i / 2) * 66; box(c, x, y, cw, 54, 14, pressed === 'set:' + id ? '#1d3a44' : '#10242c');
        text(c, name, x + 18, y + 33, F(600, 16)); text(c, val(st.set), x + cw - 18, y + 33, F(600, 16), '#ffb39a', 'right'); hits.push({ id: 'set:' + id, x, y, w: cw, h: 54 });
      });
      text(c, st.version, W / 2, 380, F(400, 12.5), alpha(CREAM, 0.55), 'center');
    },

    pause(c, W, H, dt, st) {
      shade(c, W, H, 0.6); text(c, 'Paused', W / 2, 112, F(700, 34), CREAM, 'center'); text(c, st.name, W / 2, 138, F(400, 15), alpha(CREAM, 0.8), 'center');
      button(c, 'resume', 'Carry on', W / 2 - 105, 166, 210, { main: true, h: 54 }); button(c, 'restart', 'Start again', W / 2 - 158, 238, 150); button(c, 'leave', 'Crossings', W / 2 + 8, 238, 150);
      button(c, 'set:music', st.set.music ? 'Music on' : 'Music off', W / 2 - 158, 298, 150); button(c, 'set:sound', st.set.sound ? 'Sound on' : 'Sound off', W / 2 + 8, 298, 150);
    },

    result(c, W, H, dt, r) {
      fade = Math.min(1, fade + dt * 1.1); const e = 1 - (1 - fade) ** 3, w = 420, x = W - inset - w + (1 - e) * 60, y = 44; c.save(); c.globalAlpha = e;
      box(c, x, y, w, 312, 20, 'rgba(8,20,26,.84)'); text(c, r.title, x + 26, y + 42, F(700, 26)); text(c, r.line, x + 26, y + 64, F(400, 14.5), alpha(CREAM, 0.82));
      r.goals.forEach(([name, val, on], i) => { const Y = y + 100 + i * 36, a = clamp(fade * 5 - 1.6 - i, 0, 1); flag(c, x + 32, Y + 6, 24, on && a > 0); text(c, name, x + 64, Y, F(600, 16), on ? CREAM : alpha(CREAM, 0.66)); text(c, val, x + w - 26, Y, F(600, 16), on ? '#ffb39a' : alpha(CREAM, 0.66), 'right'); });
      r.facts.forEach(([v, n], i) => { const X = x + 26 + [0, 84, 182, 300][i]; text(c, v, X, y + 222, F(700, 19)); text(c, n, X, y + 238, F(400, 12.5), alpha(CREAM, 0.72)); });
      c.restore();
      if (fade > 0.35) { const by = y + 254; button(c, r.next ? 'next' : 'again', r.next ? 'Next' : 'Again', x + 26, by, 130, { main: true }); if (r.next) button(c, 'again', 'Again', x + 166, by, 100); button(c, 'leave', 'Crossings', x + (r.next ? 276 : 166), by, 118); }
    },

    hud(c, W, H, sim, st) {
      const w = Math.min(330, W * 0.38), x = W / 2 - w / 2, u = clamp(sim.x / sim.course.len, 0, 1), day = sim.course.def.endless;
      c.globalAlpha = 0.9 * st.show;
      if (!day) { box(c, x, 19, w, 3, 1.5, alpha(CREAM, 0.28)); box(c, x, 19, w * u, 3, 1.5, alpha(CREAM, 0.85)); if (sim.course.def.storm) box(c, x, 17, w * clamp(sim.storm / sim.course.len, 0, 1), 7, 3.5, '#93b1ab'); c.fillStyle = CORAL; c.beginPath(); c.arc(x + w * u, 20.5, 5, 0, TAU); c.fill(); }
      else text(c, `${Math.floor(sim.x)} m`, W / 2, 27, F(700, 20), CREAM, 'center');
      text(c, `${Math.round(Math.hypot(sim.vx, sim.vy) * 3.6)} km/h`, x - 16, 26, F(600, 14), CREAM, 'right');
      c.fillStyle = sim.course.def.look.aurora.colours[0][0]; c.beginPath(); c.arc(x + w + 20, 21, 3.6, 0, TAU); c.fill(); text(c, String(sim.lights), x + w + 30, 26, F(600, 14));
      // loops in hand
      for (let i = 0; i < 3; i++) { const q = clamp(sim.pips - i, 0, 1), X = W / 2 - 15 + i * 15; c.strokeStyle = alpha(CREAM, 0.7); c.lineWidth = 1.2; c.beginPath(); c.arc(X, 39, 4.2, 0, TAU); c.stroke(); if (q > 0) { c.fillStyle = q >= 1 ? CORAL : alpha(CREAM, 0.4); c.beginPath(); c.moveTo(X, 39); c.arc(X, 39, 3.6, -Math.PI / 2, -Math.PI / 2 + q * TAU); c.fill(); } }
      c.globalAlpha = 0.65 * st.show; c.fillStyle = CREAM; c.fillRect(W - inset - 19, 17, 4, 15); c.fillRect(W - inset - 11, 17, 4, 15); c.globalAlpha = 1;
      hits.push({ id: 'pause', x: W - inset - 44, y: 0, w: 62 + inset, h: 58 });
    },

    /** Lesson text and a ghost thumb that shows the move. */
    coach(c, W, H, k, t, swap) {
      if (!k.text) return;
      const lines = wrap(c, k.text, F(600, 19), Math.min(520, W * 0.62)), h = 20 + lines.length * 25, wd = Math.max(...lines.map(l => c.measureText(l).width)) + 44;
      box(c, W / 2 - wd / 2, 62, wd, h, 20, DARK + '.62)'); lines.forEach((l, i) => text(c, l, W / 2, 62 + 28 + i * 25, F(600, 19), CREAM, 'center'));
      const spot = (g, x) => {
        let X = x, Y = H * 0.68, r = 25, ring = 0; const u = (t * 0.9) % 1;
        if (g.mode === 'slide') Y = H * 0.68 - (g.to - 0.6) * 78;
        if (g.mode === 'hold') ring = u; if (g.mode === 'held') { r = 22; ring = 0.02; } if (g.mode === 'release') { r = 25 + u * 12; c.globalAlpha = 1 - u; }
        if (g.mode === 'flick') X += 46 * Math.sin(Math.min(1, u * 2) * Math.PI / 2); if (g.mode === 'swipe') X -= 46 * Math.sin(Math.min(1, u * 2) * Math.PI / 2);
        c.fillStyle = alpha(CREAM, 0.34); c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.stroke();
        if (ring) { c.globalAlpha = 1 - ring; c.beginPath(); c.arc(X, Y, r + ring * 24, 0, TAU); c.stroke(); } c.globalAlpha = 1;
        if (g.mode === 'slide') { c.globalAlpha = 0.5; c.beginPath(); c.moveTo(X - 7, Y - 40); c.lineTo(X, Y - 48); c.lineTo(X + 7, Y - 40); c.moveTo(X - 7, Y + 40); c.lineTo(X, Y + 48); c.lineTo(X + 7, Y + 40); c.stroke(); c.globalAlpha = 1; }
      };
      if (k.left) spot(k.left, W * (swap ? 0.88 : 0.12)); if (k.right) spot(k.right, W * (swap ? 0.12 : 0.88));
    },

    touches(c, input) {
      for (const T of [input.L, input.R]) if (T.on) { c.fillStyle = CREAM; c.strokeStyle = CREAM; c.lineWidth = 1.4; c.globalAlpha = 0.1; c.beginPath(); c.arc(T.x, T.y, 32, 0, TAU); c.fill(); c.globalAlpha = 0.24; c.stroke(); c.globalAlpha = 1; }
    },

    // ---- presses
    down(x, y, id) { moved = 0; thumbs.set(id, x); dragX = x; const h = [...hits].reverse().find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); pressed = h?.id ?? null; scrollV = 0; return pressed; },
    move(x, id, dt) { if (dragX == null || !thumbs.has(id)) return; const d = x - dragX; dragX = x; moved += Math.abs(d); if (moved > 9) pressed = null; scroll -= d; scrollV = lerp(scrollV, -d / Math.max(0.006, dt), 0.4); },
    up(id) { thumbs.delete(id); dragX = null; const p = pressed; pressed = null; return p; },
    nightNeeds: NIGHT_NEEDS,
  };
  return self;
}
