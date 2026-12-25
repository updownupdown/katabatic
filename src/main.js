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
import { makeBackdrop } from './backdrop.js';
import { MOVES, snowFor, showMove, makePractice } from './moves.js';
import { makeRecorder, keepGhost, loadGhost } from './ghost.js';
import { save, NIGHT_NEEDS, OPEN_ALL } from './save.js';

export const VERSION = '0.22.0';
const HELP = [0, 2.2, 5], STEP = 1 / 120;
const FLOW_GOAL = 0.5;
const FRESH = ['moves', 'ride', 'result'];   // screens whose landscape isn't the menu's

// For checking a release: ?stats shows frame times, ?auto lets a bot ride, ?go=3 starts at a crossing, ?page=moves opens a page.
const ask = new URLSearchParams(location.search), stats = ask.has('stats'), auto = ask.has('auto');
const times = [];
let bad = 0, cost = 0, lastError = '', pilot = null;
if (stats) for (const n of ['error', 'unhandledrejection']) addEventListener(n, e => { lastError = String(e.message || e.reason).slice(0, 90); });

// Three sheets, one on another: the slow landscape behind the menus, the ride, and the words of the menus.
const stage = document.getElementById('stage'), cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false }), mv = document.getElementById('menu'), mx = mv.getContext('2d'), back = makeBackdrop(document.getElementById('back'));
const FLAT = ['title', 'crossings', 'kites', 'finds', 'settings'], place = LEVELS[Math.floor(Math.random() * LEVELS.length)].look;   // pages with no ride in them, and the country behind them this time
const ui = makeUI(), input = makeInput(), audio = makeAudio();
let dirty = true, still = true, since = 0, paints = 0;   // the menu needs drawing; the scene behind a pause needs drawing once; seconds on this page
let W = 888, H = 400, css = 1, scale = 1, sharp = 2, turned = false, inset = 0, resCap = 1.8;
let screen = 'title', from = 'title', sim, view, bot, coach, def, result = null, resume = 1, paused = false, over = 0, forgot = false, best = '';
let taped = null, trace = [], marks = [], hush = 0, from0 = 0, rival = null, split = null, quarter = 1, wait = 0;   // the ride so far: for the ghost, and for the line on the result
let move = 0, held = null, kept = null;          // the guide's page, and the paused ride it was opened from
let dim = 0;                        // a short blink of dark when one landscape gives way to another
let stale = false, last = 0, touched = 0, frames = 0, seconds = 0;
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const cards = LEVELS.map(d => ({ def: d }));
const night = { def: null };
const built = new Map();             // each road is laid out once

