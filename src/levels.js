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
  halo: {
    sky: ['#040a1c', '#0e2850', '#2b6596', '#5c9fc4'], stars: 0.7, seed: 2,
    moon: { x: 0.68, y: 0.27, r: 13, halo: 82 },
    ridges: ['#2a5f8c', '#1d4470', '#133158'], snow: ['#e8f4ff', '#93bbdc', '#5287b8', '#306093', '#1c3f6b'], ink: '#050d20',
    pit: ['#123a66', '#030b1c', '#3a78a8'], ice: ['#4f93c4', '#aeeaff'], fog: '#bcdcf0', streak: '#e6f2ff',
    aurora: { base: 0.1, full: 0.92, colours: [TEAL, GREEN] },
    weather: { streaks: 0.55, glitter: 1.2 },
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
    weather: { streaks: 0.9, glitter: 0.35 },
  },
};

export const LEVELS = [
  {
    id: 'first-light', sight: 'balloon', name: 'First light', sub: 'Clear dawn, easy wind', look: LOOKS.dawn, seed: 4, swing: 0.26, beat: 56, grade: 0.055, soft: 12, key: 0,
    phrases: [['rest', 130], ['glide', 150], ['ice', { tall: 2.8 }], ['glide', 110], ['ice', { tall: 2.8 }], ['rollers', 3], ['rest', 110], ['gap', 'S'], ['glide', 120], ['ice'], ['swell', 130], ['gap', 'S'], ['rollers', 3], ['rest', 100], ['gap', 'M'], ['glide', 90]],
  },
  {
    id: 'diamond-dust', sight: 'domes', name: 'Diamond dust', sub: 'Still air full of ice crystals', look: LOOKS.halo, seed: 8, swing: 0.36, beat: 52, grade: 0.06, soft: 11, key: 5,
    phrases: [['glide', 120], ['ice'], ['swell', 130], ['gap', 'S'], ['glaze', 100], ['ice'], ['rollers', 4], ['rest', 110], ['gap', 'M'], ['swell', 140], ['ice', { count: 2 }], ['glide', 100], ['glaze', 90], ['gap', 'M'], ['rollers', 3], ['rest', 90], ['gap', 'S'], ['glide', 80]],
  },
  {
    id: 'green-road', sight: 'ship', name: 'The green road', sub: 'Northern lights from edge to edge', look: LOOKS.green, seed: 15, swing: 0.44, beat: 48, grade: 0.062, soft: 9.5, key: 2,
    phrases: [['glide', 100], ['rollers', 3], ['gap', 'M'], ['swell', 140], ['ice'], ['ice'], ['gap', 'M'], ['rest', 120], ['glaze', 100], ['gap', 'L'], ['swell', 130], ['rollers', 4], ['ice', { count: 2 }], ['glide', 90], ['gap', 'S'], ['gap', 'M'], ['rest', 120], ['gap', 'L'], ['glide', 90]],
  },
  {
    id: 'spindrift', sight: 'turbines', name: 'Spindrift', sub: 'Snow running over the ground', look: LOOKS.steel, seed: 23, swing: 0.52, beat: 45, grade: 0.066, soft: 8, key: 7,
    phrases: [['glide', 90], ['swell', 120], ['ice'], ['powder', 90], ['gap', 'M'], ['swell', 120], ['swell', 120], ['ice', { count: 2 }], ['rollers', 5], ['gap', 'L'], ['powder', 80], ['ice'], ['glide', 110, { gust: 0.2 }], ['gap', 'M'], ['glaze', 100], ['ice'], ['rest', 100], ['gap', 'L'], ['rollers', 3], ['glide', 80]],
  },
  {
    id: 'sea-smoke', sight: 'lighthouse', name: 'Sea smoke', sub: 'Fog in the low ground', look: LOOKS.smoke, seed: 37, swing: 0.5, beat: 46, grade: 0.06, soft: 8.5, key: 10,
    phrases: [['rest', 100], ['gap', 'M'], ['glide', 110], ['gap', 'M'], ['ice'], ['swell', 140], ['gap', 'L'], ['powder', 80], ['rollers', 4], ['gap', 'M'], ['gap', 'L'], ['rest', 130], ['glaze', 110], ['ice', { count: 2 }], ['gap', 'L'], ['swell', 130], ['gap', 'M'], ['glide', 80]],
  },
  {
    id: 'long-snow', sight: 'camp', name: 'Long snow', sub: 'Big slow flakes, deep drifts', look: LOOKS.snow, seed: 44, swing: 0.56, beat: 45, grade: 0.07, soft: 8, key: 3,
    phrases: [['glide', 90], ['powder', 100], ['rollers', 4], ['ice'], ['powder', 90], ['gap', 'L'], ['swell', 140], ['powder', 80], ['ice', { count: 2 }], ['rollers', 5], ['rest', 110], ['gap', 'L'], ['powder', 80], ['ice'], ['glaze', 110], ['gap', 'XL'], ['swell', 120], ['rollers', 3], ['glide', 90]],
  },
  {
    id: 'whiteout', sight: 'mast', name: 'Whiteout', sub: 'A storm is coming up behind you', look: LOOKS.storm, seed: 52, swing: 0.58, beat: 43, grade: 0.068, soft: 7.5, key: 8, storm: { head: 110, speed: 25 },
    phrases: [['glide', 110], ['ice'], ['gap', 'M'], ['swell', 120], ['rollers', 4], ['ice', { count: 2 }], ['gap', 'L'], ['glaze', 110], ['ice'], ['rest', 110], ['swell', 120], ['gap', 'M'], ['gap', 'M'], ['rollers', 4], ['ice'], ['gap', 'L'], ['powder', 70], ['glaze', 110], ['gap', 'XL'], ['glide', 100]],
  },
  {
    id: 'solar-storm', sight: 'observatory', name: 'Solar storm', sub: 'The whole sky is moving', look: LOOKS.solar, seed: 66, swing: 0.62, beat: 44, grade: 0.072, soft: 8, key: 1,
    phrases: [['rest', 110], ['swell', 140], ['gap', 'L'], ['rollers', 5], ['ice', { count: 2 }], ['gap', 'XL'], ['glaze', 120], ['ice'], ['ice'], ['swell', 130], ['gap', 'L'], ['gap', 'L'], ['rest', 130], ['rollers', 5], ['gap', 'XL'], ['powder', 70], ['swell', 130], ['glaze', 110], ['gap', 'XL'], ['rest', 130]],
  },
];

