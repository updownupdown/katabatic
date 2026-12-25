// All sound is made here, live: wind, skis, and music that opens up with your flow.
import { clamp, lerp } from './util.js';
import { TUNES, VOICES } from './tunes.js';

const hz = n => 440 * Math.pow(2, (n - 69) / 12);

export function makeAudio() {
  let c = null, out, beds = {}, pads = [], musicG, fxG, echo, noise, key = 45, bar = 0, beat = 0, next = 0, sound = true, music = true, level = 0, awake = false, tune = TUNES.dawn, meter = null, fear = 0, wet;
  /** Sounds that pick notes from the scale: five safe ones over any chord. */
  let SCALE = [0, 2, 4, 7, 9];

  const make = () => {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try {
      c = new AC({ latencyHint: 'interactive' });
      out = c.createGain(); out.gain.value = 0.8;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; out.connect(comp); comp.connect(c.destination);
      musicG = c.createGain(); musicG.gain.value = 0; musicG.connect(out); fxG = c.createGain(); fxG.gain.value = sound ? 1 : 0; fxG.connect(out);
      echo = c.createDelay(1); echo.delayTime.value = 0.36; const fb = c.createGain(), tone = c.createBiquadFilter(); fb.gain.value = 0.42; tone.type = 'lowpass'; tone.frequency.value = 1800;
      wet = c.createGain(); wet.gain.value = 0.7; echo.connect(tone); tone.connect(fb); fb.connect(echo); tone.connect(wet); wet.connect(musicG);
      noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const bed = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(fxG); s.start(0, Math.random() * 2); return { b, g }; };
      beds = { low: bed('lowpass', 300, 0.4), whistle: bed('bandpass', 700, 5), snow: bed('bandpass', 1900, 0.7) };
      // One warm voice per chord note: two slightly detuned waves through a shared filter.
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 0.5; f.connect(musicG); f.connect(echo); beds.pad = f;
      for (let i = 0; i < 4; i++) { const g = c.createGain(); g.gain.value = 0; g.connect(f); const o = [0, 1].map(j => { const v = c.createOscillator(); v.type = i ? 'sawtooth' : 'triangle'; v.detune.value = j ? 7 : -7; v.connect(g); v.start(); return v; }); pads.push({ g, o }); }
      chord(0, 0.05);
    } catch { c = null; }
  };
  const chord = (i, glide) => { const t = c.currentTime; tune.chords[i % 4].forEach((n, j) => { const f = hz(key + n); for (const o of pads[j].o) o.frequency.setTargetAtTime(f, t, glide); }); };
  const to = (p, v, s = 0.08) => p.setTargetAtTime(v, c.currentTime, s);

  /** One note of an instrument: a few pure tones that fade at their own pace. */
  function pluck(note, v, when = 0, bright = 1, voice = 'glass') {
    const V = VOICES[voice], t = Math.max(c.currentTime, when), f = hz(note), g = c.createGain(), long = V.parts[0][2]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + V.start); g.gain.exponentialRampToValueAtTime(0.0001, t + V.start + long); g.connect(musicG); g.connect(echo);
    let sway = null; if (V.wobble) { sway = c.createOscillator(); const d = c.createGain(); sway.frequency.value = V.wobble; d.gain.value = f * 0.006; sway.connect(d); sway.out = d; sway.start(t); sway.stop(t + long + 0.2); }
    V.parts.forEach(([m, a, d], n) => { if (f * m > 7000) return; const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f * m; q.gain.setValueAtTime(a * (n ? bright : 1), t); if (n) q.gain.exponentialRampToValueAtTime(0.0001, t + V.start + d); sway?.out.connect(o.frequency); o.connect(q); q.connect(g); o.start(t); o.stop(t + V.start + (n ? d : long) + 0.05); });
  }
  /** Soft drums, made of a falling tone and a breath of noise. */
  function drum(kind, v, t) {
    const g = c.createGain(); g.connect(musicG);
    if (kind === 'low') { const o = c.createOscillator(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.11); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(g); o.start(t); o.stop(t + 0.28); return; }
    const s = c.createBufferSource(), b = c.createBiquadFilter(), d = kind === 'brush' ? 0.13 : 0.045; s.buffer = noise; b.type = 'bandpass'; b.frequency.value = kind === 'brush' ? 1900 : 7200; b.Q.value = 0.8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); s.start(t, Math.random() * 2, d + 0.02);
  }
  function thud(f0, f1, dur, v) { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(fxG); o.start(t); o.stop(t + dur + 0.02); }
  function hiss(f0, f1, dur, v, q = 1) { const t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(fxG); s.start(t, Math.random() * 2, dur + 0.05); }

  return {
    get state() { return c?.state || 'off'; },
    /** Browsers only allow sound after a touch. */
    wake() { if (!c) make(); if (c?.state === 'suspended') c.resume?.().catch?.(() => {}); awake = !!c; },
    sleep() { if (c?.state === 'running') c.suspend?.().catch?.(() => {}); },
    set(o) { sound = o.sound; music = o.music; if (c) { to(fxG.gain, sound ? 1 : 0); if (!music) to(musicG.gain, 0); } },
    /** Move to another place's music. */
    key(k, name = 'dawn') { key = 45 + (k % 12 > 6 ? k % 12 - 12 : k % 12); tune = TUNES[name] || TUNES.dawn; SCALE = tune.scale.length > 5 ? [0, 1, 2, 4, 5].map(i => tune.scale[i]) : tune.scale; beat = 0; bar = -1; if (c) { chord(0, 0.6); pads.forEach((p, i) => p.o.forEach(o => { o.type = i ? tune.wave : 'triangle'; })); to(wet.gain, 0.35 + 0.8 * tune.air, 0.5); } },
    /** For checks: how loud it is right now, in decibels. */
    get loud() { if (!c) return ''; if (!meter) { meter = c.createAnalyser(); meter.fftSize = 2048; out.connect(meter); } const d = new Float32Array(2048); meter.getFloatTimeDomainData(d); let p = 0, s = 0; for (const x of d) { p = Math.max(p, Math.abs(x)); s += x * x; } return `${(10 * Math.log10(s / 2048 + 1e-9)).toFixed(0)} dB, peak ${(20 * Math.log10(p + 1e-5)).toFixed(0)}`; },
    /** Every frame: wind and ski noise follow the ride, the music follows the flow. */
    ride(sim, dt) {
      if (!awake || !c || c.state !== 'running') return;
      const v = Math.hypot(sim.vx, sim.vy), near = Math.max(sim.course.def.storm ? clamp(1 - (sim.x - sim.storm) / 70, 0, 1) : 0, sim.chase && !sim.chase.out ? clamp(1.25 - (sim.x - sim.chase.x) / 60, 0.25, 1) : 0), on = sim.course.within;
      level = lerp(level, sim.flow, 1 - Math.exp(-dt * 0.8));
      // Low and fast roars; high and floating thins out to a whistle on the lines.
      const up = clamp(sim.lift / 27, 0, 1), rush = clamp(v / 34, 0, 1.2), pull = clamp(sim.line / 30, 0, 1.3), w = clamp(sim.weight, 0, 2);
      to(beds.low.g.gain, 0.05 + 0.22 * rush * rush * (1 - 0.65 * up) + 0.3 * near + (sim.burst > 0 ? 0.16 : 0)); to(beds.low.b.frequency, 160 + 420 * rush * (1 - 0.35 * up));
      to(beds.whistle.g.gain, 0.004 + 0.05 * up * rush + 0.03 * clamp(sim.surge, 0, 1)); to(beds.whistle.b.frequency, 420 + 620 * up + 420 * pull, 0.1);
      const deep = on(sim.course.powder, sim.x), slick = on(sim.course.glaze, sim.x);
      to(beds.snow.g.gain, sim.ground ? 0.012 + v * 0.0042 * w + (deep ? 0.08 : 0) + sim.crouch * 0.03 + Math.max(0, -sim.lean) * 0.09 : 0, 0.03); to(beds.snow.b.frequency, (slick ? 3400 : deep ? 700 : 1300) + v * 32 * (0.5 + 0.5 * w));
      fear = lerp(fear, sim.chase && !sim.chase.out ? 1 : near > 0.4 ? 0.8 : 0, 1 - Math.exp(-dt * 1.5));
      this.score(1, sim.boost || 0);
    },
    /** In menus: only a quiet pad. */
    idle(dt) { if (!awake || !c || c.state !== 'running') return; level = lerp(level, 0.12, 1 - Math.exp(-dt)); for (const b of ['low', 'whistle', 'snow']) to(beds[b].g.gain, b === 'low' ? 0.05 : 0, 0.3); this.score(0); },
    /**
     * Layers come in as you settle: the pad and its low note, then the broken chord, then a pulse, then the tune.
     * Something coming down behind you brings the drums in at once and pulls the chords tight.
     */
    score(playing, boost = 0) {
      if (!music) return; if (!playing) fear = 0;
      const L = level, U = tune, tight = fear * playing; to(musicG.gain, 0.6, 0.6);
      pads.forEach((p, i) => to(p.g.gain, [0.08, 0.02, 0.016, 0.012][i] * (U.wave === 'sine' ? [1, 4, 4, 4][i] : U.wave === 'triangle' ? [1, 2.6, 2.6, 2.6][i] : 1) * clamp(0.5 + L * 2 - i * 0.38, i < 2 ? 0.35 : 0, 1.25), 0.7));
      to(beds.pad.frequency, (300 + 1500 * L * L * U.open + 160 * L) * (1 + 0.6 * tight), 0.6);
      const step = 60 / U.bpm / 2 / (1 + 0.06 * tight), now = c.currentTime; if (next < now - 0.3) next = now + 0.05;
      while (next < now + 0.12) {
        const n = ((beat % 32) + 32) % 32; if (n % 16 === 0) { bar++; chord(bar, 0.35); }
        const ch = U.chords[((bar % 4) + 4) % 4], a = U.arp[n % 8], swing = next + (n % 2 ? step * 0.04 : 0);
        if (playing) {
          if (a >= 0 && L > 0.3 && (n % 2 === 0 || L > 0.58)) pluck(key + 12 + ch[a], 0.034 * clamp((L - 0.24) * 2, 0, 1) * (n % 8 === 0 ? 1.4 : 1) * (0.85 + 0.3 * Math.random()), swing, 0.5 + 0.5 * L, U.voice);
          const T = U.tune[(n >> 1) % 16]; if (n % 2 === 0 && T >= 0 && L > 0.72 && Math.floor(bar / 4) % 2 === 0) { const N = U.scale.length; pluck(key + 24 + U.scale[T % N] + 12 * Math.floor(T / N), 0.036 * clamp((L - 0.66) * 4, 0, 1), swing, 0.8, U.voice); }
          if (n % 8 === 0 && L > 0.42) drum('low', (U.drum ? 0.15 : 0.07) * clamp((L - 0.36) * 3, 0, 1), next);
          const kit = Math.max(U.drum * clamp((L - 0.55) * 3, 0, 1), tight * 2); if (kit > 0.05) { if (n % 8 === 4) drum('brush', 0.035 * Math.min(1, kit), swing); if (U.drum > 1 || tight > 0.3) drum('tick', 0.014 * Math.min(1, kit) * (n % 2 ? 0.6 : 1), swing); if (tight > 0.3 && n % 4 !== 2) drum('low', 0.17 * tight, next); }
          if (boost > 0.5 && n % 4 === 2) pluck(key + 36 + SCALE[(n * 3 + bar + 40) % 5], 0.013 * boost, swing, 0.4);
        }
        beat++; next += step;
      }
    },
    react(e) {
      if (!awake || !c || c.state !== 'running') return;
      switch (e.type) {
        case 'light': { const i = Math.min(e.v - 1, 14); if (music || sound) pluck(key + 24 + SCALE[i % 5] + 12 * Math.floor(i / 5), 0.055); break; }
        case 'pop': hiss(500, 2200, 0.22 + e.v * 0.05, 0.1 + e.v * 0.05); break;
        case 'land': thud(110, 45, 0.14, clamp(e.v * 0.02, 0.06, 0.3)); hiss(1600, 500, 0.2, 0.09); break;
        case 'silk': hiss(3200, 900, 0.5, 0.14, 0.7); break;
        // each link in a streak is one step further up the scale
        case 'link': { const i = Math.min(e.v, 9); pluck(key + 24 + SCALE[i % 5] + 12 * Math.floor(i / 5), 0.055); if (i > 2) pluck(key + 12 + SCALE[i % 5] + 12 * Math.floor(i / 5), 0.04, c.currentTime + 0.07); break; }
        case 'broke': pluck(key + 15, 0.04); pluck(key + 10, 0.04, c.currentTime + 0.12); break;
        case 'relic': [0, 4, 7, 11, 14].forEach((n, i) => pluck(key + 24 + n, 0.055, c.currentTime + i * 0.11)); break;
        case 'close': hiss(500, 3600, 0.45, 0.22, 0.9); pluck(key + 36, 0.05); pluck(key + 43, 0.04, c.currentTime + 0.08); break;
        case 'chase': thud(70, 24, 1.1, 0.7); hiss(200, 700, 1.6, 0.4, 0.6); break; case 'escaped': [0, 7, 12, 19].forEach((n, i) => pluck(key + 12 + n, 0.05, c.currentTime + i * 0.14)); break; case 'swept': thud(100, 26, 0.8, 0.6); hiss(700, 160, 1.2, 0.5, 0.5); break;
        case 'moment': pluck(key + 12, 0.05); pluck(key + 19, 0.045, c.currentTime + 0.2); break;
        case 'heavy': thud(120, 36, 0.24, 0.5); hiss(900, 250, 0.35, 0.25); break;
        case 'loop': hiss(260, 1500, 0.5, 0.4, 1.6); break;
        case 'noloop': thud(170, 120, 0.09, 0.08); break;
        case 'heart': thud(150, 40, 0.5, 0.55); pluck(key + 12 + SCALE[2], 0.09); pluck(key + 12 + SCALE[0], 0.09, c.currentTime + 0.2); break;
        case 'shelter': pluck(key + 12 + SCALE[0], 0.06); pluck(key + 12 + SCALE[3], 0.06, c.currentTime + 0.13); if (e.v) pluck(key + 24 + SCALE[0], 0.06, c.currentTime + 0.26); break;
        case 'round': pluck(key + 24 + 4 * Math.min(4, e.v), 0.045); break;
        case 'flipped': pluck(key + 36, 0.05); pluck(key + 40, 0.05, c.currentTime + 0.09); break;
        case 'smash': case 'ice': hiss(3800, 700, 0.35, 0.4, 0.8); thud(150, 40, 0.2, 0.4); break;
        case 'clip': hiss(4200, 1500, 0.2, 0.2, 0.8); break;
        case 'crash': thud(130, 34, 0.35, 0.5); hiss(800, 260, 0.5, 0.3); break;
        case 'ledge': thud(120, 40, 0.22, 0.22 + e.v * 0.06); hiss(1000, 300, 0.4, 0.16); break;
        case 'sloppy': thud(120, 50, 0.16, 0.25); hiss(1200, 400, 0.4, 0.2); break;
        case 'float': hiss(1400, 500, 0.5, 0.08, 0.7); break; case 'skipped': pluck(key + 33, 0.045); pluck(key + 40, 0.04, c.currentTime + 0.08); break;
        case 'under': hiss(300, 1400, 0.35, 0.14, 0.8); break; case 'near': hiss(2600, 1200, 0.18, 0.1); break;
        case 'snag': hiss(2400, 300, 0.6, 0.4, 1.2); thud(200, 60, 0.25, 0.3); break;
        case 'fall': hiss(900, 160, 1, 0.35, 0.6); break; case 'water': thud(90, 30, 0.5, 0.5); hiss(1600, 200, 1, 0.45, 0.5); break;
        case 'rope': pluck(key + 24, 0.06); pluck(key + 31, 0.06, c.currentTime + 0.1); break;
        case 'over': [12, 7, 3, 0].forEach((n, i) => pluck(key + 12 + n, 0.05, c.currentTime + i * 0.2)); break;
        case 'full': [0, 7, 12, 16, 19, 24].forEach((n, i) => pluck(key + 24 + n, 0.035, c.currentTime + i * 0.09, 0.5)); break;
        case 'home': [0, 4, 7, 12, 16].forEach((n, i) => pluck(key + 24 + n, 0.06, c.currentTime + i * 0.13)); break;
        case 'caught': hiss(300, 900, 1.6, 0.4, 0.6); break;
      }
    },
    tap() { if (awake && c?.state === 'running' && sound) pluck(key + 36, 0.03); },
  };
}