// ---- starting a ride
function load(d, demo, start = 0) {
  def = d; const s = save.d.set;
  const course = d.practice ? snowFor(MOVES.find(m => m.id === d.practice), true) : built.get(d) || strewLights(buildCourse(d)); if (!d.practice) built.set(d, course);
  sim = makeSim(course, { from: start, ropes: d.practice ? 99 : 3, kite: demo ? 'ember' : save.d.kite, help: demo ? 2.2 : HELP[s.help] });
  const race = demo || start || d.practice || d.endless || !s.ghost ? null : loadGhost(d.id);
  view = makeView(sim, d.look, { kite: demo ? 'ember' : save.d.kite, saver: s.saver, quiet: demo, found: d.id ? save.d.finds[d.id] : null, ghost: race, cue: clamp(1.15 - (save.d.lean || 0) / 45, 0, 1) });
  view.resize(W, H, scale); bot = demo ? makeBot(sim, { lag: 0.05, wob: 0.03, time: 0.02, miss: 0, blur: 1, flip: 1 }, 3) : null;
  coach = demo ? null : d.practice ? makePractice(MOVES.find(m => m.id === d.practice), sim, () => { save.d.moves[d.practice] = 1; save.put(); audio.react({ type: 'full' }); }) : makeCoach(sim, save.d.learned, () => save.put());
  if (!demo) { from0 = start; rival = race; split = null; quarter = 1; taped = d.id && !start && !d.practice && !d.endless ? makeRecorder() : null; trace = []; marks = []; hush = 0; }
  input.clear(); input.follow(() => sim.th); audio.key(d.key || 0, d.look.name);
}
function start(d, x = 0) { pilot = null; if (!d.practice) kept = null; load(d, false, x); result = null; paused = false; wait = 0; resume = 0.25; over = 0; go('ride'); awake(true); }
/** The guide: the chosen move, ridden again and again. */
function show(i, cut) {
  move = i; const m = MOVES[i], course = snowFor(m), list = ui.guideW(W), free = W - list - inset; sim = makeSim(course, { ropes: 99, flow: 0.45 }); bot = showMove(m, sim); coach = null;
  const o = { at: (list + inset + free * (free > 440 ? 0.2 : 0.34)) / W, wide: Math.max(96, 74 * W / free), level: free > 440 ? 0.42 : 0.33 };
  if (cut && view.guide === course.def.look) view.recast(sim, o); else { view = makeView(sim, course.def.look, { ...o, kite: 'ember', saver: save.d.set.saver }); view.guide = course.def.look; view.resize(W, H, scale); }
}
function openMoves(i = move) { if (screen === 'ride' && paused && !def.practice) held = { def, sim, view, coach, over, taped, trace, marks, from0, rival, quarter }; go('moves'); show(i, !!view?.guide); ui.showRow(i, H); }
function closeMoves() { if (held) { ({ def, sim, view, coach, over, taped, trace, marks, from0, rival, quarter } = held); held = null; bot = null; view.resize(W, H, scale); input.follow(() => sim.th); audio.key(def.key || 0, def.look.name); screen = 'ride'; paused = true; sheets(); } else if (kept) { const k = kept; load(k.def, true, k.result.shelter); result = k.result; go('result'); } else go('title'); }
const isOpen = i => OPEN_ALL || i === 0 || !!save.d.best[LEVELS[i - 1].id]?.flags[0];
const done = () => LEVELS.filter(l => save.d.best[l.id]?.flags[0]).length;

function go(to) {
  if (to !== 'ride') awake(false); if (!['moves', 'ride'].includes(to)) kept = null;
  if (to === 'crossings') refresh(); if (screen !== to && (FRESH.includes(screen) || FRESH.includes(to)) && !(screen === 'ride' && to === 'result')) dim = 1; from = screen; screen = to; touched = performance.now(); forgot = false; sheets(); swap();
}
/** Put up the sheets this screen needs, and take away the rest. */
function sheets() {
  const flat = FLAT.includes(screen); if (flat) back.resize(place, W, H, scale, css); back.show(flat); back.run(flat && !save.d.set.saver);
  cv.style.visibility = flat ? 'hidden' : 'visible'; mv.style.visibility = screen === 'ride' && !paused ? 'hidden' : 'visible'; mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, mv.width, mv.height); mv.style.opacity = screen === 'result' ? 0 : 1;   // nothing of the last page may show through before the new one is drawn
  dirty = still = true; since = 0; ui.enter();
}
function refresh() {
  cards.forEach((c, i) => { const b = save.d.best[c.def.id]; c.open = isOpen(i); c.flags = b?.flags || []; c.finds = save.d.finds[c.def.id] || []; c.best = b?.t ? clockText(b.t) : ''; c.why = i ? `Finish ${LEVELS[i - 1].name} first` : ''; });
  const D = day(); if (!night.def || night.day !== D) { night.def = longNight(D); night.day = D; night.img = null; }
  night.open = OPEN_ALL || done() >= NIGHT_NEEDS; night.flags = []; night.why = `Finish ${NIGHT_NEEDS} crossings to open it`;
  night.best = save.d.night.best ? `${save.d.night.best} m` : '';
}
/** The first crossing not finished yet, or the last one. */
const nextUp = () => { const i = LEVELS.findIndex(l => !save.d.best[l.id]?.flags[0]); return i < 0 ? LEVELS.length - 1 : i; };

