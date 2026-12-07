// Original sound cues synthesized in the browser with Web Audio: no files,
// nothing to license. Muted by default; every cue also has on-screen text.

let ctx = null;
let enabled = false;

export function setSound(on) {
  enabled = Boolean(on);
  if (enabled && !ctx) {
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      ctx = AC ? new AC() : null;
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function noiseBurst(duration, freq, q, gain) {
  const n = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

function tone(freq, duration, gain, type = 'sine', when = 0) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = ctx.currentTime + when;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + duration + 0.05);
}

const CUES = {
  page: () => noiseBurst(0.22, 2400, 0.8, 0.25),
  click: () => { tone(180, 0.08, 0.25, 'triangle'); noiseBurst(0.05, 900, 2, 0.2); },
  chime: () => { tone(880, 0.6, 0.12); tone(1320, 0.7, 0.08, 'sine', 0.08); tone(1760, 0.8, 0.05, 'sine', 0.16); },
  thunk: () => { tone(90, 0.25, 0.4, 'sine'); noiseBurst(0.08, 400, 1, 0.3); },
  soft: () => tone(330, 0.15, 0.08, 'triangle'),
  clink: () => { tone(1480, 0.18, 0.09, 'triangle'); tone(2220, 0.25, 0.05, 'sine', 0.03); },
  hit: () => { tone(120, 0.2, 0.3, 'square'); noiseBurst(0.12, 700, 1.2, 0.25); },
  // Two slow two-tone pulses (well under 3 per second), quiet.
  alarm: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 520 : 690, 0.38, 0.07, 'sawtooth', i * 0.45); },
};

export function play(name) {
  if (!enabled || !ctx) return;
  try { CUES[name]?.(); } catch { /* audio is optional */ }
}
