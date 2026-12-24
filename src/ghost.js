// Your fastest ride on each crossing, kept as a trail of points ten times a second, to race against.
const KEY = id => `katabatic.ghost.${id}`, EVERY = 0.1, LAID = 7;

export function makeRecorder() {
  const p = []; let next = 0;
  return {
    add(s) { if (s.t < next || s.done) return; next += EVERY; p.push(Math.round(s.x * 10), Math.round(s.y * 10), Math.round(s.th * 50), Math.round(s.pitch * 30)); },
    /** Differences, not values: small numbers make a short text. */
    pack() { const q = [0, 0, 0, 0]; return LAID + ' ' + p.map((v, i) => { const d = v - q[i % 4]; q[i % 4] = v; return d.toString(36); }).join(' '); },
  };
}
export const keepGhost = (id, text) => { try { localStorage.setItem(KEY(id), text); } catch { /* no room: ride on without one */ } };
export function loadGhost(id) { try { return unpack(localStorage.getItem(KEY(id))); } catch { return null; } }

/** at(t) gives where the ghost was at that time: { x, y, th, pitch }. */
export function unpack(text) {
  if (!text) return null; const w = text.split(' '); if (+w[0] !== LAID || w.length < 45) return null;
  const v = new Float32Array(w.length - 1), q = [0, 0, 0, 0]; for (let i = 1; i < w.length; i++) { const j = (i - 1) % 4; q[j] += parseInt(w[i], 36); v[i - 1] = q[j] / [10, 10, 50, 30][j]; }
  const n = Math.floor(v.length / 4), o = { x: 0, y: 0, th: 0, pitch: 0, end: false };
  return { time: n * EVERY,
    /** When it got this far along, or null if it never did. */
    when(x) { for (let i = 0; i < n; i++) if (v[i * 4] >= x) { const a = i ? v[i * 4 - 4] : 0; return (i - (v[i * 4] - x) / Math.max(0.01, v[i * 4] - a)) * EVERY; } return null; },
    at(t) { const f = Math.max(0, t / EVERY), i = Math.min(n - 2, Math.floor(f)), u = Math.min(1, f - i), g = j => v[i * 4 + j] + (v[i * 4 + 4 + j] - v[i * 4 + j]) * u; o.x = g(0); o.y = g(1); o.th = g(2); o.pitch = g(3); o.end = f >= n - 1; return o; } };
}
