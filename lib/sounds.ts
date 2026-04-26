// Premium Web Audio synthesis — iOS Safari compatible.
// iOS requires: webkitAudioContext, silent buffer unlock on gesture,
// and a scheduling offset since resume() is async.

type WC = Window & { webkitAudioContext?: typeof AudioContext };

let _ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!_ctx) {
      const Ctor = (window as WC).webkitAudioContext ?? window.AudioContext;
      _ctx = new Ctor();
    }
    return _ctx;
  } catch { return null; }
}

// ── Unlock (call on every user gesture) ──────────────────────────────────────

export function unlockAudio() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch { /* ignore */ }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}

// ── Mute ─────────────────────────────────────────────────────────────────────

const KEY = "casino-muted";
export const getMuted = (): boolean =>
  typeof window !== "undefined" && localStorage.getItem(KEY) === "1";
export const setMuted = (v: boolean) => localStorage.setItem(KEY, v ? "1" : "0");
export const toggleMute = (): boolean => { const n = !getMuted(); setMuted(n); return n; };

// ── Helpers ───────────────────────────────────────────────────────────────────

function ready(): AudioContext | null {
  if (typeof window === "undefined" || getMuted()) return null;
  const ctx = getCtx();
  if (!ctx) return null;
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  return ctx;
}

// Scheduling offset — gives iOS time to resume before notes play
const LAG = 0.06;

function now(ctx: AudioContext) { return ctx.currentTime + LAG; }

function masterGain(ctx: AudioContext, vol: number): GainNode {
  const g = ctx.createGain();
  g.gain.value = vol;
  g.connect(ctx.destination);
  return g;
}

function osc(ctx: AudioContext, type: OscillatorType, freq: number, dest: AudioNode): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.connect(dest);
  return o;
}

function filt(ctx: AudioContext, type: BiquadFilterType, freq: number, dest: AudioNode): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.connect(dest);
  return f;
}

function g(ctx: AudioContext, val: number, dest: AudioNode): GainNode {
  const gn = ctx.createGain();
  gn.gain.value = val;
  gn.connect(dest);
  return gn;
}

function noiseBuffer(ctx: AudioContext, dur: number, dest: AudioNode): AudioBufferSourceNode {
  const len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(dest);
  return src;
}

function exp(p: AudioParam, from: number, to: number, t0: number, t1: number) {
  p.setValueAtTime(Math.max(from, 1e-5), t0);
  p.exponentialRampToValueAtTime(Math.max(to, 1e-5), t1);
}
function lin(p: AudioParam, from: number, to: number, t0: number, t1: number) {
  p.setValueAtTime(from, t0);
  p.linearRampToValueAtTime(to, t1);
}

// ── Sounds ────────────────────────────────────────────────────────────────────

export function playHabitComplete() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    const m = masterGain(ctx, 0.45);
    const layers: [OscillatorType, number, number][] = [
      ["triangle", 880, 1.0],
      ["sine", 1760, 0.18],
      ["sine", 1320, 0.09],
    ];
    layers.forEach(([type, freq, amp], i) => {
      const gn = g(ctx, 1e-5, m);
      const o = osc(ctx, type, freq, gn);
      const t0 = t + i * 0.002;
      exp(gn.gain, 1e-5, amp, t0, t0 + 0.008);
      exp(gn.gain, amp, 1e-5, t0 + 0.008, t0 + (i === 0 ? 0.65 : 0.3));
      o.start(t0); o.stop(t0 + 0.7);
    });
  } catch { /* ignore */ }
}

