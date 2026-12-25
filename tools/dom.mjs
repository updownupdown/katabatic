// Just enough of a page to run the real game in Node, drawn by Skia (the same
// drawing engine Chrome uses), so it can be played and looked at without a phone.
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
const lib = await import('@napi-rs/canvas').catch(() => null);

/** Where the drawing library isn't installed, a canvas that takes every call and draws nothing: enough to test touches and rules. */
function blank(width, height) {
  const own = { canvas: null, measureText: s => ({ width: String(s).length * 8 }), createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) }, fade = { addColorStop() {} };
  const c = new Proxy(own, { get: (o, k) => (k in o ? o[k] : /^create.*(Gradient|Pattern)$/.test(k) ? () => fade : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { width, height, getContext: () => c, toBuffer: () => Buffer.alloc(0) };
}
const createCanvas = lib ? lib.createCanvas : blank;
if (lib) for (const w of [400, 600, 700]) {
  const f = fileURLToPath(new URL(`../fonts/archivo-${w}.woff2`, import.meta.url));
  if (existsSync(f)) lib.GlobalFonts.registerFromPath(f, 'Archivo');
}
globalThis.Path2D ??= lib ? lib.Path2D : class {};
// Pictures load from the repository, at once.
if (lib && !globalThis.Image) { const { readFileSync } = await import('node:fs'); globalThis.Image = class extends lib.Image { set src(p) { super.src = readFileSync(fileURLToPath(new URL('../' + p, import.meta.url))); } get src() { return super.src; } }; }
globalThis.document ??= { createElement: () => createCanvas(1, 1) };
export { createCanvas };
