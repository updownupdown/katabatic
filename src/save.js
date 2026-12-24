// Progress, kept on the phone.
const KEY = 'katabatic.v2';
const fresh = () => ({ best: {}, night: { best: 0, day: 0, today: 0 }, kite: 'ember', learned: {}, moves: {}, finds: {}, laid: 6, set: { sound: true, music: true, buzz: true, help: 1, saver: false, swap: false, ghost: true, gain: 1 } });
let data = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (!d) { const o = JSON.parse(localStorage.getItem('katabatic.v1')); if (o?.set) data.set = { ...data.set, ...o.set }; } if (d) { data = { ...data, ...d, set: { ...data.set, ...d.set }, night: { ...data.night, ...d.night } };
    // The crossings grew in version 6: old times no longer compare, but everything won stays won.
    if (d.laid !== 6) { data.laid = 6; data.finds = {}; for (const b of Object.values(data.best)) b.t = 0; } } } catch { /* private window: play on without saving */ }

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
    this.put(); return { gained, faster: r.won && (!was?.t || r.t < was.t), first: !was?.t, was: was?.t || 0 };
  },
};

export const KITE_LIST = [
  { id: 'ember', name: 'Ember', text: 'Good at everything, and forgiving', need: 0 },
  { id: 'tern', name: 'Tern', text: 'Quick swings surge harder, loops come back twice as fast', need: 5 },
  { id: 'albatross', name: 'Albatross', text: 'Floats on and on without losing speed, but turns slowly', need: 11 },
  { id: 'gale', name: 'Gale', text: 'The fastest, with a loop that kicks like a rocket', need: 17 },
];
/** Everything is open while the game is being tried out. */
export const OPEN_ALL = true;
export const NIGHT_NEEDS = 4;    // crossings finished before the long night opens
