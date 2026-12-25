// Weather drawn over the ice: blowing snow, flakes, ground drift, fog and glitter.
import { lerp, hash, alpha, TAU } from './util.js';
import { windAt } from './sim.js';

export function makeWeather(look) {
  const w = look.weather || {}, loose = [], flakes = [], glints = [];
  const nL = Math.round(16 * (w.wind ?? 1)), nF = Math.round(120 * (w.snow ?? 0)), nG = Math.round(46 * (w.motes ?? 0));
  // half of them low over the snow, the rest up where the kite is
  for (let i = 0; i < nL; i++) loose.push({ x: hash(i * 5) * 200, h: i % 4 < 2 ? 0.5 + 2.2 * hash(i * 9) : 3 + 15 * hash(i * 9), z: 0.8 + 0.4 * hash(i * 3), s: 1.2 + 1.6 * hash(i * 7), p: hash(i) * 6 });
  for (let i = 0; i < nF; i++) flakes.push({ x: hash(i * 2 + 5) * 1100, y: hash(i * 3 + 50) * 460, z: 0.4 + hash(i + 9) * 0.9, p: hash(i) * 6 });
  for (let i = 0; i < nG; i++) glints.push({ x: hash(i * 7 + 3), y: hash(i * 11 + 8), p: hash(i + 1) * 6, s: 0.6 + hash(i + 77) * 1.5 });
  let fogBand = null, blow = 27;
  const snowCol = look.snow[0];

  return {
    /** The wind, shown by a few loose flakes and nothing else. They go as fast as the wind does: left behind in a lull, streaming past you in a gust. */
    wind(c, v, dt, sim) {
      if (!loose.length) return; const { k, t } = v, gust = windAt(sim.x), from = v.x0 - 12, span = v.x1 - v.x0 + 24; c.fillStyle = snowCol; blow = lerp(blow, 27 + 21 * gust, 1 - Math.exp(-dt * 2.5));
      for (const near of [0, 1]) { c.globalAlpha = near ? 0.85 : 0.5; c.beginPath(); for (let i = near; i < loose.length; i += 2) {
        const p = loose[i]; p.x += blow * p.z * dt; const x = from + (((p.x - from) % span) + span) % span, y = sim.course.even(x) + p.h + 0.7 * Math.sin(t * p.s + p.p) + 0.3 * Math.sin(t * p.s * 2.3 + p.p * 3), r = (0.1 + 0.11 * p.z) * Math.min(k, 9) * (near ? 1.25 : 0.9); const X = v.px(x), Y = v.py(y); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU);
      } c.fill(); } c.globalAlpha = 1;
    },
    front(c, v, dt, sim) {
      const { W, H, k, t } = v;
      if (flakes.length) {
        const w2 = W + 60, h2 = H + 60;
        c.fillStyle = '#ffffff';
        for (const layer of [0, 1]) {
          c.globalAlpha = layer ? 0.85 : 0.5; c.beginPath();
          for (let i = layer; i < flakes.length; i += 2) {
            const p = flakes[i], z = p.z * (layer ? 1.25 : 0.7);
            p.x += (55 + 45 * windAt(sim.x) - sim.vx * k * 0.42 * z + Math.sin(t * 1.4 + p.p) * 14) * dt;
            p.y += 46 * z * dt;
            p.x = ((p.x + 30) % w2 + w2) % w2 - 30; p.y = ((p.y + 30) % h2 + h2) % h2 - 30;
            const r = 1 + z * 1.7; c.moveTo(p.x + r, p.y); c.arc(p.x, p.y, r, 0, TAU);
          }
          c.fill();
        }
        c.globalAlpha = 1;
      }
      if (glints.length) {
        // Fine frost hanging in still air: soft points that brighten and fade as they turn.
        c.fillStyle = '#ffffff';
        for (const band of [0, 1, 2]) { c.globalAlpha = [0.12, 0.28, 0.5][band]; c.beginPath(); for (const g of glints) {
          const b = 0.5 + 0.5 * Math.sin(t * g.s * 1.1 + g.p), x = ((g.x * W * 1.2 - v.camX * k * 0.1 * g.s + t * 5) % (W + 20) + W + 20) % (W + 20) - 10, y = g.y * H * 0.8 + Math.sin(t * 0.5 + g.p) * 9;
          if (Math.min(2, Math.floor(b * 3)) !== band) continue; const r = (0.6 + 0.75 * g.s) * (0.7 + 0.4 * b); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
        } c.fill(); }
        c.globalAlpha = 1;
      }
    },
    /** Fog lies in the low ground. depth 0 is behind the ice, 1 is in front of it. */
    fog(c, v, depth) {
      const f = w.fog ?? 0; if (!f) return;
      if (!fogBand) {
        fogBand = document.createElement('canvas'); fogBand.width = 256; fogBand.height = 64;
        const x = fogBand.getContext('2d');
        for (let i = 0; i < 15; i++) {
          const X = 22 + i * 15, r = 13 + hash(i * 3) * 15, y = 32 + (hash(i * 7) - 0.5) * 10, g = x.createRadialGradient(X, y, 0, X, y, r);
          g.addColorStop(0, alpha(look.fog, 0.34)); g.addColorStop(0.55, alpha(look.fog, 0.2)); g.addColorStop(1, alpha(look.fog, 0)); x.fillStyle = g; x.fillRect(X - r, y - r, r * 2, r * 2);
        }
      }
      const { W, H, k } = v, n = depth ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const par = depth ? 0.8 + i * 0.22 : 0.12 + i * 0.09, wd = W * (0.75 + hash(i + depth * 5) * 0.5), tot = W + wd;
        const x = (((hash(i * 9 + depth) * tot + v.t * 9 * (i + 1) - v.camX * k * par) % tot) + tot) % tot - wd;
        const y = depth ? H * (0.6 + 0.12 * i) : H * (0.5 + 0.09 * i);
        c.globalAlpha = f * (depth ? 0.62 : 0.95); c.drawImage(fogBand, x, y - 44, wd, depth ? 96 : 84);
      }
      c.globalAlpha = 1;
    },
  };
}
