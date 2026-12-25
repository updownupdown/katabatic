// What each place looks like: its light, its weather and the land behind it.
//
// Eight crossings, eight kinds of light. Only two of them belong to the northern
// lights; the others are dawn over the sea, a moonlit night, plain bright day,
// sunset, snowfall, and a storm. `land` lists the far country from back to front
// for scenery.js, and `mark` is the colour that always reads against the sky.
const NONE = { base: 0, full: 0, colours: [] };

export const LOOKS = {
  /** Sunrise over an open sea, with flat-topped icebergs on the horizon. */
  dawn: {
    sky: ['#2a3a6e', '#6a6aa6', '#d98f9e', '#ffba8c', '#ffe3b0'], stars: 0.12, sun: { x: 0.7, y: 0.632, r: 210, colour: '#fff0c4', strength: 1, disc: 21, discColour: '#fffbea' },
    clouds: { kind: 'bands', n: 9, y: [0.2, 0.52], colour: '#ffd9bd', under: '#ff9f8a', a: 0.55 }, sea: { y: 0.652, top: '#ffcf9f', bottom: '#74669a', glint: '#fff6dc' },
    land: [{ kind: 'bergs', par: 0.7, base: 263, amp: 24, n: 6, col: '#c894a8', lit: '#ffe0c4', mist: '#ffcfa8' }, { kind: 'bergs', par: 1.7, base: 283, amp: 46, n: 4, col: '#8d7aa8', lit: '#ffd3b8', mist: '#d79ba4' }],
    ridges: ['#c894a8', '#8d7aa8', '#6a6398'], snow: ['#fff6ec', '#f0c9bd', '#b99fbd', '#8079aa', '#4d5488'], ink: '#1e2146', pit: ['#6a5f94', '#262a56', '#a58fb4'], ice: ['#5f9fc6', '#bdeef6'], fog: '#ffd9c0', streak: '#fff6e4', mark: '#fffaf0', light: '#fff3c4',
    bloom: { x: 0.7, y: 0.63, r: 330, colour: '#ffe6a8' }, aurora: NONE, weather: { streaks: 0.5 },
  },
  /** Blue night: one enormous moon, soft old hills, and now and then a shooting star. */
  moon: { scarf: 'gold', rim: '#7f98d8',
    sky: ['#070d2a', '#14235a', '#33508f', '#7d93bf'], stars: 1, moon: { x: 0.63, y: 0.52, r: 78, colour: '#fff2dc' }, meteors: 0.3,
    land: [{ kind: 'domes', par: 0.8, base: 292, amp: 54, n: 6, col: '#3f5a9c', lit: '#8ea9dc', mist: '#7d93bf' }, { kind: 'domes', par: 2, base: 320, amp: 50, n: 7, col: '#2a4080', lit: '#6283c4', mist: '#3f5a9c' }],
    ridges: ['#3f5a9c', '#2a4080', '#1e3068'], snow: ['#eef3ff', '#a3b5e4', '#6379bb', '#3c5196', '#22336b'], ink: '#080f2c', pit: ['#1f2f6a', '#040818', '#4d64a8'], ice: ['#4aa8d8', '#b8f4ff'], fog: '#c9d2ee', streak: '#eaf0ff', mark: '#eaf3ff', light: '#fff0c8',
    bloom: { x: 0.63, y: 0.52, r: 260, colour: '#dfe8ff' }, aurora: NONE, weather: { streaks: 0.3, motes: 1 },
  },
  /** Northern lights over a black fjord. */
  green: { scarf: 'gold', rim: '#4f9a92', meteors: 0.08,
    sky: ['#020a0d', '#06191f', '#0e3338', '#1c5652'], stars: 1.1, seed: 0,
    land: [{ kind: 'fjord', par: 0.8, base: 286, amp: 96, n: 5, col: '#0f3438', lit: '#2f6f6c', mist: '#1f5a58' }, { kind: 'fjord', par: 1.9, base: 316, amp: 78, n: 6, col: '#08242a', lit: '#1d4f50', mist: '#0f3a3e' }],
    ridges: ['#174a49', '#0f3438', '#08242a'], snow: ['#dcf6ec', '#62aaa2', '#2f7476', '#17505a', '#0b333c'], pit: ['#0d3a3d', '#010707', '#2a6d6f'], ice: ['#3d8f96', '#8ff0f4'], fog: '#9cc9c0', mark: '#eafff4', light: '#d6ffe4',
    aurora: { base: 0.4, full: 1.05, fringe: '#ffc6e6', colours: [['#d4ffd8', '#3fdc98', '#a04fae'], ['#c4ffe4', '#30c0a4', '#6a58d0'], ['#ffd2ea', '#c060c0', '#4a4fd8']] }, weather: { streaks: 0.5 },
  },
  /** Bright, cold, windy day among sharp peaks, with snow smoking off the summits. */
  day: { scarf: 'gold',
    sky: ['#0f4fae', '#2f82d6', '#7fc1f0', '#d2ecfa'], stars: 0, sun: { x: 0.24, y: 0.17, r: 150, colour: '#ffffff', strength: 0.75, disc: 15, discColour: '#ffffff' },
    clouds: { kind: 'lens', n: 5, y: [0.16, 0.42], colour: '#ffffff', under: '#b9dcf2', a: 0.85 },
    land: [{ kind: 'peaks', par: 0.7, base: 300, amp: 134, n: 7, col: '#6f9fd2', lit: '#eef8ff', mist: '#b9def4', plume: '#ffffff' }, { kind: 'peaks', par: 1.8, base: 326, amp: 92, n: 8, col: '#3f74b4', lit: '#dceefb', mist: '#86b8e0' }],
    ridges: ['#8fbce4', '#5a90c8', '#3f74b4'], snow: ['#ffffff', '#cfe6f7', '#94c0e6', '#5b92cc', '#2f66a6'], ink: '#0c2146', pit: ['#2c62a4', '#0a2450', '#6fa4d8'], ice: ['#0f8fbe', '#7fe4f6'], fog: '#ffffff', streak: '#ffffff', mark: '#0c2146', light: '#ffc23d', lightCore: '#fff6d8',
    bloom: { x: 0.24, y: 0.17, r: 300, colour: '#ffffff' }, aurora: NONE, weather: { streaks: 1.6, drift: 1.3 },
  },
  /** Sunset over broken ice, the sea smoking in the cold. */
  dusk: { rim: '#c06a72', meteors: 0.06,
    sky: ['#25123f', '#6b2560', '#cf4358', '#ff8646', '#ffcf78'], stars: 0.18, sun: { x: 0.56, y: 0.6, r: 230, colour: '#ffdf8c', strength: 0.9, disc: 46, discColour: '#fff0b8', cut: true },
    clouds: { kind: 'bands', n: 12, y: [0.1, 0.5], colour: '#ff9a62', under: '#8a2f62', a: 0.7 }, sea: { y: 0.662, top: '#ff9d58', bottom: '#4a1f50', glint: '#ffe6a0' },
    land: [{ kind: 'bergs', par: 0.8, base: 266, amp: 15, n: 9, col: '#7a2f5a', lit: '#ffb070', mist: '#ff9a58', low: true }, { kind: 'bergs', par: 2, base: 290, amp: 30, n: 6, col: '#4f2150', lit: '#e8745a', mist: '#8a3058' }],
    ridges: ['#7a2f5a', '#4f2150', '#38173f'], snow: ['#ffe8d6', '#e79d8c', '#a65c7c', '#66386c', '#371f50'], ink: '#1a0a26', pit: ['#6a2f62', '#1a0a26', '#c0605e'], ice: ['#7a86c8', '#d6e4ff'], fog: '#ffc6a0', streak: '#fff0d8', mark: '#fff6e0', light: '#fff0b0',
    bloom: { x: 0.56, y: 0.6, r: 340, colour: '#ffb85c' }, aurora: NONE, weather: { streaks: 0.4, fog: 0.8 },
  },
  /** Quiet snowfall over a spruce forest, no shadows, almost no colour. */
  snow: {
    sky: ['#93a4b8', '#b2bfcd', '#d3dae0', '#efe9df'], stars: 0, sun: { x: 0.66, y: 0.4, r: 170, colour: '#fff6e2', strength: 0.55, disc: 0 }, clouds: { kind: 'veil', n: 10, y: [0.02, 0.5], colour: '#ffffff', under: '#a3b2c4', a: 0.35 },
    land: [{ kind: 'forest', par: 0.9, base: 268, amp: 44, n: 96, col: '#a4b4c4', lit: '#dfe6ec', mist: '#cdd6de' }, { kind: 'forest', par: 1.9, base: 292, amp: 70, n: 62, col: '#6f869a', lit: '#cfdae4', mist: '#a4b4c4' }, { kind: 'forest', par: 3.6, base: 326, amp: 104, n: 30, col: '#40586c', lit: '#c2d0dc', mist: '#6f869a' }],
    ridges: ['#a4b4c4', '#6f869a', '#40586c'], snow: ['#ffffff', '#e4ebf1', '#bccad8', '#8da2b6', '#5b7389'], ink: '#1c2b3a', pit: ['#5b7389', '#18283a', '#9db2c4'], ice: ['#4a90a8', '#b4eaf2'], fog: '#ffffff', streak: '#ffffff', mark: '#1c2b3a', light: '#ff9d3c', lightCore: '#fff2d6', hud: '#1c2b3a',
    bloom: { x: 0.66, y: 0.4, r: 320, colour: '#ffe2a6' }, aurora: NONE, weather: { streaks: 0.2, snow: 1, fog: 0.3 },
  },
  /** A storm over an icefall, with one yellow slot of light left under the cloud. */
  storm: {
    sky: ['#1e252d', '#3c4549', '#77766a', '#c9ac70', '#f0d694'], stars: 0, clouds: { kind: 'slabs', n: 12, y: [0, 0.4], colour: '#59615f', under: '#20272d', a: 0.8 },
    land: [{ kind: 'seracs', par: 0.9, base: 294, amp: 92, n: 26, col: '#6c7470', lit: '#d3c496', mist: '#a89f7c' }, { kind: 'seracs', par: 2.1, base: 324, amp: 92, n: 20, col: '#586361', lit: '#9b967d', mist: '#7c8278' }],
    ridges: ['#6c7470', '#3d494d', '#2a353a'], snow: ['#f6f0de', '#bdbba8', '#838c8a', '#535f63', '#2f3b41'], ink: '#0e1418', pit: ['#3a464b', '#0a0f13', '#7d857f'], ice: ['#4d9aa6', '#b4f0f0'], fog: '#d8d0b4', storm: ['#4a5558', '#7e8783', '#bcbfb2'], streak: '#fff7e0', mark: '#fff4d2', light: '#ffe08a',
    bloom: { x: 0.7, y: 0.6, r: 300, colour: '#ffd98a' }, aurora: NONE, weather: { streaks: 1.5, snow: 0.6, drift: 0.8 },
  },
  /** The whole sky alight, red and violet, over a volcano. */
  solar: { rim: '#a05a80', vein: '#ff7a3c',
    sky: ['#05020c', '#170822', '#3a1436', '#7a2f48'], stars: 1.1, seed: 31,
    land: [{ kind: 'volcano', par: 0.6, base: 296, amp: 150, n: 1, col: '#34142f', lit: '#8a3a4c', mist: '#6a2a42', glow: '#ff7a3c' }, { kind: 'peaks', par: 1.8, base: 326, amp: 66, n: 9, col: '#1f0c24', lit: '#5a2640', mist: '#34142f', hi: 0.06 }],
    ridges: ['#4b2049', '#34163b', '#1f0c24'], snow: ['#ffe4e6', '#c4849c', '#824a7c', '#4b2a5c', '#28143c'], ink: '#0a0310', pit: ['#34163f', '#060109', '#7a4478'], ice: ['#8a70c8', '#dcd0ff'], fog: '#e0b0c8', streak: '#ffe0dc', mark: '#fff0ea', light: '#ffd9c8',
    aurora: { base: 0.5, full: 1.12, height: 1.25, fringe: '#ffd0f0', colours: [['#ffd8c4', '#f0483c', '#a82470'], ['#d8ffd0', '#44d08c', '#c03a5a'], ['#ffc8e4', '#d83a98', '#5a3ae0'], ['#ffe4c0', '#ec7a48', '#b02a7a']] }, weather: { streaks: 0.5, motes: 0.4 },
  },
};

for (const k in LOOKS) LOOKS[k].name = k;
