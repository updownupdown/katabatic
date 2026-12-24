// Menus at several screen shapes.
import { openGame } from './play.mjs';
const [w, h, name] = process.argv.slice(2); const g = await openGame({ w: +w, h: +h, dpr: 1 });
g.frames(120); g.shot(`fit-${name}-title`); g.tap('crossings'); g.frames(30); g.shot(`fit-${name}-crossings`); g.tap('back'); g.tap('kites'); g.shot(`fit-${name}-kites`); g.tap('back'); g.tap('settings'); g.shot(`fit-${name}-settings`);
g.tap('back'); g.tap('play'); g.frames(40); g.s.sim.x = g.s.sim.course.len - 5; g.frames(300); g.shot(`fit-${name}-result`);
