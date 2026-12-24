// Progress, kept on the phone.
const KEY = 'katabatic.v1';
const fresh = () => ({ best: {}, night: { best: 0, day: 0, today: 0 }, kite: 'ember', learned: {}, set: { sound: true, music: true, buzz: true, help: 1, saver: false, swap: false, gain: 1 } });
let data = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { data = { ...data, ...d, set: { ...data.set, ...d.set }, night: { ...data.night, ...d.night } }; } } catch { /* private window: play on without saving */ }

export const save = {
  get d() { return data; },
  put() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* same */ } },
  reset() { const set = data.set; data = fresh(); data.set = set; this.put(); },
  flags() { return Object.values(data.best).reduce((n, b) => n + b.flags.filter(Boolean).length, 0); },
  /** Record a finished run. Flags once won stay won. */
  record(id, r) {
    const was = data.best[id], flags = r.flags.map((f, i) => f || !!was?.flags[i]);
    const gained = flags.filter((f, i) => f && !was?.flags[i]).length;
    data.best[id] = { t: r.won ? Math.min(r.t, was?.t || 1e9) : was?.t || 0, flow: Math.max(r.flow, was?.flow || 0), lights: Math.max(r.lights, was?.lights || 0), flags };
    this.put(); return { gained, faster: r.won && (!was?.t || r.t < was.t), first: !was };
  },
};

export const KITE_LIST = [
  { id: 'ember', name: 'Ember', text: 'Steady at everything', need: 0 },
  { id: 'tern', name: 'Tern', text: 'Quick to turn, easy to hold in the wind', need: 5 },
  { id: 'albatross', name: 'Albatross', text: 'Slow to turn, floats for a long time', need: 11 },
  { id: 'gale', name: 'Gale', text: 'Pulls hardest, wants a careful hand', need: 17 },
];
export const NIGHT_NEEDS = 4;    // crossings finished before the long night opens
