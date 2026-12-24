// Weather drawn over the ice: blowing snow, flakes, ground drift, fog and glitter.
import { clamp, lerp, hash, alpha, TAU } from './util.js';

export function makeWeather(look) {
  const w = look.weather || {}, streaks = [], flakes = [], glints = [], drifts = [];
  const nS = Math.round(54 * (w.streaks ?? 1)), nF = Math.round(120 * (w.snow ?? 0)), nG = Math.round(60 * (w.glitter ?? 0)), nD = Math.round(26 * (w.drift ?? 0));
  for (let i = 0; i < nS; i++) streaks.push({ x: hash(i) * 1100, y: hash(i + 50) * 460, z: 0.45 + hash(i + 99) * 0.75, a: 0.5 });
  for (let i = 0; i < nF; i++) flakes.push({ x: hash(i * 2 + 5) * 1100, y: hash(i * 3 + 50) * 460, z: 0.4 + hash(i + 9) * 0.9, p: hash(i) * 6 });
  for (let i = 0; i < nG; i++) glints.push({ x: hash(i * 7 + 3), y: hash(i * 11 + 8), p: hash(i + 1) * 6, s: 0.6 + hash(i + 77) * 1.5 });
  for (let i = 0; i < nD; i++) drifts.push({ x: hash(i * 5) * 200, h: 0.15 + hash(i * 9) * 1.5, l: 6 + hash(i * 4) * 12, v: 1.15 + hash(i) * 0.5, p: hash(i * 3) * 6 });
  let fogBand = null;
  const snowCol = look.snow[0], cream = look.streak || '#ffe9cf';

  return {
    /** Snow on the wind. Each streak takes the angle of the wind where it is, so what's ahead shows early. */
    streaks(c, v, dt, sim) {
      const { W, H, k } = v, w2 = W + 220, h2 = H + 160;
      for (const far of [true, false]) {
        c.strokeStyle = far ? snowCol : cream; c.lineWidth = far ? 1 : 1.5; c.globalAlpha = far ? 0.24 : 0.34; c.beginPath();
        for (let i = far ? 0 : 1; i < streaks.length; i += 2) {
          const p = streaks[i], wx = v.wx(p.x), ang = sim.course.windA(wx), amp = sim.course.windS(wx), g = clamp((amp - 0.9) / 0.6, 0, 1);
          p.a = lerp(p.a, ang, 1 - Math.exp(-dt * 9));
          const sp = (230 + 330 * g) * p.z, ca = Math.cos(p.a), sa = Math.sin(p.a);
          p.x += (sp * ca - sim.vx * k * 0.55 * p.z) * dt; p.y -= sp * sa * dt;
          p.x = ((p.x + 110) % w2 + w2) % w2 - 110; p.y = ((p.y + 80) % h2 + h2) % h2 - 80;
          const l = (12 + 24 * p.z) * (0.8 + 1.1 * g);
          c.moveTo(p.x, p.y); c.lineTo(p.x - l * ca, p.y + l * sa);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    /** Drift running along the ground like water. */
    ground(c, v, dt, sim) {
      if (!drifts.length) return;
      const span = v.x1 - v.x0 + 40;
      c.strokeStyle = snowCol; c.lineCap = 'round';
      drifts.forEach((d, i) => {
        d.x += (sim.vx * d.v + 9) * dt;
        const x = v.x0 - 20 + (((d.x - v.x0) % span) + span) % span;
        c.globalAlpha = 0.2 + 0.4 * hash(i); c.lineWidth = (0.09 + 0.17 * hash(i + 4)) * v.k; c.beginPath();
        for (let j = 0; j <= 7; j++) { const q = x + d.l * j / 7; c.lineTo(v.px(q), v.py(sim.course.land(q) + d.h * (0.4 + 0.6 * Math.sin(Math.PI * j / 7)) + 0.22 * Math.sin(q * 0.7 + v.t * 5 + d.p))); }
        c.stroke();
      });
      c.globalAlpha = 1;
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
            p.x += (60 * Math.cos(sim.wind) * sim.amp - sim.vx * k * 0.42 * z + Math.sin(t * 1.4 + p.p) * 14) * dt;
            p.y += (62 - 70 * Math.sin(sim.wind) * (sim.amp - 0.6)) * z * dt;
            p.x = ((p.x + 30) % w2 + w2) % w2 - 30; p.y = ((p.y + 30) % h2 + h2) % h2 - 30;
            const r = 1 + z * 1.7; c.moveTo(p.x + r, p.y); c.arc(p.x, p.y, r, 0, TAU);
          }
          c.fill();
        }
        c.globalAlpha = 1;
      }
      if (glints.length) {
        // Ice crystals in still air: each one flashes for a moment as it turns.
        c.strokeStyle = '#ffffff'; c.lineWidth = 1;
        for (const g of glints) {
          const b = Math.sin(t * g.s * 2 + g.p); if (b < 0.55) continue;
          const x = ((g.x * W * 1.2 - v.camX * k * 0.12 * g.s) % (W + 20) + W + 20) % (W + 20) - 10, y = g.y * H * 0.86 + Math.sin(t * 0.6 + g.p) * 8, r = (b - 0.55) * 9 * g.s;
          c.globalAlpha = (b - 0.5) * 1.5; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r * 1.4); c.lineTo(x, y + r * 1.4); c.stroke();
        }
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
      const { W, H, k } = v, n = 4;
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