export function playSlotStart() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);

    // Rising noise whoosh
    const m = masterGain(ctx, 0.3);
    const bp = filt(ctx, "bandpass", 300, m);
    (bp as BiquadFilterNode).Q.value = 2;
    const gn = g(ctx, 0, bp);
    const n = noiseBuffer(ctx, 0.9, gn);
    lin(gn.gain, 0, 0.9, t, t + 0.08);
    lin(gn.gain, 0.9, 0, t + 0.55, t + 0.9);
    lin(bp.frequency, 200, 2400, t, t + 0.55);
    n.start(t); n.stop(t + 0.9);

    // Rising mechanical hum
    const m2 = masterGain(ctx, 0.15);
    const lp = filt(ctx, "lowpass", 500, m2);
    const gh = g(ctx, 0, lp);
    const oh = osc(ctx, "sawtooth", 60, gh);
    lin(gh.gain, 0, 0.4, t, t + 0.06);
    lin(gh.gain, 0.4, 0, t + 0.55, t + 0.9);
    exp(oh.frequency, 60, 340, t, t + 0.65);
    oh.start(t); oh.stop(t + 0.9);
  } catch { /* ignore */ }
}

export function playSlotTick() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    const m = masterGain(ctx, 0.1);
    const hp = filt(ctx, "highpass", 3500, m);
    const gn = g(ctx, 1, hp);
    const n = noiseBuffer(ctx, 0.025, gn);
    exp(gn.gain, 1, 1e-5, t, t + 0.022);
    n.start(t); n.stop(t + 0.025);

    const m2 = masterGain(ctx, 0.05);
    const gn2 = g(ctx, 1e-5, m2);
    const o = osc(ctx, "sine", 1400, gn2);
    exp(gn2.gain, 1e-5, 0.4, t, t + 0.002);
    exp(gn2.gain, 0.4, 1e-5, t + 0.002, t + 0.018);
    o.start(t); o.stop(t + 0.022);
  } catch { /* ignore */ }
}

export function playReelStop(reelIndex = 0) {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    const pitches = [130, 110, 90];
    const freq = pitches[reelIndex] ?? 110;

    const m = masterGain(ctx, 0.45);
    const lp = filt(ctx, "lowpass", 700, m);
    const gn = g(ctx, 1e-5, lp);
    const n = noiseBuffer(ctx, 0.14, gn);
    exp(gn.gain, 1e-5, 1.0, t, t + 0.004);
    exp(gn.gain, 1.0, 1e-5, t + 0.004, t + 0.13);
    n.start(t); n.stop(t + 0.14);

    const m2 = masterGain(ctx, 0.25);
    const gn2 = g(ctx, 1e-5, m2);
    const o = osc(ctx, "sine", freq, gn2);
    exp(gn2.gain, 1e-5, 0.5, t, t + 0.004);
    exp(gn2.gain, 0.5, 1e-5, t + 0.004, t + 0.22);
    o.start(t); o.stop(t + 0.25);
  } catch { /* ignore */ }
}

export function playWin() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const beat = t + i * 0.1;
      const m = masterGain(ctx, 0.2);
      const gn = g(ctx, 1e-5, m);
      const o1 = osc(ctx, "triangle", freq, gn);
      exp(gn.gain, 1e-5, 0.5, beat, beat + 0.009);
      exp(gn.gain, 0.5, 1e-5, beat + 0.045, beat + 0.55);
      o1.start(beat); o1.stop(beat + 0.6);

      const gn2 = g(ctx, 1e-5, m);
      const o2 = osc(ctx, "sine", freq * 2, gn2);
      exp(gn2.gain, 1e-5, 0.1, beat, beat + 0.007);
      exp(gn2.gain, 0.1, 1e-5, beat + 0.007, beat + 0.28);
      o2.start(beat); o2.stop(beat + 0.3);
    });
  } catch { /* ignore */ }
}

export function playJackpot() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    [130.81, 164.81, 196, 261.63].forEach((freq, i) => {
      const delay = t + i * 0.055;
      const m = masterGain(ctx, 0.13);
      const lp = filt(ctx, "lowpass", 180, m);
      const gn = g(ctx, 0, lp);
      const o = osc(ctx, "sawtooth", freq, gn);
      lin(gn.gain, 0, 0.7, delay, delay + 0.28);
      lin(gn.gain, 0.7, 0, delay + 1.4, delay + 2.4);
      exp(lp.frequency, 180, 2800, delay, t + 0.9);
      o.start(delay); o.stop(t + 2.5);
    });
    [1046.5, 1318.5, 1567.98, 2093].forEach((freq, i) => {
      const beat = t + 0.35 + i * 0.13;
      const m = masterGain(ctx, 0.12);
      const gn = g(ctx, 1e-5, m);
      const o = osc(ctx, "triangle", freq, gn);
      exp(gn.gain, 1e-5, 0.35, beat, beat + 0.009);
      exp(gn.gain, 0.35, 1e-5, beat + 0.009, beat + 0.9);
      o.start(beat); o.stop(beat + 1.0);
    });
  } catch { /* ignore */ }
}

