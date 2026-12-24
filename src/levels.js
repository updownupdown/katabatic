// The crossings. Each is a sky, some weather and a list of phrases for course.js.
import { rng } from './util.js';

import { LOOKS } from './looks.js';

export const LEVELS = [
  {
    id: 'first-light', sight: 'lighthouse', name: 'First light', sub: 'Clear dawn, wide ledges', look: LOOKS.dawn, seed: 4, grade: 0.055, key: 0,
    phrases: [['glide', 110], ['hills', 1, { size: 8 }], ['ice'], ['glide', 70], ['gap', 'S'], ['rest', 90], ['hills', 2], ['arch'], ['glide', 60], ['ice'], ['gap', 'S'], ['bridge', 70], ['rest', 90], ['gap', 'M'], ['drop', 13], ['gap', 'M'], ['glide', 70]],
  },
  {
    id: 'moonrise', sight: 'domes', name: 'Moonrise', sub: 'Thin ice under a low moon', look: LOOKS.moon, seed: 8, grade: 0.058, key: 5,
    phrases: [['glide', 80], ['gap', 'S'], ['thinice', 56], ['hills', 2], ['arch'], ['gap', 'M'], ['rest', 90], ['glaze', 90], ['ice', { count: 2 }], ['bridge', 80], ['thinice', 64], ['gap', 'M'], ['rest', 90], ['drop', 16], ['gap', 'S'], ['ice', { flat: true }], ['gap', 'L'], ['glide', 70]],
  },
  {
    id: 'green-road', wide: 4, sight: 'ship', name: 'The green road', sub: 'Northern lights from edge to edge', look: LOOKS.green, seed: 15, grade: 0.06, key: 2,
    phrases: [['glide', 70], ['hills', 2], ['gap', 'M'], ['gap', 'M'], ['bridge', 90], ['ice'], ['rest', 100], ['slots', 3], ['drop', 18], ['arch'], ['gap', 'L'], ['rest', 90], ['hills', 3], ['thinice', 60], ['ice', { count: 2 }], ['gap', 'M'], ['glaze', 90], ['gap', 'L'], ['slots', 3], ['bridge', 80], ['gap', 'M'], ['rest', 90]],
  },
  {
    id: 'spindrift', wide: 5, sight: 'turbines', name: 'Spindrift', sub: 'Snow running over the ground, big hills', look: LOOKS.day, seed: 23, grade: 0.062, key: 7,
    phrases: [['glide', 70], ['hills', 3, { size: 13 }], ['gap', 'M'], ['powder', 80], ['gap', 'M'], ['ice', { flat: true }], ['bridge', 80], ['drop', 18], ['rest', 90], ['hills', 2, { size: 13, wide: 104 }], ['slots', 3], ['arch'], ['gap', 'L'], ['powder', 70], ['rest', 80], ['gap', 'M'], ['ice', { count: 2 }], ['gap', 'L'], ['drop', 20], ['glide', 60]],
  },
  {
    id: 'sea-smoke', wide: 8, sight: 'whale', name: 'Sea smoke', sub: 'Broken ice in the fog', look: LOOKS.dusk, seed: 37, grade: 0.058, key: 10,
    phrases: [['rest', 90], ['gap', 'M'], ['thinice', 64], ['slots', 4], ['gap', 'M'], ['arch'], ['bridge', 90], ['gap', 'L'], ['rest', 90], ['thinice', 72], ['hills', 2], ['gap', 'M'], ['gap', 'L'], ['rest', 90], ['slots', 4], ['arch'], ['thinice', 64], ['gap', 'L'], ['glide', 60]],
  },
  {
    id: 'long-snow', wide: 5, hard: true, sight: 'camp', name: 'Long snow', sub: 'Big slow flakes, deep drifts', look: LOOKS.snow, seed: 44, grade: 0.066, key: 3,
    phrases: [['glide', 70], ['powder', 90], ['hills', 2, { size: 13 }], ['ice'], ['drop', 20], ['powder', 70], ['gap', 'L'], ['bridge', 90], ['rest', 90], ['powder', 80], ['glide', 50], ['ice', { flat: true, count: 2 }], ['hills', 3, { size: 12 }], ['glide', 50], ['arch'], ['gap', 'L'], ['rest', 90], ['glaze', 100], ['gap', 'XL'], ['drop', 18], ['gap', 'M'], ['glide', 60]],
  },
  {
    id: 'whiteout', wide: 8, hard: true, sight: 'mast', name: 'Whiteout', sub: 'A storm is coming up behind you', look: LOOKS.storm, seed: 52, grade: 0.064, key: 8, storm: { head: 130, speed: 25 },
    phrases: [['glide', 90], ['gap', 'M'], ['arch'], ['hills', 2], ['ice', { count: 2 }], ['bridge', 80], ['gap', 'L'], ['rest', 90], ['slots', 3], ['glaze', 90], ['ice', { flat: true }], ['drop', 18], ['gap', 'M'], ['arch'], ['gap', 'L'], ['rest', 80], ['hills', 3], ['thinice', 64], ['bridge', 80], ['gap', 'XL'], ['glide', 70]],
  },
  {
    id: 'solar-storm', wide: 9, hard: true, sight: 'observatory', name: 'Solar storm', sub: 'The whole sky is moving', look: LOOKS.solar, seed: 66, grade: 0.068, key: 1,
    phrases: [['rest', 90], ['hills', 2, { size: 13 }], ['gap', 'L'], ['bridge', 90], ['slots', 4], ['drop', 22], ['gap', 'XL'], ['rest', 90], ['arch'], ['thinice', 72], ['ice', { flat: true, count: 2 }], ['gap', 'L'], ['hills', 3, { size: 14, wide: 104 }], ['rest', 90], ['glaze', 100], ['gap', 'XL'], ['arch'], ['bridge', 80], ['gap', 'L'], ['drop', 22], ['gap', 'XL'], ['rest', 100]],
  },
];

