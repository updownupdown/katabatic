// Ties it together: screens, the clock, the canvas and the thumbs.
import { clamp, lerp, ease } from './util.js';
import { LEVELS, longNight } from './levels.js';
import { buildCourse } from './course.js';
import { makeSim } from './sim.js';
import { makeBot, strewLights } from './bot.js';
import { makeView } from './view.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeCoach } from './coach.js';
import { makeUI, clockText } from './ui.js';
import { save, NIGHT_NEEDS, OPEN_ALL } from './save.js';

export const VERSION = '0.4.0';
const HELP = [0, 2.2, 5], STEP = 1 / 120;
const FLOW_GOAL = 0.5;

// For checking a release: ?stats shows frame times, ?auto lets a bot ride, ?go=3 starts at a crossing.
const ask = new URLSearchParams(location.search), stats = ask.has('stats'), auto = ask.has('auto');
const times = [];
let bad = 0, cost = 0, lastError = '', pilot = null;
if (stats) for (const n of ['error', 'unhandledrejection']) addEventListener(n, e => { lastError = String(e.message || e.reason).slice(0, 90); });

const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false });
const ui = makeUI(), input = makeInput(), audio = makeAudio();
let W = 888, H = 400, css = 1, scale = 1, turned = false, inset = 0, resCap = 1.8;
let screen = 'title', from = 'title', sim, view, bot, coach, def, result = null, resume = 1, paused = false, over = 0, forgot = false, best = '';
let stale = false, last = 0, skip = false, frames = 0, seconds = 0;
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const cards = LEVELS.map(d => ({ def: d }));
const night = { def: null };
const built = new Map();             // each road is laid out once

// ---- starting a ride
function load(d, demo) {
  def = d; const s = save.d.set;
  const course = built.get(d) || strewLights(buildCourse(d)); built.set(d, course);
  sim = makeSim(course, { kite: demo ? 'ember' : save.d.kite, help: demo ? 2.2 : HELP[s.help] });
  view = makeView(sim, d.look, { kite: demo ? 'ember' : save.d.kite, saver: s.saver, quiet: demo });
  view.resize(W, H, scale); bot = demo ? makeBot(sim, { lag: 0.05, wob: 0.03, time: 0.02, miss: 0, blur: 1, flip: 1 }, 3) : null;
  coach = demo ? null : makeCoach(sim, save.d.learned, () => save.put());
  input.clear(); input.follow(() => sim.th); audio.key(d.key || 0);
}
function start(d) { pilot = null; load(d, false); result = null; paused = false; resume = 0.25; over = 0; go('ride'); }
function attract() { const open = LEVELS.filter((_, i) => isOpen(i)); load(open[Math.floor(Math.random() * open.length)], true); }
const isOpen = i => OPEN_ALL || i === 0 || !!save.d.best[LEVELS[i - 1].id]?.flags[0];
const done = () => LEVELS.filter(l => save.d.best[l.id]?.flags[0]).length;

function go(to) {
  if (to !== 'ride' && screen === 'ride') { try { document.exitFullscreen?.().catch?.(() => {}); } catch { /* not full screen */ } }
  if (to === 'crossings') refresh(); from = screen; screen = to; ui.enter(); forgot = false; swap();
}
function refresh() {
  cards.forEach((c, i) => { const b = save.d.best[c.def.id]; c.open = isOpen(i); c.flags = b?.flags || []; c.best = b?.t ? clockText(b.t) : ''; c.why = i ? `Finish ${LEVELS[i - 1].name} first` : ''; });
  const D = day(); if (!night.def || night.day !== D) { night.def = longNight(D); night.day = D; night.img = null; }
  night.open = OPEN_ALL || done() >= NIGHT_NEEDS; night.flags = []; night.why = `Finish ${NIGHT_NEEDS} crossings to open it`;
  night.best = save.d.night.best ? `${save.d.night.best} m` : '';
}
/** The first crossing not finished yet, or the last one. */
const nextUp = () => { const i = LEVELS.findIndex(l => !save.d.best[l.id]?.flags[0]); return i < 0 ? LEVELS.length - 1 : i; };

