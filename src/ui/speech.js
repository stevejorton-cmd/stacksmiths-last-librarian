// Offline Read-Aloud helper powered by the browser's built-in Web Speech API.
// Zero network requests; silently no-ops when unsupported. Off by default.

export function canSpeak() {
  return Boolean(typeof globalThis !== 'undefined' && globalThis.speechSynthesis && typeof globalThis.SpeechSynthesisUtterance === 'function');
}

export function isSpeaking() {
  if (!canSpeak()) return false;
  try {
    return Boolean(globalThis.speechSynthesis.speaking || globalThis.speechSynthesis.pending);
  } catch {
    return false;
  }
}

export function stopSpeech() {
  if (!canSpeak()) return;
  try {
    globalThis.speechSynthesis.cancel();
  } catch { /* ignore */ }
}

export function speakText(text, { onEnd } = {}) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!canSpeak() || !clean) {
    onEnd?.();
    return false;
  }
  try {
    globalThis.speechSynthesis.cancel();
    const u = new globalThis.SpeechSynthesisUtterance(clean);
    u.rate = 0.96;
    u.pitch = 1.02;
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    globalThis.speechSynthesis.speak(u);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

/** Collect the natural spoken text for whatever screen or overlay is currently active. */
export function extractPageSpeech(root) {
  if (!root) return '';
  const modal = root.querySelector('.modal');
  if (modal) {
    const bits = [...modal.querySelectorAll('h2, p')].slice(0, 4).map((el) => el.innerText.trim()).filter(Boolean);
    return bits.join('. ');
  }
  const overlay = root.querySelector('.overlay-card');
  if (overlay) {
    const bits = [...overlay.querySelectorAll('h2, p, .blueprint-sheet, .vale-note, .thought')].map((el) => el.innerText.trim()).filter(Boolean);
    return bits.join('. ');
  }
  const main = root.querySelector('#main');
  if (!main) return '';
  const bits = [];
  const selectors = [
    '.panel h2', '.panel p', '.panel .door-note', '.panel .thought',
    '.section-title', '.coach', '.vale-card', '.torn-page',
    '.repair-alert', '.forecast-box', '.stage-log', '.outcome h2', '.outcome p',
    '.feedback',
  ];
  const seen = new Set();
  for (const sel of selectors) {
    for (const el of main.querySelectorAll(sel)) {
      if (el.closest('[inert]')) continue;
      const t = el.innerText.replace(/\s+/g, ' ').trim();
      if (t && !seen.has(t)) {
        seen.add(t);
        bits.push(t);
      }
    }
  }
  return bits.join('. ');
}