const found = id => (save.d.finds[id] || []).filter(Boolean).length;
function finish() {
  if (def.practice) return openMoves();
  const flow = sim.flowTime / sim.t, share = sim.course.lights.length ? sim.lights / sim.course.lights.length : 0, facts = [['speed', String(Math.round(sim.top * 3.6)), 'top km/h'], ['arc', `${Math.round(sim.longest)} m`, 'longest jump'], ['streak', String(sim.best), 'best streak'], def.endless ? ['flip', String(sim.flips), sim.flips === 1 ? 'flip' : 'flips'] : ['finds', `${found(def.id)}/3`, 'finds']];
  if (def.endless) {
    const m = Math.floor(sim.x), n = save.d.night, record = m > n.best; if (n.day !== night.day) { n.day = night.day; n.today = 0; }
    n.today = Math.max(n.today, m); n.best = Math.max(n.best, m); save.put();
    result = { title: `${m} metres`, line: record ? 'The furthest you have been.' : `Best today ${n.today} m, best ever ${n.best} m`, goals: [['clock', clockText(sim.t), true], ['flow', Math.round(flow * 100) + '% in flow', flow >= FLOW_GOAL], ['finds', `${sim.lights} lights`, sim.lights > 0]], facts };
  } else {
    const flags = [sim.won, sim.won && flow >= FLOW_GOAL, sim.won && !sim.falls && !sim.crashes], r = from0 ? {} : save.record(def.id, { won: sim.won, t: sim.t, flow, lights: share, flags }), i = LEVELS.indexOf(def); if (r.faster && taped && !pilot) keepGhost(def.id, taped.pack());
    if (from0) flags.forEach((_, j) => { flags[j] = !!save.d.best[def.id]?.flags[j]; });
    // How near you came to a find you still lack: a reason to go again.
    const own = save.d.finds[def.id] || [], passed = sim.course.relics.map((q, j) => [q, j]).filter(([q, j]) => !own[j] && !q.got && q.near < 1600 && q.x < sim.x);
    for (const [q] of passed) marks.push([2, q.x]); const near = Math.min(...passed.map(([q]) => Math.sqrt(q.near) - 3.5)); if (near < 26) facts[3][2] = `missed by ${Math.max(1, Math.round(near))} m`;
    const shelter = sim.won ? 0 : shelterAt(sim.x);
    result = {
      shelter, title: sim.won ? 'You reached the hut' : sim.taken > 1 ? 'The storm caught you' : 'Out of hearts', line: !sim.won ? `${Math.round(sim.course.len - sim.x)} m short. Riding in flow wins hearts back.` : from0 ? 'From a shelter. Ride the whole way for medals.' : r.first ? clockText(sim.t) : r.faster ? `${clockText(sim.t)}, your fastest by ${gap(r.was - sim.t)}` : `${clockText(sim.t)}, ${gap(sim.t - r.was)} behind your best`,
      goals: [['hut', sim.won ? 'At the hut' : 'Not there yet', flags[0]], ['flow', sim.won && flow < FLOW_GOAL ? `${Math.min(49, Math.round(flow * 100))}% flow, needs 50` : Math.round(flow * 100) + '% in flow', flags[1]], ['whole', sim.falls + sim.crashes ? `${sim.falls + sim.crashes} ${sim.falls + sim.crashes === 1 ? 'fall' : 'falls'}` : 'No falls', flags[2]]],
      facts, whole: !!from0 && sim.won, next: sim.won && !from0 && i < LEVELS.length - 1, tip: sim.won ? null : advice(),
    };
  }
  result.from = Math.floor(from0 / sim.course.len * 100); result.trace = trace; result.marks = marks; result.land = STRIP; for (let i = 0; i <= 100; i++) STRIP[i] = sim.course.even(sim.course.len * i / 100) + sim.course.def.fall * sim.course.len * i / 100; result.len = sim.course.len;
  go('result');
}
const STRIP = [], gap = s => (s < 9.95 ? `${s.toFixed(1)} s` : clockText(s));

