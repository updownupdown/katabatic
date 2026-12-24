// The crossings. Each is a sky, some weather and a list of phrases for course.js.
import { rng } from './util.js';

const GREEN = ['#b8ffd9', '#3ed6a0', '#7f5ad0'], ROSE = ['#ffb3d6', '#b45ad0', '#4a5ae0'], TEAL = ['#9affe6', '#2fa8c8', '#4a5ae0'];

const LOOKS = {
  dawn: {
    sky: ['#17203f', '#4d4f80', '#c98391', '#ffc79c', '#ffe0b4'], stars: 0.3, seed: 0,
    sun: { x: 0.74, y: 0.66, r: 190, colour: '#ffe9b8', strength: 0.9, disc: 15, discColour: '#fff6df' },
    ridges: ['#9d7a96', '#6f6088', '#4b4a75'], snow: ['#fff3e6', '#cfaebb', '#9486aa', '#655f8f', '#3f426f'], ink: '#1b1d38',
    pit: ['#544f80', '#1d1f42', '#8d7fa8'], ice: ['#6f9fc0', '#a9e6f5'], fog: '#ffd9c0', streak: '#fff1dc',
    aurora: { base: 0, full: 0.62, colours: [['#d2ffd9', '#58d8b0', '#b07ae0'], ['#ffd0e0', '#e07ac0', '#6a5ae0']] },
    weather: { streaks: 0.6 },
  },
  moon: {
    // Blue hour: one enormous moon coming up behind the mountains, and nothing else shouting.
    sky: ['#0a1130', '#1c2c62', '#4a5f9c', '#a3a2c0', '#ecccb8'], stars: 0.55, seed: 2,
    moon: { x: 0.63, y: 0.6, r: 74, colour: '#fff0d6' },
    ridges: ['#5a6ba3', '#3b4d88', '#26366b'], snow: ['#eef1ff', '#a9b6e0', '#6c80bd', '#435796', '#28386d'], ink: '#0a1130',
    pit: ['#22316a', '#050918', '#5366a8'], ice: ['#6f8fd6', '#c6ddff'], fog: '#c9c6de', streak: '#fff2e2',
    aurora: { base: 0.12, full: 0.85, colours: [['#d6fff0', '#5ac8c8', '#5a6ae0'], ['#ffd6ea', '#b07ae0', '#4a5ae0']] },
    weather: { streaks: 0.4, motes: 1 },
  },
  green: {
    sky: ['#04100f', '#0b2c2d', '#1d5a55'], stars: 1, seed: 0,
    ridges: ['#174a49', '#12383a', '#0d2a2d'], snow: ['#d6efe6', '#5fa19c', '#34787a', '#1d565b', '#0f3a40'],
    pit: ['#0d3a3d', '#020b0b', '#2a6d6f'], ice: ['#3d8f96', '#7fe0f0'], fog: '#9cc9c0', storm: ['#4d7a78', '#86aaa5', '#c3d8d2'],
    aurora: { base: 0.36, full: 1.05, colours: [GREEN, ['#9affc8', '#2fae98', '#c25a9a'], ROSE] },
    weather: {},
  },
  steel: {
    sky: ['#14222e', '#35586a', '#8db0ae', '#e3e2c4'], stars: 0.25, seed: 5,
    sun: { x: 0.3, y: 0.56, r: 150, colour: '#fff6d2', strength: 0.75, disc: 12, discColour: '#fffbe8' },
    ridges: ['#86a5a6', '#648890', '#466c78'], snow: ['#fbfffd', '#b9d0d2', '#82a6ae', '#527e8b', '#325a69'], ink: '#0f1f29',
    pit: ['#3f6673', '#10252f', '#7da3a9'], ice: ['#5a9fb0', '#a4ecf7'], fog: '#e9efe2', streak: '#ffffff',
    aurora: { base: 0, full: 0.72, colours: [['#d8ffcf', '#6fd89a', '#4a9ad0'], TEAL] },
    weather: { streaks: 1.7, drift: 1.25 },
  },
  smoke: {
    sky: ['#100d28', '#38315f', '#8573a6', '#c9b2cb'], stars: 0.6, seed: 9,
    ridges: ['#7d6d9e', '#5a4e80', '#403965'], snow: ['#f4eaf6', '#bda6cb', '#8a76a8', '#5c4f85', '#3a3463'], ink: '#120f28',
    pit: ['#3a3266', '#0c0a22', '#74629a'], ice: ['#7a86c8', '#c2dcff'], fog: '#dccbe0', streak: '#fbeef5',
    aurora: { base: 0.14, full: 1, colours: [ROSE, ['#b8ffe6', '#4ac0c0', '#7f5ad0'], ['#ffd0ea', '#e06ab8', '#6a4ae0']] },
    weather: { streaks: 0.45, fog: 1 },
  },
  snow: {
    sky: ['#0a1720', '#22404f', '#5b8490', '#9db9b6'], stars: 0.3, seed: 13,
    ridges: ['#5a828d', '#406874', '#2c505d'], snow: ['#ffffff', '#b4d0d2', '#7ba4aa', '#4a7983', '#2b5561'], ink: '#0a1a21',
    pit: ['#2b5562', '#081a21', '#6698a2'], ice: ['#4c95a6', '#9deaf2'], fog: '#d5e6e2', streak: '#f3fbf6',
    aurora: { base: 0.08, full: 0.95, colours: [['#e8ffb8', '#8fd860', '#2fae98'], GREEN, TEAL] },
    weather: { streaks: 0.3, snow: 1, fog: 0.35 },
  },
  storm: {
    sky: ['#070d10', '#1b3034', '#48696a', '#7f9d95'], stars: 0.35, seed: 21,
    ridges: ['#456665', '#314f51', '#213b3f'], snow: ['#e3efe9', '#8fb0ab', '#5c8583', '#365f61', '#1c4246'], ink: '#050f10',
    pit: ['#1c4246', '#040e10', '#4d7a78'], ice: ['#3d8f96', '#8fe6ee'], fog: '#b9cfc8', storm: ['#5b7f7c', '#93b1ab', '#cfe0da'],
    aurora: { base: 0.12, full: 1, colours: [GREEN, ['#ffc0b0', '#e0605a', '#a03a9a'], ROSE] },
    weather: { streaks: 1.6, snow: 0.6, drift: 0.8 },
  },
  solar: {
    sky: ['#07030d', '#1d0a28', '#451a42', '#7a3354'], stars: 1.1, seed: 31,
    ridges: ['#4b2049', '#34163b', '#230e2c'], snow: ['#ffe6ec', '#bb87a8', '#815486', '#503266', '#2f1c48'], ink: '#0c0414',
    pit: ['#34163f', '#07020d', '#7a4478'], ice: ['#8a70c8', '#d0c8ff'], fog: '#e0b0c8', streak: '#ffe0dc',
    aurora: { base: 0.52, full: 1.15, height: 1.3, colours: [['#ffd0c0', '#f0504a', '#a0208a'], ['#d0ffc8', '#4ad890', '#c03a6a'], ['#ffb0d8', '#d03aa0', '#5a3ae0'], ['#ffe0b0', '#f08a4a', '#c0306a']] },
    weather: { streaks: 0.7, motes: 0.5 },
  },
};