export function playAllDone() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    const m = masterGain(ctx, 0.25);
    const lp = filt(ctx, "lowpass", 900, m);
    [261.63, 329.63, 392, 523.25].forEach((freq) => {
      const gn = g(ctx, 0, lp);
      const o = osc(ctx, "triangle", freq, gn);
      lin(gn.gain, 0, 0.28, t, t + 0.45);
      lin(gn.gain, 0.28, 0, t + 1.3, t + 2.6);
      o.start(t); o.stop(t + 2.7);
    });
  } catch { /* ignore */ }
}

export function playWheelSpin() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);

    // Build one shared noise buffer for peg clicks (reused via multiple sources)
    const clickDur = 0.03;
    const clickLen = Math.ceil(ctx.sampleRate * clickDur);
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) clickData[i] = Math.random() * 2 - 1;

    // Generate click times: starts fast (~40ms apart), decelerates exponentially
    // Matches the 5s wheel animation with 6 rotations × 12 segments ≈ 72 clicks
    const clickTimes: number[] = [];
    let elapsed = 0;
    let interval = 0.038; // fast start
    const factor = 1.058; // each gap grows by ~6%
    while (elapsed < 4.85 && interval < 0.75) {
      clickTimes.push(elapsed);
      elapsed += interval;
      interval *= factor;
    }

    const total = clickTimes.length;

    // Schedule each peg click — all values interpolated smoothly 0→1
    clickTimes.forEach((ct, i) => {
      const p = i / Math.max(total - 1, 1); // 0 = first click, 1 = last click

      // Lerp helpers
      const lerp = (a: number, b: number) => a + (b - a) * p;

      const vol      = lerp(0.18, 0.48);
      const pegFreq  = lerp(1200, 650);   // high crisp → low woody
      const resonF   = lerp(210, 140);    // higher → deeper resonance
      const decay    = lerp(0.022, 0.055); // short → longer tail
      const resonVol = lerp(0.05, 0.18);
      const resonLen = lerp(0.04, 0.13);

      const at = t + ct;

      // Peg tap — bandpass noise
      const m = masterGain(ctx, vol);
      const bp = filt(ctx, "bandpass", pegFreq, m);
      (bp as BiquadFilterNode).Q.value = 9;
      const src = ctx.createBufferSource();
      src.buffer = clickBuf;
      const envG = g(ctx, 1, bp);
      src.connect(envG);
      exp(envG.gain, 1, 1e-5, at, at + decay);
      src.start(at); src.stop(at + clickDur);

      // Resonant body tone
      const m2 = masterGain(ctx, resonVol);
      const gn2 = g(ctx, 1e-5, m2);
      const o = osc(ctx, "sine", resonF, gn2);
      exp(gn2.gain, 1e-5, 0.45, at, at + 0.003);
      exp(gn2.gain, 0.45, 1e-5, at + 0.003, at + resonLen);
      o.start(at); o.stop(at + resonLen + 0.01);
    });
  } catch { /* ignore */ }
}

// ── Ambient music engine (Duet-style) ────────────────────────────────────────

let ambientRunning = false;
let ambientMasterGain: GainNode | null = null;
let ambientMelodicTimer: ReturnType<typeof setTimeout> | null = null;
const AMBIENT_VOL = 0.055;

// A minor pentatonic — two octaves, soft register
const PENTATONIC = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392];