/** The last shelter you passed, to ride on from. None at the very start, or just before the hut. */
const shelterAt = x => { let at = 0; for (const [a] of sim.course.rests) if (a > 150 && a < x - 24 && a < sim.course.len - 220) at = a + 2; return at; };

/** After a run that ended early: the one move that would have helped most. */
function advice() {
  const n = sim.woes, worst = Object.keys(n).sort((a, b) => n[b] - n[a])[0], say = { fall: ['big', 'For a wide chasm, come in low and fast, then swing the kite right up as you let go.'], hard: ['soft', 'Swing the kite up just before you touch down. It takes the weight out of the landing.'], tumble: ['slope', 'Hold your left thumb and slide it in the air, until the mark on the snow lights up.'], ice: ['jump', 'Hold your left thumb early, and let go at the arrow sign before the ice.'], water: ['light', 'Cross thin ice fast, or raise the kite so your skis barely touch.'], swept: ['fast', 'With something coming down behind you, keep the kite low and jump only when you must.'], tips: ['tuck', 'Slide your thumb back to the middle before deep snow. A tuck catches your tips there.'], snag: ['under', 'Bring the kite right down well before low ice.'] }[worst];
  return say ? { move: MOVES.findIndex(m => m.id === say[0]), text: say[1] } : null;
}

const QUIET = ['crossings', 'moves', 'kites', 'finds', 'settings', 'back'];   // going from page to page makes no sound
function act(id) {
  if (!id) return; audio.wake(); dirty = true; if (!QUIET.includes(id)) audio.tap();
  if (id === 'play') return ride(LEVELS[nextUp()]);
  if (id === 'moves') return openMoves(); if (id === 'learn') { kept = { def, result }; return openMoves(kept.result.tip.move); }
  if (id.startsWith('move:')) { const i = +id.slice(5); if (i !== move) { show(i); ui.showRow(i, H); } return; }
  if (id === 'try') return ride({ ...snowFor(MOVES[move], true).def, practice: MOVES[move].id });
  if (id === 'leave' && def?.practice) { paused = false; return openMoves(); }
  if (id === 'crossings' || id === 'leave') { go('crossings'); ui.reveal(def && LEVELS.includes(def) ? nextUp() : 0, W); return; }
  if (id === 'kites' || id === 'settings' || id === 'finds') return go(id);
  if (id === 'back' && screen === 'moves') return closeMoves();
  if (id === 'back') return home();
  if (id === 'pause') { pause(); return; }
  if (id === 'resume') { paused = false; wait = 8; input.clear(); awake(true); sheets(); return; }
  if (id === 'restart') return start(def, from0); if (id === 'again') return ride(def); if (id === 'shelter') return start(def, result.shelter);
  if (id === 'next') return ride(LEVELS[LEVELS.indexOf(def) + 1]);
  if (id.startsWith('go:')) return ride([...cards, night][+id.slice(3)].def);
  if (id.startsWith('kite:')) { save.d.kite = id.slice(5); save.put(); return; }
  if (id.startsWith('set:')) {
    const s = save.d.set, k = id.slice(4);
    if (k === 'forget') { save.d.learned = {}; forgot = true; } else if (k === 'help') s.help = (s.help + 1) % 3; else if (k === 'gain') s.gain = s.gain === 1 ? 1.3 : s.gain === 1.3 ? 0.8 : 1; else s[k] = !s[k];
    save.put(); apply();
  }
}
function ride(d) { start(d); }
/** To the front page. A ride or its result leaves its own snow behind. */
function home() { if (screen !== 'title') go('title'); }
function pause() { if (auto && stats) return; if (screen === 'ride' && !paused && !sim.done) { paused = true; awake(false); touched = performance.now(); input.clear(); sheets(); } }
function apply() { const s = save.d.set; audio.set(s); input.set(s); fit(); back.run(FLAT.includes(screen) && !s.saver); }
/** Full screen, wherever you are in the game: asked for on any tap that finds the phone's own bars back, and never given up by the game. */
let backAt = -1e9, shownAt = -1e9, was = false;
function cover() {
  try {
    const el = document.documentElement; if (!document.fullscreenElement && matchMedia('(pointer: coarse)').matches) el.requestFullscreen?.({ navigationUI: 'hide' })?.then?.(() => globalThis.screen?.orientation?.lock?.('landscape')?.catch?.(() => {}))?.catch?.(() => {});
    guard();
  } catch { /* the game works without it */ }
}
/** One step of history away from the front page, so the phone's back gesture has something to take back. */
function guard() { if (screen !== 'title' && !history.state?.kata) history.pushState({ kata: 1 }, ''); }
/** The phone's back gesture: pause a ride, close a page. In full screen the phone only leaves full screen, so that counts too. */
function goBack() {
  const now = performance.now(); if (now - backAt < 500) return; backAt = now; touched = now;
  if (screen === 'ride') pause(); else if (screen === 'moves') closeMoves(); else home();
}
let lock = null, wanted = false;
/** Keep the screen lit while riding, and only then. */
function awake(on) {
  wanted = on; if (!on) { lock?.release?.().catch?.(() => {}); lock = null; return; }
  try { navigator.wakeLock?.request('screen').then(l => { if (!wanted) return l.release(); lock = l; }).catch(() => {}); } catch { /* not on this phone */ }
}
const buzz = ms => { if (save.d.set.buzz) try { navigator.vibrate?.(ms); } catch { /* no motor */ } };
const BUZZ = { pop: 8, silk: 14, heavy: 35, loop: 22, smash: 30, crash: 65, clip: 25, tumble: 70, ledge: 40, flipped: 18, round: 10, home: 40, chase: 60, relic: 30, escaped: 25, close: 30, sloppy: 25, snag: 45, fall: 60, water: 60, rope: 12, shelter: 20, heart: [70, 60, 130], under: 10 };

