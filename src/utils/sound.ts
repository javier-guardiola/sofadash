// Minimalist tactile Web Audio API UI sound engine (zero external assets, ultra-low latency).
// Inspired by PS5 / Apple TV / macOS: short filtered air transients & damped sine micro-thocks.
// No retro chiptune tones, no triangle oscillators, no musical arpeggios.

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundsEnabled = true;
let soundsVolume = 0.6;

export function configureUiSounds(enabled: boolean, volume: number) {
  soundsEnabled = enabled;
  soundsVolume = Math.max(0, Math.min(1, volume));
}

function getContext(): AudioContext | null {
  if (!soundsEnabled || soundsVolume <= 0.001) return null;
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Slightly softened white noise
    data[i] = (Math.random() * 2 - 1) * 0.9;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playFilteredNoise(
  ctx: AudioContext,
  opts: {
    freqStart: number;
    freqEnd?: number;
    q: number;
    duration: number;
    gain: number;
    delay?: number;
  }
) {
  const now = ctx.currentTime + (opts.delay ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.setValueAtTime(opts.q, now);
  filter.frequency.setValueAtTime(opts.freqStart, now);
  if (opts.freqEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, opts.freqEnd), now + opts.duration);
  }

  const gain = ctx.createGain();
  const peak = opts.gain * soundsVolume;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.003, opts.duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + opts.duration + 0.01);
}

function playSoftThock(
  ctx: AudioContext,
  opts: {
    freqStart: number;
    freqEnd: number;
    duration: number;
    gain: number;
    cutoff?: number;
    delay?: number;
  }
) {
  const now = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(opts.freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + opts.duration);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(opts.cutoff ?? 900, now);

  const gain = ctx.createGain();
  const peak = opts.gain * soundsVolume;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.003, opts.duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + opts.duration + 0.01);
}

/** Ultra-subtle tactile tick when moving focus (D-Pad / Stick) */
export function playNav() {
  const ctx = getContext();
  if (!ctx) return;
  playFilteredNoise(ctx, { freqStart: 2200, q: 3.5, duration: 0.014, gain: 0.05 });
  playSoftThock(ctx, { freqStart: 210, freqEnd: 110, duration: 0.02, gain: 0.06, cutoff: 700 });
}

/** Clean soft glass/wood tap on confirm / launch */
export function playConfirm() {
  const ctx = getContext();
  if (!ctx) return;
  playSoftThock(ctx, { freqStart: 260, freqEnd: 155, duration: 0.032, gain: 0.09, cutoff: 850 });
  playSoftThock(ctx, {
    freqStart: 880,
    freqEnd: 820,
    duration: 0.048,
    gain: 0.032,
    cutoff: 1300,
    delay: 0.006,
  });
}

/** Muted low tap on back / close */
export function playBack() {
  const ctx = getContext();
  if (!ctx) return;
  playSoftThock(ctx, { freqStart: 190, freqEnd: 112, duration: 0.036, gain: 0.08, cutoff: 600 });
  playFilteredNoise(ctx, { freqStart: 900, q: 2.5, duration: 0.014, gain: 0.028 });
}

/** Whisper-light horizontal air brush when switching tabs (L1/R1, LB/RB) */
export function playTab() {
  const ctx = getContext();
  if (!ctx) return;
  playFilteredNoise(ctx, {
    freqStart: 1100,
    freqEnd: 1950,
    q: 2.2,
    duration: 0.034,
    gain: 0.05,
  });
}

/** Quiet modern pulse when opening the Quick Menu */
export function playOverlayOpen() {
  const ctx = getContext();
  if (!ctx) return;
  playSoftThock(ctx, { freqStart: 145, freqEnd: 225, duration: 0.058, gain: 0.085, cutoff: 620 });
  playFilteredNoise(ctx, { freqStart: 1400, freqEnd: 2100, q: 2.6, duration: 0.032, gain: 0.032 });
}

/** Quiet reverse pulse when closing the Quick Menu */
export function playOverlayClose() {
  const ctx = getContext();
  if (!ctx) return;
  playSoftThock(ctx, { freqStart: 205, freqEnd: 128, duration: 0.048, gain: 0.075, cutoff: 540 });
}

