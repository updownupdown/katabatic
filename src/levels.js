// The crossings. Each is a sky, some weather and a list of phrases for course.js.
import { rng } from './util.js';

import { LOOKS } from './looks.js';

export const LEVELS = [
  {
    id: 'first-light', gentle: true, sight: 'lighthouse', name: 'First light', sub: 'Clear dawn, wide ledges', look: LOOKS.dawn, seed: 4, grade: 0.055, key: 0,
    phrases: [
      // out along the shore
      ['glide', 110], ['hills', 1, { size: 8 }], ['ice'], ['glide', 60], ['gap', 'S'], ['rest', 80], ['hills', 2], ['arch'], ['ice'], ['gap', 'M'], ['relic', 'sky'],
      ['rest', 90], ['high', 2], ['relic', 'deck'], ['glide', 60], ['drop', 13], ['hills', 2, { size: 9 }], ['gap', 'S'], ['ice'], ['rest', 90],
      // and then the shelf lets go
      ['chase', 'calving', 25, 'The shelf is breaking up'], ['glide', 60], ['gap', 'S'], ['hills', 1, { size: 9 }], ['relic', 'far'], ['ice'], ['gap', 'S'], ['drop', 14], ['gap', 'M'], ['glide', 50], ['safe'], ['rest', 110],
    ],
  },
  {
    id: 'moonrise', sight: 'domes', name: 'Moonrise', sub: 'Black ice under a low moon', look: LOOKS.moon, seed: 8, grade: 0.058, key: 5,
    phrases: [
      ['glide', 80], ['gap', 'S'], ['blackice', 56], ['hills', 2], ['relic', 'far'], ['arch'], ['gap', 'M'], ['rest', 90], ['glaze', 90], ['ice', { count: 2 }], ['high', 3], ['blackice', 64], ['gap', 'M'], ['rest', 90],
      ['title', 'Under the ice'], ['cave', 220], ['relic', 'roof'], ['gap', 'S'], ['cave', 240], ['drop', 18], ['title', 'Out under the stars', 'shower'], ['hills', 3, { size: 12 }],
      ['rest', 80], ['blackice', 70], ['gap', 'M'], ['ice', { flat: true }], ['slots', 3], ['gap', 'L'], ['relic', 'ledge'], ['drop', 16], ['glide', 90],
    ],
  },
  {
    id: 'green-road', wide: 5, sight: 'ship', name: 'The green road', sub: 'Northern lights from edge to edge', look: LOOKS.green, seed: 15, grade: 0.06, key: 2,
    phrases: [
      ['glide', 70], ['hills', 2], ['gap', 'M'], ['gap', 'M'], ['relic', 'ledge'], ['high', 3], ['relic', 'deck'], ['ice'], ['rest', 100], ['slots', 3], ['drop', 18], ['arch'], ['gap', 'L'], ['rest', 90], ['hills', 3], ['blackice', 60], ['ice', { count: 2 }], ['gap', 'M'], ['glaze', 90], ['gap', 'L'],
      ['rest', 110], ['title', 'Warm air over black water'], ['rift', 92], ['glide', 40], ['rift', 104], ['relic', 'sky'], ['hills', 1], ['rift', 160], ['rest', 90], ['bridge', 80], ['gap', 'M'], ['glide', 70],
    ],
  },
  {
    id: 'spindrift', wide: 7, sight: 'turbines', name: 'Spindrift', sub: 'Snow running over the ground, big hills', look: LOOKS.day, seed: 23, grade: 0.062, key: 7,
    phrases: [
      ['glide', 80], ['drop', 14], ['hills', 3, { size: 12 }], ['relic', 'far'], ['gap', 'M'], ['powder', 80], ['gap', 'M'], ['ice', { flat: true }], ['bridge', 80], ['drop', 18], ['rest', 90], ['hills', 2, { size: 13, wide: 104 }], ['slots', 3], ['arch'], ['gap', 'L'], ['relic', 'sky'], ['powder', 70], ['high', 3, { len: 40, gap: 34 }],
      ['rest', 80], ['drop', 20], ['gap', 'L'], ['glide', 60],
      ['chase', 'avalanche', 26, 'Avalanche'], ['plunge', 200, 58], ['gap', 'S'], ['hills', 2, { size: 10 }], ['ice'], ['drop', 20], ['gap', 'M'], ['relic', 'ledge'], ['plunge', 180, 50], ['gap', 'L'], ['glide', 60], ['safe'], ['rest', 110],
    ],
  },
  {
    id: 'sea-smoke', bare: true, hard: true, wide: 10, sight: 'whale', name: 'Sea smoke', sub: 'Broken ice in the fog', look: LOOKS.dusk, seed: 37, grade: 0.058, key: 10,
    phrases: [
      ['rest', 90], ['gap', 'M'], ['blackice', 64], ['slots', 4], ['gap', 'M'], ['arch'], ['bridge', 90], ['relic', 'low'], ['gap', 'L'], ['rest', 90], ['blackice', 72], ['hills', 2], ['ice', { count: 2 }], ['gap', 'M'], ['gap', 'L'], ['relic', 'sky'], ['rest', 90], ['high', 3, { len: 38, gap: 34 }], ['slots', 4], ['arch'], ['blackice', 64], ['gap', 'L'], ['rest', 90],
      ['chase', 'breakup', 27, 'The floe is splitting'], ['blackice', 60], ['slots', 4], ['gap', 'M'], ['blackice', 60], ['slots', 5], ['relic', 'far'], ['ice', { flat: true }], ['gap', 'L'], ['slots', 3], ['gap', 'M'], ['glide', 50], ['safe'], ['rest', 110],
    ],
  },
  {
    id: 'long-snow', bare: true, wide: 13, hard: true, sight: 'camp', name: 'Long snow', sub: 'Big slow flakes, deep drifts', look: LOOKS.snow, seed: 44, grade: 0.066, key: 3,
    phrases: [
      ['glide', 80], ['drop', 14], ['hills', 2, { size: 11 }], ['relic', 'far'], ['powder', 80], ['glide', 40], ['ice'], ['drop', 20], ['powder', 70], ['gap', 'L'], ['high', 2, { len: 60 }], ['relic', 'low'], ['rest', 90], ['powder', 80], ['glide', 50], ['ice', { flat: true, count: 2 }], ['hills', 3, { size: 12 }], ['glide', 50], ['arch'], ['gap', 'L'], ['rest', 90], ['glaze', 100], ['gap', 'XL'], ['drop', 18], ['gap', 'M'],
      ['rest', 120], ['title', 'The long way down'], ['plunge', 420, 142], ['gap', 'XL'], ['relic', 'sky'], ['plunge', 260, 80], ['hills', 2, { size: 13 }], ['powder', 60], ['rest', 110],
    ],
  },
  {
    id: 'whiteout', bare: true, wide: 17, hard: true, sight: 'mast', name: 'Whiteout', sub: 'A storm is coming up behind you', look: LOOKS.storm, seed: 52, grade: 0.064, key: 8, storm: { head: 110, speed: 30 },
    phrases: [
      ['glide', 90], ['gap', 'M'], ['arch'], ['hills', 2], ['ice', { count: 2 }], ['high', 2], ['relic', 'deck'], ['gap', 'L'], ['rest', 90], ['slots', 3], ['glaze', 90], ['ice', { flat: true }], ['drop', 18], ['gap', 'M'], ['relic', 'ledge'], ['arch'], ['gap', 'L'], ['rest', 80], ['hills', 3], ['blackice', 64], ['bridge', 80], ['gap', 'XL'],
      ['rest', 80], ['hills', 2, { size: 13 }], ['slots', 4], ['drop', 22], ['gap', 'L'], ['title', 'It has caught your scent'], ['plunge', 200, 56], ['gap', 'M'], ['ice', { count: 2 }], ['gap', 'L'], ['relic', 'sky'], ['drop', 20], ['gap', 'XL'], ['glide', 80],
    ],
  },
  {
    id: 'solar-storm', bare: true, wide: 20, hard: true, sight: 'observatory', name: 'Solar storm', sub: 'The whole sky is moving', look: LOOKS.solar, seed: 66, grade: 0.068, key: 1,
    phrases: [
      ['rest', 90], ['drop', 16], ['hills', 2, { size: 12 }], ['gap', 'L'], ['bridge', 90], ['slots', 4], ['drop', 22], ['gap', 'XL'], ['relic', 'sky'], ['rest', 90], ['arch'], ['blackice', 72], ['ice', { flat: true, count: 2 }], ['gap', 'L'], ['hills', 3, { size: 14, wide: 104 }], ['relic', 'far'], ['rest', 90], ['chase', 'avalanche', 28, 'The mountain is waking'], ['glaze', 100], ['gap', 'XL'], ['arch'], ['high', 3, { len: 38, gap: 36 }], ['gap', 'L'], ['drop', 22], ['gap', 'XL'], ['safe'],
      ['rest', 120], ['title', 'The Rift'], ['plunge', 220, 62], ['rift', 250, { drafts: 3, drop: 14 }], ['relic', 'ledge'], ['drop', 22], ['hills', 2, { size: 13 }], ['rest', 120],
    ],
  },
];