// ---- each frame
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  const flat = FLAT.includes(screen), riding = screen === 'ride' && !paused, live = riding || screen === 'moves' || (screen === 'result' && since < 7), quiet = now - touched > 25000;
  // The battery saver draws rides thirty times a second. Menus are drawn only when something on them changes.
  if (live && save.d.set.saver && now > last && now - last < 1000 / 30 - 5) return;
  const el = clamp((now - last) / 1000, 0.001, 0.1); last = now; since += el; const t0 = performance.now();
  if (riding || screen === 'moves') { frames++; seconds += el; watchSpeed(el); }
  if (flat) { back.run(!quiet && !save.d.set.saver); audio.idle(el); } else if (live || still) tick(el); else audio.idle(el);
  still = false; if ((screen !== 'ride' || paused) && (dirty || ui.busy || dim > 0)) menu(el);
  const ms = performance.now() - t0; cost = lerp(cost, ms, 0.05);
  if (stats) showStats(el, ms);
}
let work = 0, clock = 0, lastWork = '', bar = null;
function showStats(el, ms) {
  work += ms; clock += el; if (clock < 1) return; const w = navigator.serviceWorker; lastWork = `${(work / clock).toFixed(0)} ms of work a second, page drawn ${(paints / clock).toFixed(0)} times`; work = clock = paints = 0;
  if (!bar) { bar = document.createElement('div'); bar.id = 'stats'; stage.append(bar); } bar.style.cssText = 'width:auto;height:auto;top:auto'; bar.textContent = `${VERSION}  ${(seconds ? frames / seconds : 0).toFixed(1)} fps  ${cost.toFixed(1)} ms work  ${lastWork}  ${cv.width}x${cv.height}  cap ${resCap}  offline copy ${w?.controller ? 'ready' : 'not yet'}  sound ${audio.state} ${audio.loud}  ${lastError}`;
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
  const riding = screen === 'ride' && !paused, moving = screen === 'result' || screen === 'moves';
  let dt = el;
  if (riding && wait > 0) {
    // After a pause the ride holds still until the kite thumb is back.
    wait -= el; if (wait <= 0 || auto || input.R.on || input.keyed) { wait = 0; resume = 0.1; }
  } else if (riding) {
    resume = Math.min(1, resume + el * 0.9);
    if (auto) pilot ||= makeBot(sim, { lag: 0.05, wob: 0.03, time: 0.02, miss: 0, blur: 1, flip: 1 }, 3);
    const c = auto ? pilot(el) : input.read(el); coach?.update(el, c); dt = el * (coach ? coach.slow : 1) * (resume < 1 ? 0.25 + 0.75 * resume * resume : 1) * (1 - 0.55 * hush); hush = Math.max(0, hush - el * 2.6);
    advance(dt, sim.done ? { kite: 1.1, hold: false, lean: 0 } : c);
    if (sim.done && (over += el) > (sim.won ? 2 : 1.5)) finish();
  } else if (moving) {
    if (screen === 'result') advance(dt, { kite: 1.1, hold: false, lean: 0 });
    else { advance(dt, null); if (bot.over()) show(move, true); }
  }
  if (riding) audio.ride(sim, el); else audio.idle(el);
  cx.setTransform(scale, 0, 0, scale, 0, 0);
  // In the guide only the window beside the words is painted.
  const win = screen === 'moves' && ui.stage; if (win) { cx.save(); cx.beginPath(); cx.rect(win.x - 2, 0, win.w + 4, win.h + 2); cx.clip(); }
  view.draw(cx, screen === 'ride' && (paused || wait > 0) ? 0.00001 : dt);
  if (win) { ui.pads(cx, win.tx, 16, win.tw, bot.ctl, save.d.set.swap); cx.restore(); }
  if (riding) {
    ui.begin(inset, view.look);
    if (wait > 0) { ui.hud(cx, W, H, sim, { show: 1, ghost: view.ghostAt(sim.t), dt: el }); ui.ready(cx, W, H, input, save.d.set.swap); }
    else { if (!sim.done) ui.touches(cx, input, view.look.hud); if (coach && !sim.done && !def.practice && !save.d.learned.jump) ui.zones(cx, W, H, input, sim.t, save.d.set.swap, coach, view.look.hud); if (sim.done) ui.hud(cx, W, H, sim, { show: clamp(1 - over * 2, 0, 1), dt: el }); else { ui.hud(cx, W, H, sim, { show: clamp(sim.t * 0.7, 0, 1), ghost: view.ghostAt(sim.t), split, dt: el }); if (coach) ui.coach(cx, W, H, coach, sim.t + now2(), save.d.set.swap); if (!from0 && !def.practice && !coach?.text && sim.t < 4) ui.intro(cx, W, H, def, sim.t, save.d.best[def.id]?.flags || []); } }
    if (wait <= 0) ui.notice(cx, W, H, el);
    if (dim > 0) blink(cx, el);
  }
}
/** A short blink of dark when one landscape gives way to another. */
function blink(c, el) { dim = Math.max(0, dim - el * 4.5); c.globalAlpha = dim * dim; c.fillStyle = (FLAT.includes(screen) ? place : view.look).ink || '#04100f'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
/** Draw the words and panels of the page we are on. */
function menu(el) {
  dirty = false; paints++; mx.setTransform(sharp, 0, 0, sharp, 0, 0); mx.clearRect(0, 0, W, H); ui.begin(inset, FLAT.includes(screen) ? place : view.look, sharp);
  const s = { flags: save.flags(), set: save.d.set, kite: save.d.kite, version: `Katabatic ${VERSION}`, forgot, cards: [...cards, night], name: def?.name, next: LEVELS[nextUp()].name, move, held: !!held, known: save.d.moves, finds: save.d.finds, practice: !!def?.practice, left: !def || def.practice || !sim ? null : def.endless ? `${Math.floor(sim.x)} m so far` : `${Math.max(0, sim.course.len - sim.x) < 950 ? Math.round(Math.max(0, sim.course.len - sim.x) / 10) * 10 + ' m' : (Math.max(0, sim.course.len - sim.x) / 1000).toFixed(1) + ' km'} to go` };
  if (screen === 'ride') ui.pause(mx, W, H, el, s); else ui[screen](mx, W, H, el, screen === 'result' ? result : s); if (screen === 'result') mv.style.opacity = ui.shown;
  if (dim > 0) blink(mx, el);
}
let real = 0; const now2 = () => (real += 0.016);

/** Equal steps that add up to the frame, so motion is even at 60, 90 or 120 Hz. */
function advance(dt, ctl) {
  const n = Math.max(1, Math.ceil(dt / STEP - 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) {
    sim.step(h, ctl || bot(h)); if (ctl) ctl.loop = 0;
    if (!bot && screen === 'ride') { taped?.add(sim); if (!def.endless) trace[Math.max(0, Math.floor(sim.x / sim.course.len * 100))] = sim.flow; }
    for (const e of sim.events) { view.react(e); if (e.type === 'fit' && !bot && !auto) save.d.lean = (save.d.lean || 0) + 1; if (e.type === 'relic' && !bot && !auto && def.id) { (save.d.finds[def.id] ||= [])[e.v] = 1; save.put(); } if (bot) continue; if (e.type === 'close') hush = 1; if (['crash', 'fall', 'water', 'swept', 'relic'].includes(e.type)) marks.push([e.type === 'relic' ? 1 : 0, sim.x]); coach?.react(e); if (e.type === 'shelter' || e.type === 'heart') ui.tell(e.type, e.v, def); if (screen === 'ride') { audio.react(e); if (BUZZ[e.type] && !(e.type === 'pop' && e.v < 2)) buzz(BUZZ[e.type]); } }
    sim.events.length = 0;
  }
  // Against the ghost: how far ahead or behind, at each quarter of the way.
  if (rival && screen === 'ride' && quarter < 4 && sim.x >= sim.course.len * quarter / 4) { const g = rival.when(sim.course.len * quarter++ / 4); if (g != null) { const d = sim.t - g; split = { text: `${Math.abs(d).toFixed(1)} s ${d <= 0 ? 'ahead' : 'behind'}`, good: d <= 0, at: sim.t }; } }
}

// ---- the canvas
function fit() {
  const vw = innerWidth, vh = innerHeight; turned = vh > vw;          // phone upright: turn the picture instead
  const sw = turned ? vh : vw, sh = turned ? vw : vh;
  css = sh / 400; W = sw / css; H = 400;
  const cap = save.d.set.saver ? Math.min(resCap, 1.3) : resCap, d = Math.min(devicePixelRatio || 1, cap);
  stage.style.width = sw + 'px'; stage.style.height = sh + 'px'; stage.style.transform = turned ? `translateX(${vw}px) rotate(90deg)` : 'none';
  const w = Math.round(sw * d), h = Math.round(sh * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  scale = css * d;
  try { const p = getComputedStyle(document.getElementById('safe')); inset = Math.max(parseFloat(p.paddingLeft) || 0, parseFloat(p.paddingRight) || 0, turned ? parseFloat(p.paddingTop) || 0 : 0) / css; } catch { inset = 0; }
  // Words are drawn seldom, so they can be sharp.
  sharp = css * Math.min(devicePixelRatio || 1, 2); const a = Math.round(sw * sharp / css), b = Math.round(sh * sharp / css); if (mv.width !== a || mv.height !== b) { mv.width = a; mv.height = b; }
  if (view) view.resize(W, H, scale); if (FLAT.includes(screen)) back.resize(place, W, H, scale, css); dirty = still = true;
}
const local = e => (turned ? [e.clientY / css, (innerWidth - e.clientX) / css] : [e.clientX / css, e.clientY / css]);

// ---- touch, mouse and keys
let moveAt = 0;
stage.addEventListener('pointerdown', e => {
  touched = performance.now(); e.preventDefault(); audio.wake(); try { stage.setPointerCapture(e.pointerId); } catch { /* fine */ }
  const [x, y] = local(e), hit = ui.down(x, y, e.pointerId); moveAt = e.timeStamp; dirty = true;
  if (screen === 'ride' && !paused && hit !== 'pause') { ui.up(e.pointerId); input.down(e.pointerId, x, y, W); }
});
stage.addEventListener('pointermove', e => { touched = performance.now(); const [x, y] = local(e); if (screen === 'ride' && !paused) input.move(e.pointerId, x, y); else { ui.move(x, y, e.pointerId, (e.timeStamp - moveAt) / 1000); moveAt = e.timeStamp; if (e.buttons !== 0) dirty = true; } });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { input.up(e.pointerId); const id = ui.up(e.pointerId); dirty = true; if (n === 'pointerup') { act(id); if (screen !== 'ride' || id) cover(); } });
for (const n of ['contextmenu', 'selectstart', 'gesturestart', 'touchstart', 'touchmove']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; touched = performance.now(); audio.wake();
  if (k === 'Escape') { if (screen === 'ride') paused ? act('resume') : pause(); else act('back'); return; }
  if (k === 'Enter') { act(screen === 'title' ? 'play' : screen === 'ride' && paused ? 'resume' : screen === 'result' ? (result.next ? 'next' : result.shelter ? 'shelter' : 'again') : ''); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'a', 'd', 's'].includes(k)) { e.preventDefault(); input.key(k, true); }
});
addEventListener('keyup', e => input.key(e.key.length === 1 ? e.key.toLowerCase() : e.key, false));
addEventListener('resize', fit);
addEventListener('popstate', () => { goBack(); guard(); });
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; if (was && !on && !document.hidden && performance.now() - shownAt > 1000) goBack(); was = on; fit(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.sleep(); } else { last = shownAt = performance.now(); audio.wake(); } });