function finish() {
  const flow = sim.flowTime / sim.t, share = sim.course.lights.length ? sim.lights / sim.course.lights.length : 0, facts = [[String(Math.round(sim.top * 3.6)), 'km/h at your fastest'.slice(0, 13)], [`${Math.round(sim.longest)} m`, 'longest jump'], [String(sim.clean), 'clean landings'], [String(sim.flips), sim.flips === 1 ? 'flip' : 'flips']];
  facts[0][1] = 'top km/h';
  if (def.endless) {
    const m = Math.floor(sim.x), n = save.d.night, record = m > n.best; if (n.day !== night.day) { n.day = night.day; n.today = 0; }
    n.today = Math.max(n.today, m); n.best = Math.max(n.best, m); save.put();
    result = { title: `${m} metres`, line: record ? 'The furthest you have been.' : `Best today ${n.today} m, best ever ${n.best} m`, goals: [['Time out there', clockText(sim.t), true], ['In flow', Math.round(flow * 100) + '%', flow >= FLOW_GOAL], ['Lights gathered', String(sim.lights), sim.lights > 0]], facts };
  } else {
    const flags = [sim.won, sim.won && flow >= FLOW_GOAL, sim.won && !sim.falls && !sim.crashes], r = save.record(def.id, { won: sim.won, t: sim.t, flow, lights: share, flags }), i = LEVELS.indexOf(def);
    result = {
      title: sim.won ? 'You reached the hut' : sim.taken > 1 ? 'The storm caught you' : 'Out of rope', line: !sim.won ? `${Math.round(sim.course.len - sim.x)} m from the hut. Time in flow earns a rope back.` : r.faster && !r.first ? `${clockText(sim.t)}, your fastest yet` : clockText(sim.t),
      goals: [['Reach the hut', sim.won ? 'Yes' : 'Not yet', flags[0]], ['In flow for half the way', Math.round(flow * 100) + '%', flags[1]], ['No falls and no crashes', flags[2] ? 'Yes' : String(sim.falls + sim.crashes), flags[2]]],
      facts, next: sim.won && i < LEVELS.length - 1,
    };
  }
  go('result');
}

function act(id) {
  if (!id) return; audio.wake(); audio.tap();
  if (id === 'play') return ride(LEVELS[nextUp()]);
  if (id === 'crossings' || id === 'leave') { attract(); go('crossings'); ui.reveal(def && LEVELS.includes(def) ? nextUp() : 0, W); return; }
  if (id === 'kites' || id === 'settings') return go(id);
  if (id === 'back') { if (screen !== 'title') go('title'); return; }
  if (id === 'pause') { pause(); return; }
  if (id === 'resume') { paused = false; resume = 0.1; input.clear(); return; }
  if (id === 'restart' || id === 'again') return ride(def);
  if (id === 'next') return ride(LEVELS[LEVELS.indexOf(def) + 1]);
  if (id.startsWith('go:')) return ride([...cards, night][+id.slice(3)].def);
  if (id.startsWith('kite:')) { save.d.kite = id.slice(5); save.put(); return; }
  if (id.startsWith('set:')) {
    const s = save.d.set, k = id.slice(4);
    if (k === 'forget') { save.d.learned = {}; forgot = true; } else if (k === 'help') s.help = (s.help + 1) % 3; else if (k === 'gain') s.gain = s.gain === 1 ? 1.3 : s.gain === 1.3 ? 0.8 : 1; else s[k] = !s[k];
    save.put(); apply();
  }
}
function ride(d) { full(); start(d); }
function pause() { if (screen === 'ride' && !paused && !sim.done) { paused = true; input.clear(); ui.enter(); } }
function apply() { const s = save.d.set; audio.set(s); input.set(s); fit(); }
/** Full screen hides the browser's bars where the phone allows it. */
function full() {
  try {
    const el = document.documentElement; if (!document.fullscreenElement && matchMedia?.('(pointer: coarse)').matches) el.requestFullscreen?.({ navigationUI: 'hide' })?.then?.(() => globalThis.screen?.orientation?.lock?.('landscape')?.catch?.(() => {}))?.catch?.(() => {});
    history.pushState({ ride: 1 }, '');
  } catch { /* the game works without it */ }
}
const buzz = ms => { if (save.d.set.buzz) try { navigator.vibrate?.(ms); } catch { /* no motor */ } };
const BUZZ = { pop: 8, silk: 14, heavy: 35, loop: 22, smash: 30, crash: 65, clip: 25, tumble: 70, ledge: 40, flipped: 18, home: 40, sloppy: 25, snag: 45, fall: 60, water: 60, rope: 12, under: 10 };