export const LEVELS = [
  {
    id: 'first-light', sight: 'balloon', name: 'First light', sub: 'Clear dawn, wide ledges', look: LOOKS.dawn, seed: 4, grade: 0.055, key: 0,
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
    id: 'spindrift', wide: 5, sight: 'turbines', name: 'Spindrift', sub: 'Snow running over the ground, big hills', look: LOOKS.steel, seed: 23, grade: 0.062, key: 7,
    phrases: [['glide', 70], ['hills', 3, { size: 13 }], ['gap', 'M'], ['powder', 80], ['gap', 'M'], ['ice', { flat: true }], ['bridge', 80], ['drop', 18], ['rest', 90], ['hills', 2, { size: 13, wide: 104 }], ['slots', 3], ['arch'], ['gap', 'L'], ['powder', 70], ['rest', 80], ['gap', 'M'], ['ice', { count: 2 }], ['gap', 'L'], ['drop', 20], ['glide', 60]],
  },
  {
    id: 'sea-smoke', wide: 8, sight: 'lighthouse', name: 'Sea smoke', sub: 'Broken ice in the fog', look: LOOKS.smoke, seed: 37, grade: 0.058, key: 10,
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
  const names = ['green', 'moon', 'snow', 'smoke', 'solar', 'steel', 'storm'], look = LOOKS[names[day % names.length]], phrases = [['glide', 100]];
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