/** The long night: a new sky and a new road every day, with the storm always gaining. */
export function longNight(day) {
  const R = rng(day * 31 + 7), pick = a => a[Math.floor(R() * a.length)];
  const names = ['green', 'moon', 'day', 'dusk', 'snow', 'solar', 'dawn', 'storm'], look = LOOKS[names[day % names.length]], phrases = [['glide', 100]];
  let last = '';
  for (let i = 0; i < 62; i++) {
    const hard = Math.min(1, i / 40), bag = ['glide', 'hills', 'hills', 'rollers', 'ice', 'ice', 'gap', 'gap', 'gap', 'bridge', 'high', 'arch', 'slots', 'drop', 'blackice', 'powder', 'glaze', 'plunge', 'rift'];
    let p = pick(bag); while (p === last) p = pick(bag); last = p; if (i % 9 === 8) p = 'rest';
    if (p === 'gap') phrases.push([p, pick(hard < 0.2 ? ['S', 'M'] : hard < 0.55 ? ['M', 'M', 'L'] : ['M', 'L', 'L', 'XL'])]);
    else if (p === 'ice') phrases.push([p, { count: R() < hard * 0.6 ? 2 : 1, flat: R() < hard * 0.5 }]);
    else if (p === 'hills' || p === 'rollers' || p === 'slots') phrases.push([p, 2 + Math.floor(R() * 2) + (p === 'hills' ? 0 : 1)]);
    else if (p === 'drop') phrases.push([p, 13 + R() * 9]); else if (p === 'arch') phrases.push([p]); else if (p === 'high') phrases.push([p, 2 + Math.floor(R() * 2)]); else if (p === 'plunge') phrases.push([p, 160 + R() * 120, 50 + R() * 26]); else if (p === 'rift') phrases.push([p, 86 + R() * 40 + 40 * hard]); else phrases.push([p, 60 + Math.floor(R() * 40)]);
  }
  return { id: 'long-night', sight: pick(['ship', 'mast', 'camp', 'domes', 'observatory', 'lighthouse']), name: 'The long night', sub: 'A new road every day, as far as you can go', look: { storm: LOOKS.storm.storm, ...look }, seed: 1000 + day, grade: 0.062, key: day % 12, storm: { head: 160, speed: 20, gain: 0.06 }, phrases, endless: true };
}