/** The long night: a new sky and a new road every day, with the storm always gaining. */
export function longNight(day) {
  const R = rng(day * 31 + 7), pick = a => a[Math.floor(R() * a.length)];
  const names = ['green', 'halo', 'snow', 'smoke', 'solar', 'steel', 'storm'], look = LOOKS[names[day % names.length]];
  const phrases = [['glide', 120]];
  let last = '';
  for (let i = 0; i < 95; i++) {
    const hard = Math.min(1, i / 45), bag = ['glide', 'swell', 'swell', 'rollers', 'ice', 'ice', 'gap', 'gap', 'gap', 'powder', 'glaze', 'rest'];
    let p = pick(bag); if (p === last) p = pick(bag); last = p;
    if (p === 'gap') phrases.push([p, pick(hard < 0.2 ? ['S', 'M'] : hard < 0.55 ? ['S', 'M', 'M', 'L'] : ['M', 'L', 'L', 'XL'])]);
    else if (p === 'ice') phrases.push([p, { count: R() < hard * 0.7 ? 2 : 1 }]);
    else if (p === 'rollers') phrases.push([p, 3 + Math.floor(R() * 3)]);
    else phrases.push([p, 80 + Math.floor(R() * 60)]);
  }
  return { id: 'long-night', sight: pick(['ship', 'mast', 'camp', 'domes', 'observatory', 'lighthouse']), name: 'The long night', sub: 'A new road every day, as far as you can go', look: { storm: LOOKS.storm.storm, ...look }, seed: 1000 + day, swing: 0.54, beat: 45, grade: 0.066, soft: 8, key: day % 12, storm: { head: 150, speed: 21, gain: 0.03 }, phrases, endless: true };
}