// ---- each frame
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  const menu = screen !== 'ride' || paused;
  if (save.d.set.saver || menu) { skip = !skip; if (skip) return; }
  const el = clamp((now - last) / 1000, 0.001, 0.1); last = now;
  if (!menu) { frames++; seconds += el; watchSpeed(el); }
  const t0 = performance.now(); tick(el); cost = lerp(cost, performance.now() - t0, 0.05);
  if (stats) showStats();
}
function showStats() {
  const w = navigator.serviceWorker, line = `${VERSION}  ${(seconds ? frames / seconds : 0).toFixed(1)} fps  ${cost.toFixed(1)} ms work  ${cv.width}x${cv.height}  cap ${resCap}  offline copy ${w?.controller ? 'ready' : 'not yet'}  sound ${audio.state}  ${lastError}`;
  cx.fillStyle = '#000a'; cx.fillRect(0, H - 18, W, 18); cx.fillStyle = '#fff'; cx.font = '12px system-ui'; cx.textAlign = 'left'; cx.fillText(line, 34, H - 5);
}
/** If the phone can't keep up, draw fewer pixels. Judged over a second and a half at a time. */
function watchSpeed(el) {
  times.push(el); if (times.length < 90) return;
  times.sort((a, b) => a - b);
  const pace = times[27], middle = times[45], late = times.filter(q => q > pace * 1.6).length / times.length; times.length = 0;
  bad = late > 0.25 || middle > (save.d.set.saver ? 0.045 : 0.025) ? bad + 1 : 0;
  if (bad >= 2 && resCap > 1.2) { resCap = resCap > 1.6 ? 1.5 : 1.2; bad = 0; fit(); }
}

function tick(el) {
  const riding = screen === 'ride' && !paused, moving = riding || ((screen !== 'ride') && sim);
  let dt = el;
  if (riding) {
    resume = Math.min(1, resume + el * 0.9);
    if (auto) pilot ||= makeBot(sim, { lag: 0.05, wob: 0.03, time: 0.02, miss: 0, blur: 1, flip: 1 }, 3);
    const c = auto ? pilot(el) : input.read(el); coach?.update(el, c); dt = el * (coach ? coach.slow : 1) * (resume < 1 ? 0.25 + 0.75 * resume * resume : 1);
    advance(dt, sim.done ? { kite: 1.1, hold: false, lean: 0 } : c);
    if (sim.done && (over += el) > (sim.won ? 1.5 : 1)) finish();
  } else if (moving) {
    if (result && screen === 'result') advance(dt, { kite: 1.1, hold: false, lean: 0 });
    else { advance(dt, null); if (sim.done) attract(); }
  }
  if (riding) audio.ride(sim, el); else audio.idle(el);
  cx.setTransform(scale, 0, 0, scale, 0, 0); ui.begin(inset);
  if (paused && screen === 'ride') view.draw(cx, 0.00001); else view.draw(cx, dt);
  const s = { flags: save.flags(), set: save.d.set, kite: save.d.kite, version: `Katabatic ${VERSION}`, forgot, cards: [...cards, night], scale: Math.min(scale, 2), budget: 1, started: done() > 0, name: def?.name };
  if (screen === 'ride') {
    if (paused) ui.pause(cx, W, H, el, s);
    else { ui.touches(cx, input); if (!sim.done) { ui.hud(cx, W, H, sim, { show: clamp(sim.t * 0.7, 0, 1) }); if (coach) ui.coach(cx, W, H, coach, sim.t + now2(), save.d.set.swap); } }
  } else ui[screen](cx, W, H, el, screen === 'result' ? result : s);
}
let real = 0; const now2 = () => (real += 0.016);