export function startAmbient() {
  if (ambientRunning || typeof window === "undefined") return;
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state !== "running") ctx.resume().catch(() => {});

  ambientRunning = true;

  // Master output — respects mute
  const master = ctx.createGain();
  master.gain.value = getMuted() ? 0 : AMBIENT_VOL;
  master.connect(ctx.destination);
  ambientMasterGain = master;

  // Low-pass warmth filter
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 700;
  lp.Q.value = 0.5;
  lp.connect(master);

  // Drone pad — 4 slightly detuned sines forming a soft A-minor voicing
  const drones: [number, number, number][] = [
    [55,  -4, 0.22],  // A1 root
    [82.5, 5, 0.14],  // E2 fifth
    [110, -2, 0.18],  // A2 octave
    [165,  6, 0.10],  // E3 fifth up
  ];

  drones.forEach(([freq, detune, amp], i) => {
    const droneGain = ctx.createGain();
    droneGain.gain.value = amp;
    droneGain.connect(lp);

    const droneOsc = ctx.createOscillator();
    droneOsc.type = "sine";
    droneOsc.frequency.value = freq;
    droneOsc.detune.value = detune;
    droneOsc.connect(droneGain);
    droneOsc.start();

    // Slow breathing LFO per voice
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.06 + i * 0.018;
    const lfoAmp = ctx.createGain();
    lfoAmp.gain.value = amp * 0.35;
    lfo.connect(lfoAmp);
    lfoAmp.connect(droneGain.gain);
    lfo.start();
  });

  // Schedule first melodic note
  scheduleMelodicNote(ctx, lp);
}

function scheduleMelodicNote(ctx: AudioContext, dest: AudioNode) {
  if (!ambientRunning) return;
  const delay = 2800 + Math.random() * 5200;
  ambientMelodicTimer = setTimeout(() => {
    if (!ambientRunning) return;
    const freq = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
    const t = ctx.currentTime + 0.05;

    const noteGain = ctx.createGain();
    noteGain.gain.value = 0;
    noteGain.connect(dest);

    const noteOsc = ctx.createOscillator();
    noteOsc.type = "sine";
    noteOsc.frequency.value = freq;
    noteOsc.detune.value = (Math.random() - 0.5) * 4;
    noteOsc.connect(noteGain);

    // Soft bell-like envelope: slow attack, long tail
    noteGain.gain.setTargetAtTime(0.07, t, 0.4);
    noteGain.gain.setTargetAtTime(0,    t + 1.2, 1.6);

    noteOsc.start(t);
    noteOsc.stop(t + 6);

    scheduleMelodicNote(ctx, dest);
  }, delay);
}

export function stopAmbient() {
  ambientRunning = false;
  if (ambientMelodicTimer) clearTimeout(ambientMelodicTimer);
  if (ambientMasterGain) {
    const ctx = getCtx();
    if (ctx) ambientMasterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.8);
  }
}

export function updateAmbientMute() {
  if (!ambientMasterGain) return;
  const ctx = getCtx();
  if (!ctx) return;
  const muted = getMuted();
  ambientMasterGain.gain.setTargetAtTime(
    muted ? 0 : AMBIENT_VOL,
    ctx.currentTime,
    0.4
  );
}

export function playWheelLand() {
  const ctx = ready(); if (!ctx) return;
  try {
    const t = now(ctx);
    const m = masterGain(ctx, 0.45);
    const lp = filt(ctx, "lowpass", 450, m);
    const gn = g(ctx, 1e-5, lp);
    const n = noiseBuffer(ctx, 0.1, gn);
    exp(gn.gain, 1e-5, 1.0, t, t + 0.004);
    exp(gn.gain, 1.0, 1e-5, t + 0.004, t + 0.1);
    n.start(t); n.stop(t + 0.1);

    const m2 = masterGain(ctx, 0.28);
    const gn2 = g(ctx, 1e-5, m2);
    const o = osc(ctx, "sine", 660, gn2);
    exp(gn2.gain, 1e-5, 0.5, t + 0.02, t + 0.028);
    exp(gn2.gain, 0.5, 1e-5, t + 0.028, t + 0.85);
    o.start(t + 0.02); o.stop(t + 0.9);
  } catch { /* ignore */ }
}
