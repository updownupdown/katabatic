// The music of each place: a few chords, a pace, a voice, and a short tune that only comes out when you are riding well.
//
// chords: steps from the key note, low to high. scale: the notes the tune may use. voice: what plucks it.
// drum: 0 none, 1 a soft pulse, 2 a real beat. air: how much echo. open: how bright the pad gets.
const LYDIAN = [0, 2, 4, 6, 7, 9, 11], MAJOR = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], MINOR = [0, 2, 3, 5, 7, 8, 10], PENTA = [0, 2, 4, 7, 9];
export const TUNES = {
  dawn: { bpm: 74, chords: [[0, 7, 16, 23], [2, 9, 14, 18], [-5, 7, 14, 19], [0, 7, 14, 16]], scale: LYDIAN, voice: 'glass', wave: 'triangle', drum: 0, air: 0.5, open: 1, arp: [0, 2, 1, 3, 2, 3, 1, 2], tune: [4, -1, 5, 4, 2, -1, -1, 1, 2, -1, 4, -1, 0, -1, -1, -1] },
  moon: { bpm: 60, chords: [[0, 7, 14, 19], [-4, 8, 12, 19], [-7, 5, 12, 21], [-2, 5, 14, 17]], scale: DORIAN, voice: 'bowl', wave: 'sine', drum: 0, air: 0.8, open: 0.55, arp: [0, -1, 2, -1, 3, -1, 1, -1], tune: [4, -1, -1, -1, 6, -1, 5, -1, 4, -1, -1, 2, 3, -1, -1, -1] },
  green: { bpm: 72, chords: [[0, 7, 15, 22], [-4, 8, 12, 15], [3, 10, 15, 19], [-2, 5, 14, 17]], scale: MINOR, voice: 'choir', wave: 'sawtooth', drum: 1, air: 0.6, open: 0.8, arp: [0, 2, 1, 3, 2, 1, 3, 2], tune: [2, -1, 3, 4, -1, -1, 6, -1, 5, -1, 4, -1, 2, -1, -1, -1] },
  day: { bpm: 100, chords: [[0, 7, 12, 16], [-3, 9, 12, 16], [5, 9, 12, 17], [-5, 7, 11, 14]], scale: PENTA, voice: 'wood', wave: 'triangle', drum: 2, air: 0.2, open: 1.1, arp: [0, 2, 3, 1, 2, 3, 0, 3], tune: [2, 3, -1, 4, 3, -1, 2, -1, 1, 2, -1, 3, 0, -1, -1, 1] },
  dusk: { bpm: 84, chords: [[0, 7, 16, 23], [5, 12, 16, 21], [2, 9, 17, 24], [-5, 5, 14, 23]], scale: MAJOR, voice: 'reed', wave: 'sawtooth', drum: 1, air: 0.4, open: 0.7, arp: [0, 1, 2, 3, 2, 1, 2, 1], tune: [4, -1, 6, -1, 5, 4, -1, 2, -1, 3, 4, -1, 1, -1, -1, -1] },
  snow: { bpm: 64, chords: [[0, 7, 16, 19], [-3, 7, 12, 16], [5, 12, 16, 21], [-5, 7, 14, 17]], scale: MAJOR, voice: 'felt', wave: 'sine', drum: 0, air: 0.35, open: 0.5, arp: [0, 1, 2, -1, 3, -1, 2, 1], tune: [4, -1, 2, -1, 3, 4, 7, -1, 6, -1, 4, -1, 2, -1, -1, -1] },
  storm: { bpm: 96, chords: [[0, 7, 12, 15], [0, 8, 12, 15], [-2, 5, 10, 14], [-4, 3, 8, 15]], scale: MINOR, voice: 'string', wave: 'sawtooth', drum: 2, air: 0.25, open: 0.75, arp: [0, 0, 2, 0, 3, 0, 2, 1], tune: [0, -1, 2, 3, 4, -1, 3, -1, 2, -1, 1, 2, 0, -1, -1, -1] },
  solar: { bpm: 90, chords: [[0, 7, 14, 21], [3, 10, 14, 22], [-4, 8, 15, 19], [-2, 5, 12, 17]], scale: DORIAN, voice: 'choir', wave: 'sawtooth', drum: 2, air: 0.55, open: 1.2, arp: [0, 2, 3, 2, 1, 3, 2, 3], tune: [4, -1, 4, 5, 6, -1, 7, -1, 8, -1, 6, 5, 4, -1, 2, -1] },
};
/** partials: [times the note, how loud, how long] ; a soft or a quick start ; a little wobble for reeds and voices. */
export const VOICES = {
  glass: { parts: [[1, 1, 1.5], [3.01, 0.22, 0.4], [5.4, 0.07, 0.15]], start: 0.006 }, bowl: { parts: [[1, 1, 3.2], [2.76, 0.3, 1.8], [5.1, 0.1, 0.7]], start: 0.03 }, wood: { parts: [[1, 1, 0.42], [3.95, 0.35, 0.09]], start: 0.003 }, felt: { parts: [[1, 1, 1.1], [2, 0.25, 0.5], [3, 0.08, 0.2]], start: 0.008 },
  choir: { parts: [[1, 0.8, 1.5], [2, 0.3, 1.1], [3, 0.14, 0.7]], start: 0.09, wobble: 5 }, reed: { parts: [[1, 0.7, 0.9], [2, 0.36, 0.7], [3, 0.2, 0.5]], start: 0.05, wobble: 6 }, string: { parts: [[1, 0.8, 0.5], [2, 0.4, 0.3], [3, 0.28, 0.2], [4, 0.16, 0.12]], start: 0.01 },
};