/** Equal steps that add up to the frame, so motion is even at 60, 90 or 120 Hz. */
function advance(dt, ctl) {
  const n = Math.max(1, Math.ceil(dt / STEP - 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) {
    sim.step(h, ctl || bot(h)); if (ctl) ctl.loop = 0;
    for (const e of sim.events) { view.react(e); if (bot) continue; coach?.react(e); if (screen === 'ride') { audio.react(e); if (BUZZ[e.type] && !(e.type === 'pop' && e.v < 2)) buzz(BUZZ[e.type]); } }
    sim.events.length = 0;
  }
}

// ---- the canvas
function fit() {
  const vw = innerWidth, vh = innerHeight; turned = vh > vw;          // phone upright: turn the picture instead
  const sw = turned ? vh : vw, sh = turned ? vw : vh;
  css = sh / 400; W = sw / css; H = 400;
  const cap = save.d.set.saver ? Math.min(resCap, 1.3) : resCap, d = Math.min(devicePixelRatio || 1, cap);
  cv.style.width = sw + 'px'; cv.style.height = sh + 'px'; cv.style.transform = turned ? `translateX(${vw}px) rotate(90deg)` : 'none';
  const w = Math.round(sw * d), h = Math.round(sh * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  scale = css * d;
  try { const p = getComputedStyle(document.getElementById('safe')); inset = Math.max(parseFloat(p.paddingLeft) || 0, parseFloat(p.paddingRight) || 0, turned ? parseFloat(p.paddingTop) || 0 : 0) / css; } catch { inset = 0; }
  if (view) view.resize(W, H, scale);
}
const local = e => (turned ? [e.clientY / css, (innerWidth - e.clientX) / css] : [e.clientX / css, e.clientY / css]);

// ---- touch, mouse and keys
let moveAt = 0;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio.wake(); try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ }
  const [x, y] = local(e), hit = ui.down(x, y, e.pointerId); moveAt = e.timeStamp;
  if (screen === 'ride' && !paused && hit !== 'pause') { ui.up(e.pointerId); input.down(e.pointerId, x, y, W); }
});
cv.addEventListener('pointermove', e => { const [x, y] = local(e); if (screen === 'ride' && !paused) input.move(e.pointerId, x, y); else { ui.move(x, e.pointerId, (e.timeStamp - moveAt) / 1000); moveAt = e.timeStamp; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { input.up(e.pointerId); const id = ui.up(e.pointerId); if (n === 'pointerup') act(id); });
for (const n of ['contextmenu', 'selectstart', 'gesturestart', 'touchstart', 'touchmove']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; audio.wake();
  if (k === 'Escape') { if (screen === 'ride') paused ? act('resume') : pause(); else act('back'); return; }
  if (k === 'Enter') { act(screen === 'title' ? 'play' : screen === 'ride' && paused ? 'resume' : screen === 'result' ? (result.next ? 'next' : 'again') : ''); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'a', 'd', 's'].includes(k)) { e.preventDefault(); input.key(k, true); }
});
addEventListener('keyup', e => input.key(e.key.length === 1 ? e.key.toLowerCase() : e.key, false));
addEventListener('resize', fit);
addEventListener('popstate', () => { if (screen === 'ride' && !paused) pause(); else if (screen !== 'title') go('title'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.sleep(); } else { last = performance.now(); audio.wake(); } });

fit(); audio.set(save.d.set); input.set(save.d.set); refresh(); attract();
(document.fonts?.load ? Promise.all(['400 16px Archivo', '600 16px Archivo', '700 16px Archivo'].map(f => document.fonts.load(f))) : Promise.resolve()).catch(() => {}).then(() => { document.body.classList.add('ready'); last = performance.now(); if (ask.has('go')) start(LEVELS[clamp(+ask.get('go') || 1, 1, LEVELS.length) - 1]); requestAnimationFrame(frame); });

// ---- offline copy, and picking up new versions

const swap = () => { if (stale && screen !== 'ride' && screen !== 'result') location.reload(); };
if (navigator.serviceWorker && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  // A new version has taken over: load it now, or once this ride is finished.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { stale = true; swap(); } });
}

// For the test tools only.
globalThis.__kata = { get s() { return { screen, sim, view, W, H, scale, hits: ui.hits, paused, coach, fps: seconds ? frames / seconds : 0, resCap, result, input }; }, save };
