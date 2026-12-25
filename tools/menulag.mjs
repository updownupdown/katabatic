// node tools/menulag.mjs : what the menus cost, at a Pixel 7's pixel count, painted in software. For each page: the longest
// freeze while it opens, the time per second of standing still, and per frame while a list is being moved.
import { openGame } from './play.mjs';
const now = () => Number(process.hrtime.bigint()) / 1e6, g = await openGame({ w: 915, h: 412, dpr: 2.625, store: {} }), all = () => ['game', 'menu'].map(id => document.getElementById(id)).filter(c => c?.getContext && c.width > 20), settle = () => { for (const c of all()) c.getContext('2d').getImageData(0, 0, 1, 1); };
const run = (n, each) => { let sum = 0, worst = 0; for (let i = 0; i < n; i++) { each?.(i); const t = now(); g.frames(1); settle(); const d = now() - t; sum += d; worst = Math.max(worst, d); } return { sum, worst }; };
const timed = f => { const t = now(); f(); settle(); return now() - t; }, out = {};
const page = (name, tap, X = 700, vert) => {
  const open = Math.max(tap ? timed(() => g.tap(tap)) : 0, run(60).worst), rest = run(180); g.touch('down', 7, X, vert ? 300 : 230); const move = run(40, i => g.touch('move', 7, vert ? X : X - (i % 20) * 12, vert ? 300 - (i % 20) * 9 : 230)); g.touch('up', 7, 0, 0); run(30);
  out[name] = `opens in ${open.toFixed(0).padStart(4)} ms at worst | standing still ${(rest.sum / 3).toFixed(0).padStart(4)} ms of work a second | sliding ${(move.sum / 40).toFixed(1).padStart(5)} ms a frame, worst ${move.worst.toFixed(0)}`; console.log(name.padEnd(10), out[name]);
};
run(30); page('title'); page('crossings', 'crossings'); page('moves', 'moves', 130, true); page('kites', 'kites'); page('finds', 'finds'); page('settings', 'settings', 700, true); g.tap('back'); run(20); const t = timed(() => g.tap('play')); run(120); page('pause', 'pause', 100); console.log('Ride pressed: freeze', t.toFixed(0), 'ms;  leaving a ride:', timed(() => g.tap('leave')).toFixed(0), 'ms'); process.exit(0);
