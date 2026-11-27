// audio.js — all sound is synthesized with WebAudio; no audio files.
// Every effect is a tiny oscillator/noise recipe so the game stays
// fully offline and dependency-free.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() { ensureCtx(); }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

// A short pitched blip with a pitch slide — the building block of
// gobbles, chirps and stings.
function blip(freqFrom, freqTo, dur, type, gain) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + dur);
  g.gain.setValueAtTime(gain || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered noise burst — thuds, feather puffs, dash whooshes.
function noiseBurst(dur, cutoff, gain) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filt = ac.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = cutoff || 900;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filt).connect(g).connect(ac.destination);
  src.start(t);
}

export function playGobble() {
  // Two-note "gob-ble": a quick low honk pair.
  blip(320, 180, 0.09, 'square', 0.10);
  setTimeout(() => blip(280, 140, 0.12, 'square', 0.10), 70);
}

export function playChirp() {
  blip(880, 1320, 0.10, 'sine', 0.12);
  setTimeout(() => blip(1180, 1560, 0.08, 'sine', 0.08), 60);
}

export function playGolden() {
  // Little rising arpeggio for the rare golden feather.
  [660, 880, 1108, 1318].forEach((f, i) =>
    setTimeout(() => blip(f, f, 0.14, 'triangle', 0.11), i * 70));
}

export function playThud() {
  noiseBurst(0.18, 420, 0.30);
  blip(140, 55, 0.18, 'sine', 0.22);
}

export function playDash() { noiseBurst(0.22, 2400, 0.14); }

export function playSting() {
  // Danger sting: dissonant low pair when the farmer closes in.
  blip(196, 185, 0.35, 'sawtooth', 0.10);
  blip(207, 196, 0.35, 'sawtooth', 0.10);
}

export function playFanfare() {
  // Win fanfare: warm major arpeggio, autumn-gold and proud.
  [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => blip(f, f, 0.28, 'triangle', 0.13), i * 110));
}

export function playCaught() {
  [392, 330, 262, 196].forEach((f, i) =>
    setTimeout(() => blip(f, f * 0.94, 0.26, 'sawtooth', 0.09), i * 150));
}
