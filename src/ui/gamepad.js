// Optional zero-overhead HTML5 Gamepad support (Xbox / PlayStation / Switch Pro / Steam Deck).
// Sleeps completely with 0% CPU until a controller fires 'gamepadconnected'.
// Maps D-Pad / Left Stick -> focus navigation, A -> activate, B -> cancel/close,
// X -> cycle combat speed (1x/2x/Turbo), Y -> hint or read-aloud.

const FOCUSABLE = 'button:not([disabled]):not([aria-disabled="true"]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function visibleFocusables(root) {
  const scope = root.querySelector('.modal') || root.querySelector('.overlay') || root;
  return [...scope.querySelectorAll(FOCUSABLE)].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
}

function moveFocus(root, dir) {
  const list = visibleFocusables(root);
  if (!list.length) return;
  const idx = list.indexOf(document.activeElement);
  const next = idx < 0 ? (dir > 0 ? 0 : list.length - 1) : (idx + dir + list.length) % list.length;
  list[next].focus();
}

export function bindGamepad(app) {
  if (typeof window === 'undefined' || !navigator.getGamepads) return () => {};
  let raf = 0;
  let lastNav = 0;
  const prevBtn = new Map();

  const pressedOnce = (idx, btn) => {
    const down = Boolean(btn?.pressed);
    const was = prevBtn.get(idx) || false;
    prevBtn.set(idx, down);
    return down && !was;
  };

  const poll = (ts) => {
    const pads = [...(navigator.getGamepads?.() || [])].filter(Boolean);
    if (!pads.length) {
      raf = 0;
      prevBtn.clear();
      return;
    }
    const pad = pads[0];
    const axX = pad.axes?.[0] || 0;
    const axY = pad.axes?.[1] || 0;
    const left = pad.buttons?.[14]?.pressed || axX < -0.55;
    const right = pad.buttons?.[15]?.pressed || axX > 0.55;
    const up = pad.buttons?.[12]?.pressed || axY < -0.55;
    const down = pad.buttons?.[13]?.pressed || axY > 0.55;

    if ((left || right || up || down) && ts - lastNav > 180) {
      lastNav = ts;
      moveFocus(app.root, (right || down) ? 1 : -1);
    }

    // A (0): activate focused button / control
    if (pressedOnce(0, pad.buttons?.[0])) {
      const el = document.activeElement;
      if (el && app.root.contains(el) && typeof el.click === 'function') el.click();
      else moveFocus(app.root, 1);
    }
    // B (1): close modal or put held book back on cart
    if (pressedOnce(1, pad.buttons?.[1])) {
      if (app.ui.modal) { app.closeModal(); }
      else if (app.ui.held) { app.ui.held = null; app.render(); }
    }
    // X (2): cycle animation speed (1x / 2x / Turbo) during defense scenes
    if (pressedOnce(2, pad.buttons?.[2])) {
      const speedBtn = app.root.querySelector('[data-key="toggle-speed"]');
      if (speedBtn) speedBtn.click();
    }
    // Y (3): trigger Hint on shelving screens, or Read Aloud otherwise
    if (pressedOnce(3, pad.buttons?.[3])) {
      const hintBtn = app.root.querySelector('[data-key="hint"]');
      const speakBtn = app.root.querySelector('[data-key="speak"]');
      if (hintBtn && !hintBtn.disabled) hintBtn.click();
      else if (speakBtn) speakBtn.click();
    }

    raf = requestAnimationFrame(poll);
  };

  const wake = () => { if (!raf) raf = requestAnimationFrame(poll); };
  window.addEventListener('gamepadconnected', wake);
  // Also wake immediately if a controller was already connected before page load
  try {
    if ([...(navigator.getGamepads?.() || [])].some(Boolean)) wake();
  } catch { /* ignore */ }

  return () => {
    window.removeEventListener('gamepadconnected', wake);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
}