/** The long night: a new sky and a new road every day, with the storm always gaining. */
export function longNight(day) {
  const R = rng(day * 31 + 7), pick = a => a[Math.floor(R() * a.length)];
  const names = ['green', 'moon', 'day', 'dusk', 'snow', 'solar', 'dawn', 'storm'], look = LOOKS[names[day % names.length]], phrases = [['glide', 100]];
  let last = '';
  for (let i = 0; i < 62; i++) {
    const hard = Math.min(1, i / 40), bag = ['glide', 'hills', 'hills', 'rollers', 'ice', 'ice', 'gap', 'gap', 'gap', 'bridge', 'bridge', 'arch', 'slots', 'drop', 'thinice', 'powder', 'glaze'];
    let p = pick(bag); while (p === last) p = pick(bag); last = p; if (i % 9 === 8) p = 'rest';
    if (p === 'gap') phrases.push([p, pick(hard < 0.2 ? ['S', 'M'] : hard < 0.55 ? ['M', 'M', 'L'] : ['M', 'L', 'L', 'XL'])]);
    else if (p === 'ice') phrases.push([p, { count: R() < hard * 0.6 ? 2 : 1, flat: R() < hard * 0.5 }]);
    else if (p === 'hills' || p === 'rollers' || p === 'slots') phrases.push([p, 2 + Math.floor(R() * 2) + (p === 'hills' ? 0 : 1)]);
    else if (p === 'drop') phrases.push([p, 13 + R() * 9]); else if (p === 'arch') phrases.push([p]); else phrases.push([p, 60 + Math.floor(R() * 40)]);
  }
  return { id: 'long-night', sight: pick(['ship', 'mast', 'camp', 'domes', 'observatory', 'lighthouse']), name: 'The long night', sub: 'A new road every day, as far as you can go', look: { storm: LOOKS.storm.storm, ...look }, seed: 1000 + day, grade: 0.062, key: day % 12, storm: { head: 160, speed: 20, gain: 0.06 }, phrases, endless: true };
}
