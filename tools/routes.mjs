// node tools/routes.mjs : reads every crossing's real ground and writes the line for its card into src/routes.js. Run it again when a course changes (a test will tell you).
import { writeFileSync } from 'node:fs'; import { LEVELS } from '../src/levels.js'; import { buildCourse } from '../src/course.js';
const N = 112;
/** Height above the straight way down from start to hut, in metres, at N + 1 points; where the shelters are and where the wide chasms open and close, 0 to 1. */
export function routeOf(def) {
  const c = buildCourse(def), L = c.len, a = c.land(4), b = c.land(L - 4), at = q => { const g = c.gaps.find(g => q > g.lip && q < g.far), h = g ? g.top + (g.y - g.top) * (q - g.lip) / (g.far - g.lip) : c.land(q); return h - a - (b - a) * q / L; }, r = v => Math.round(v * 1e4) / 1e4, mean = i => { let s = 0; for (let j = -4; j <= 4; j++) s += at(Math.min(L - 4, Math.max(4, (i + j / 9) / N * L))); return s / 9; };
  return { rise: Array.from({ length: N + 1 }, (_, i) => Math.round(mean(i) * 2) / 2 + 0), rests: c.rests.filter(([q]) => q > 150 && q < L - 220).map(([q]) => r(q / L)), wide: c.gaps.filter(g => ['L', 'XL', 'rift'].includes(g.size)).map(g => [r(g.lip / L), r(g.wall / L)]) };
}
export const file = () => `// The shape of every crossing, for its card. Written by tools/routes.mjs from the real courses: don't edit by hand.\nexport const ROUTES = {\n${LEVELS.map(d => `  '${d.id}': ${JSON.stringify(routeOf(d))},`).join('\n')}\n};\n`;
if (process.argv[1]?.endsWith('routes.mjs')) { writeFileSync('src/routes.js', file()); console.log(`${(file().length / 1024).toFixed(1)} KB`); }
