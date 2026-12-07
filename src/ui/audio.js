// Original storybook soundscape synthesized live in the browser with Web Audio:
// zero audio files, zero network requests, muted by default, and every cue has
// on-screen visual/text feedback.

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

function noiseBurst(duration, freq, q, gain, { endFreq = null, when = 0 } = {}) {
  const n = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  const t = ctx.currentTime + when;
  f.frequency.setValueAtTime(freq, t);
  if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, duration * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
  src.stop(t + duration + 0.04);
}

function tone(freq, duration, gain, type = 'sine', when = 0, { slideTo = null } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  const t = ctx.currentTime + when;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + duration + 0.05);
}

/** Warm storybook celesta/harp note with a soft octave harmonic shimmer. */
function bell(freq, duration, gain, when = 0) {
  tone(freq, duration, gain, 'sine', when);
  tone(freq * 2, duration * 0.55, gain * 0.28, 'triangle', when);
}

const CUES = {
  // Paper rustle when lifting a book or turning a story page
  page: () => {
    noiseBurst(0.22, 2300, 0.9, 0.22, { endFreq: 1650 });
  },
  // Warm wooden library shelf slide + crisp book tap
  bookSlide: () => {
    noiseBurst(0.14, 780, 1.4, 0.24, { endFreq: 420 });
    tone(165, 0.09, 0.22, 'triangle', 0.05, { slideTo: 118 });
  },
  // Crisp tactile click / placement tap
  click: () => {
    tone(210, 0.08, 0.22, 'triangle', 0, { slideTo: 145 });
    noiseBurst(0.06, 980, 1.8, 0.18);
  },
  // Soft woody feedback nudge
  soft: () => {
    tone(310, 0.16, 0.08, 'triangle', 0, { slideTo: 265 });
  },
  // Shimmering celesta/harp snap when a book binds a Stacksmith part or a shield parries
  clink: () => {
    bell(1046.5, 0.26, 0.085, 0);
    bell(1318.5, 0.34, 0.075, 0.045);
    bell(1568.0, 0.42, 0.055, 0.095);
  },
  harp: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, 0.42, 0.065, i * 0.055));
  },
  // Warm rising Ghibli-style arpeggio for completed shelves & Power Moves
  chime: () => {
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => bell(f, 0.65, 0.075 - i * 0.008, i * 0.07));
  },
  // Mystical golden glissando when the 3 books awaken the rug sigil
  reveal: () => {
    [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, i) => bell(f, 0.72, 0.062, i * 0.068));
  },
  // Sweeping rushing wind + fluttering pages for Chaos's vortex
  whoosh: () => {
    noiseBurst(0.55, 420, 1.2, 0.24, { endFreq: 2100 });
    noiseBurst(0.35, 1950, 0.85, 0.16, { endFreq: 800, when: 0.2 });
    tone(140, 0.42, 0.12, 'sine', 0, { slideTo: 230 });
  },
  // Heavy resonant melee slam impact
  thunk: () => {
    tone(112, 0.24, 0.38, 'sine', 0, { slideTo: 54 });
    noiseBurst(0.11, 460, 1.1, 0.28, { endFreq: 220 });
  },
  // Sharp rattle when Chaos knocks parts loose
  hit: () => {
    tone(140, 0.22, 0.26, 'square', 0, { slideTo: 82 });
    noiseBurst(0.14, 760, 1.2, 0.24);
  },
  // Two slow two-tone pulses (well under 3 per second), gentle volume
  alarm: () => {
    for (let i = 0; i < 4; i++) tone(i % 2 ? 520 : 690, 0.38, 0.065, 'sawtooth', i * 0.45);
  },
  // Bright triumphant victory chord when Dog-Ear or Chaos unravels
  fanfare: () => {
    bell(392.0, 0.52, 0.07, 0);
    bell(523.25, 0.56, 0.08, 0.11);
    bell(659.25, 0.62, 0.08, 0.22);
    bell(783.99, 0.92, 0.09, 0.34);
    bell(1046.5, 0.96, 0.07, 0.36);
  },
  // Heavy book-automaton hardwood/hardcover stomp landing
  stomp: () => {
    tone(88, 0.2, 0.34, 'sine', 0, { slideTo: 42 });
    noiseBurst(0.09, 340, 1.3, 0.24, { endFreq: 150 });
  },
  // Agile paper-wing flutter & fluttering parchment dash
  flutter: () => {
    noiseBurst(0.16, 1750, 1.0, 0.18, { endFreq: 2600 });
    noiseBurst(0.14, 2200, 1.1, 0.14, { endFreq: 1200, when: 0.08 });
  },
  // Precision antique-brass clasp/bookmark snap
  snap: () => {
    tone(620, 0.07, 0.16, 'triangle', 0, { slideTo: 940 });
    noiseBurst(0.05, 2900, 2.2, 0.16);
  },
  // Muted leather-and-brass guard brace clack
  brace: () => {
    tone(260, 0.09, 0.15, 'triangle', 0, { slideTo: 195 });
    noiseBurst(0.06, 860, 1.6, 0.14);
  },
  // Dramatic Phase II escalation swell when Dog-Ear rattles or Chaos enters Midnight Vortex
  phase2: () => {
    noiseBurst(0.68, 360, 1.1, 0.26, { endFreq: 2400 });
    [220, 261.63, 329.63, 415.3, 523.25].forEach((f, i) => tone(f, 0.56, 0.072, 'triangle', i * 0.065));
    tone(110, 0.52, 0.2, 'sawtooth', 0.05, { slideTo: 146.83 });
  },
  // Warm golden morning harp chord at 6:45 AM Sunrise
  sunrise: () => {
    [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, 1.15, 0.062, i * 0.095));
  },
};

export function play(name) {
  if (!enabled || !ctx) return;
  try { CUES[name]?.(); } catch { /* audio is optional */ }
}