fit(); audio.set(save.d.set); input.set(save.d.set); refresh(); audio.key(0, 'dawn'); sheets();
(document.fonts?.load ? Promise.all(['400 16px Archivo', '600 16px Archivo', '700 16px Archivo'].map(f => document.fonts.load(f))) : Promise.resolve()).catch(() => {}).then(() => { document.body.classList.add('ready'); last = performance.now(); if (ask.has('go')) start(LEVELS[clamp(+ask.get('go') || 1, 1, LEVELS.length) - 1]); else if (['moves', 'crossings', 'kites', 'finds', 'settings'].includes(ask.get('page'))) { act(ask.get('page')); if (screen === 'moves' && ask.has('move')) show(clamp(+ask.get('move') || 0, 0, MOVES.length - 1)); } requestAnimationFrame(frame); later(() => { ui.preload([...cards, night]); later(() => { const d = LEVELS[nextUp()]; if (!built.has(d)) built.set(d, strewLights(buildCourse(d))); }); }); });
/** Work for a quiet moment. */
function later(f) { (globalThis.requestIdleCallback || (g => setTimeout(g, 400)))(f, { timeout: 3000 }); }

// ---- offline copy, and picking up new versions

const swap = () => { if (stale && !held && screen !== 'ride' && screen !== 'result') location.reload(); };
if (navigator.serviceWorker && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  // A new version has taken over: load it now, or once this ride is finished.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { stale = true; swap(); } });
}

// For the test tools only.
globalThis.__kata = { back, menu: mv, get s() { return { screen, flat: FLAT.includes(screen), look: place, paints, sim, view, W, H, scale, hits: ui.hits, paused, coach, fps: seconds ? frames / seconds : 0, resCap, result, input }; }, save };
