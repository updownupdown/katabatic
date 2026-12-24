// Just enough of a page to run the real game in Node, drawn by Skia (the same
// drawing engine Chrome uses), so it can be played and looked at without a phone.
import { Path2D, createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
for (const w of [400, 600, 700]) {
  const f = fileURLToPath(new URL(`../fonts/archivo-${w}.woff2`, import.meta.url));
  if (existsSync(f)) GlobalFonts.registerFromPath(f, 'Archivo');
}
globalThis.Path2D ??= Path2D;
globalThis.document ??= { createElement: () => createCanvas(1, 1) };
export { createCanvas };