/** Soft double dull thud on error or blocked action */
export function playError() {
  const ctx = getContext();
  if (!ctx) return;
  playSoftThock(ctx, { freqStart: 120, freqEnd: 82, duration: 0.032, gain: 0.1, cutoff: 420 });
  playSoftThock(ctx, {
    freqStart: 108,
    freqEnd: 74,
    duration: 0.038,
    gain: 0.095,
    cutoff: 380,
    delay: 0.062,
  });
}

/** Ultra-light mechanical-glass tick for typing on the virtual keyboard */
export function playKeyTap() {
  const ctx = getContext();
  if (!ctx) return;
  playFilteredNoise(ctx, { freqStart: 2850, q: 4.0, duration: 0.011, gain: 0.036 });
  playSoftThock(ctx, { freqStart: 380, freqEnd: 205, duration: 0.018, gain: 0.044, cutoff: 1100 });
}

/** Distinct two-note micro-switch so ON/OFF states are unmistakable by ear */
export function playToggle(on: boolean) {
  const ctx = getContext();
  if (!ctx) return;
  if (on) {
    playFilteredNoise(ctx, { freqStart: 2600, q: 3.8, duration: 0.01, gain: 0.028 });
    playSoftThock(ctx, { freqStart: 320, freqEnd: 360, duration: 0.024, gain: 0.065, cutoff: 950 });
    playSoftThock(ctx, {
      freqStart: 620,
      freqEnd: 670,
      duration: 0.042,
      gain: 0.042,
      cutoff: 1500,
      delay: 0.024,
    });
  } else {
    playFilteredNoise(ctx, { freqStart: 1150, q: 2.6, duration: 0.014, gain: 0.024 });
    playSoftThock(ctx, { freqStart: 460, freqEnd: 390, duration: 0.022, gain: 0.06, cutoff: 900 });
    playSoftThock(ctx, {
      freqStart: 230,
      freqEnd: 165,
      duration: 0.042,
      gain: 0.062,
      cutoff: 620,
      delay: 0.022,
    });
  }
}

/** Slightly deeper, ceremonial console pulse for launching or resuming an app */
export function playLaunch() {
  const ctx = getContext();
  if (!ctx) return;
  playSoftThock(ctx, { freqStart: 175, freqEnd: 92, duration: 0.078, gain: 0.105, cutoff: 540 });
  playSoftThock(ctx, {
    freqStart: 523.25,
    freqEnd: 659.25,
    duration: 0.115,
    gain: 0.038,
    cutoff: 1450,
    delay: 0.012,
  });
  playFilteredNoise(ctx, {
    freqStart: 1100,
    freqEnd: 2500,
    q: 2.0,
    duration: 0.062,
    gain: 0.032,
  });
}

/** Modern next-gen console boot signature (cinema / PS5 / Apple TV+ style) */
export function playStartupChime() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Layer A: Velvet sub-swell (98 Hz -> 130.81 Hz)
  {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(130.81, now + 0.18);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, now);

    const gain = ctx.createGain();
    const peak = 0.08 * soundsVolume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 1.5);
  }

  // Layer B: Soft air-bloom sweep
  playFilteredNoise(ctx, {
    freqStart: 520,
    freqEnd: 2300,
    q: 1.5,
    duration: 0.28,
    gain: 0.026,
    delay: 0.03,
  });

  // Layer C: Luminous Cadd9 detuned sine chord with opening lowpass filter
  const notes = [261.63, 392.0, 587.33, 659.25, 1046.5];
  const offsets = [0.07, 0.135, 0.205, 0.28, 0.365];
  const peaks = [0.038, 0.032, 0.026, 0.022, 0.013];

  notes.forEach((f, idx) => {
    const start = now + offsets[idx];
    const peak = peaks[idx] * soundsVolume;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(680, start);
    filter.frequency.exponentialRampToValueAtTime(2150, start + 0.45);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);

    filter.connect(gain);
    gain.connect(ctx.destination);

    [0.9987, 1.0013].forEach((detuneRatio) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * detuneRatio, start);
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  });
}
