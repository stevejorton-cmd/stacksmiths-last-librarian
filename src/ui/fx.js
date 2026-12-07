// Full multi-limb choreographed Studio Ghibli gouache combat, entrance cutscene,
// and reading-alcove VFX engine. Animates articulated bot/foe bones (arms, legs,
// heads, wings, swirl layers) with full-hall melee contact, dynamic camera focus,
// hit-stop flashes, comic speed-lines, floor dust puffs, real-time part pop-offs,
// and painted WebP props. Automatically bypassed under Reduce Motion; every
// animation cleans up its own nodes and cancels safely on exit.

import { sprite, spineSpriteFor } from './sprites.js';
import { renderChaos } from './foesvg.js';
import { ATTACK_BY_ID, CORE_BY_ID } from '../data/automaton.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Per-form kinetic profiles so heavy tomes stomp, gliders/hoppers soar, and precision frames whip cleanly. */
export function combatKineticProfile(frameId) {
  if (frameId === 'dictionary-golem' || frameId === 'folio-tortoise' || frameId === 'bookend-beetle') {
    return {
      archetype: 'heavy',
      coilX: -24, coilMs: 155, arcY: -36, hopCount: 2, rushMs: 420, retMs: 360,
      tiltPeak: 19, scalePeak: 1.18, ghostTimes: [0.22, 0.48, 0.74],
      camScale: 1.088, hitstopMs: 112, knockPx: 36, heavySlash: true, idleTempoMs: 320,
    };
  }
  if (frameId === 'atlas-glider' || frameId === 'popup-hopper' || frameId === 'bookworm-runner' || frameId === 'pocket-reader') {
    return {
      archetype: 'agile',
      coilX: -16, coilMs: 115, arcY: -66, hopCount: 1, rushMs: 330, retMs: 300,
      tiltPeak: 24, scalePeak: 1.13, ghostTimes: [0.16, 0.36, 0.56, 0.76],
      camScale: 1.062, hitstopMs: 84, knockPx: 28, heavySlash: false, idleTempoMs: 230,
    };
  }
  return {
    archetype: 'precision',
    coilX: -20, coilMs: 135, arcY: -46, hopCount: 1, rushMs: 370, retMs: 330,
    tiltPeak: 17, scalePeak: 1.15, ghostTimes: [0.18, 0.44, 0.70],
    camScale: 1.074, hitstopMs: 96, knockPx: 32, heavySlash: false, idleTempoMs: 270,
  };
}

/** 5 calibrated face-off starting stances (Rule #6: never repeats back-to-back via Fisher-Yates shuffle bag). */
export const STANCE_POOL = ['ready', 'crouch', 'guard', 'poise', 'flare'];

const _stanceBags = new Map();
const _stanceLast = new Map();

export function resetStanceBags() {
  _stanceBags.clear();
  _stanceLast.clear();
}

export function pickBattleStartingPose(unitId, pool = STANCE_POOL, rng = Math.random) {
  if (!pool?.length) return 'ready';
  if (pool.length === 1) return pool[0];
  let bag = _stanceBags.get(unitId);
  if (!bag || !bag.length) {
    bag = [...pool];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const prev = _stanceLast.get(unitId);
    if (prev && bag.length > 1 && bag[bag.length - 1] === prev) {
      const swap = Math.floor(rng() * (bag.length - 1));
      [bag[bag.length - 1], bag[swap]] = [bag[swap], bag[bag.length - 1]];
    }
    _stanceBags.set(unitId, bag);
  }
  const chosen = bag.pop();
  _stanceLast.set(unitId, chosen);
  return chosen;
}

/**
 * Universal Facing Registry (Rule #4).
 * Stacksmith arena layout: hero stands on the LEFT facing RIGHT ('right'),
 * foe stands on the RIGHT facing LEFT ('left'). Any asset whose raw art faces
 * the opposite way is registered once here; --sprite-face is always computed.
 */
const LEFT_FACING_FIGHTERS = new Set(['dogear', 'chaos', 'foe-dogear', 'foe-chaos']);

export function fighterNaturalFacing(id) {
  if (!id) return 'right';
  const key = String(id).toLowerCase();
  return LEFT_FACING_FIGHTERS.has(key) ? 'left' : 'right';
}

export function duelFaceScaleFor(id, side = 'bot') {
  const nat = fighterNaturalFacing(id);
  const want = side === 'foe' ? 'left' : 'right';
  return nat === want ? 1 : -1;
}

export function applyDuelSpriteFacing(wrapEl, id, side = 'bot') {
  if (!wrapEl) return 1;
  const fScale = duelFaceScaleFor(id, side);
  const nextVal = String(fScale);
  const flipped = wrapEl.dataset.spriteFace !== nextVal;
  if (flipped) wrapEl.style.transition = 'none';
  wrapEl.style.setProperty('--sprite-face', nextVal);
  wrapEl.dataset.spriteFace = nextVal;
  if (flipped) {
    void wrapEl.offsetWidth;
    wrapEl.style.transition = '';
  }
  return fScale;
}

/**
 * Runtime Ground Contact Calibrator (Section 5.3).
 * Measures each fighter's actual rendered foot geometry inside its .fighter-slot
 * and locks the two-tier Contact AO floor shadow (z-index: 3) + foreground rug
 * grip wrap (z-index: 5) directly to the measured foot centroid & span.
 */
export function syncArenaGroundContact(root) {
  if (!root) return;
  const stage = root.querySelector('.stage');
  if (!stage) return;
  const sides = [
    {
      slot: stage.querySelector('.bot-stage .fighter-slot'),
      wrap: stage.querySelector('.bot-wrap'),
      shadow: stage.querySelector('.bot-shadow-floor'),
      grip: stage.querySelector('.bot-grip'),
      footSel: '.bot-legs-layer, .bot-body-rig',
    },
    {
      slot: stage.querySelector('.foe-stage .fighter-slot'),
      wrap: stage.querySelector('.foe-wrap'),
      shadow: stage.querySelector('.foe-shadow-floor'),
      grip: stage.querySelector('.foe-grip'),
      footSel: '.foe-leg-l, .foe-leg-r, .chaos-tip, .foe-defeated',
    },
  ];
  for (const cfg of sides) {
    if (!cfg.slot || !cfg.wrap || cfg.wrap.classList.contains('is-kinetic-move')) continue;
    const slotRect = cfg.slot.getBoundingClientRect();
    const svg = cfg.wrap.querySelector('svg');
    if (!svg || slotRect.width < 20 || slotRect.height < 20) continue;
    const svgRect = svg.getBoundingClientRect();
    if (svgRect.width < 10 || svgRect.height < 10) continue;
    const footEls = [...svg.querySelectorAll(cfg.footSel)].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 2 && r.height > 2;
    });
    let minX = svgRect.left + svgRect.width * 0.24;
    let maxX = svgRect.right - svgRect.width * 0.24;
    if (footEls.length) {
      minX = Math.min(...footEls.map((el) => el.getBoundingClientRect().left));
      maxX = Math.max(...footEls.map((el) => el.getBoundingClientRect().right));
    }
    const footCenterX = (minX + maxX) * 0.5 - slotRect.left;
    const footSpan = Math.max(svgRect.width * 0.36, maxX - minX);
    if (cfg.shadow) {
      const shadowW = Math.min(slotRect.width * 0.62, Math.max(82, footSpan * 1.38));
      cfg.shadow.style.width = `${shadowW.toFixed(1)}px`;
      cfg.shadow.style.left = `${(footCenterX - shadowW * 0.5).toFixed(1)}px`;
    }
    if (cfg.grip) {
      const gripW = Math.min(slotRect.width * 0.68, Math.max(94, footSpan * 1.52));
      cfg.grip.style.width = `${gripW.toFixed(1)}px`;
      cfg.grip.style.left = `${(footCenterX - gripW * 0.5).toFixed(1)}px`;
    }
  }
}

/**
 * Foot-Locked 3-Frame Ping-Pong In-Spot Idle Loop (0 -> 1 -> 2 -> 1) on BOTH fighters (Rule #8).
 * Tempo adapts to archetype weight class; pauses automatically during moves/hitstop and
 * early-returns cleanly under Reduced Motion or Turbo speed.
 */
const _spotLoops = { bot: null, foe: null };
const BUSY_WRAP_CLASSES = ['is-kinetic-move', 'is-spot-coil', 'is-spot-brace', 'is-foot-settle'];

export function stopDuelSpotIdleLoop(side = 'all') {
  for (const s of (side === 'all' ? ['bot', 'foe'] : [side])) {
    if (_spotLoops[s]) {
      clearInterval(_spotLoops[s]);
      _spotLoops[s] = null;
    }
  }
}

export function startDuelSpotIdleLoop(root, { frameId = null, fightNum = 1, disabled = false } = {}) {
  stopDuelSpotIdleLoop('all');
  if (disabled || !root) return;
  const stage = root.querySelector('.stage');
  if (!stage) return;
  const prof = combatKineticProfile(frameId);
  const seq = [0, 1, 2, 1];
  const entries = [
    { key: 'bot', stageEl: stage.querySelector('.bot-stage'), wrapEl: stage.querySelector('.bot-wrap'), tempoMs: prof.idleTempoMs || 270 },
    { key: 'foe', stageEl: stage.querySelector('.foe-stage'), wrapEl: stage.querySelector('.foe-wrap'), tempoMs: Number(fightNum) === 2 ? 250 : 295 },
  ];
  for (const e of entries) {
    if (!e.stageEl || !e.wrapEl) continue;
    let idx = 0;
    e.stageEl.dataset.idleFrame = '0';
    _spotLoops[e.key] = setInterval(() => {
      if (!e.stageEl.isConnected || !stage.isConnected) {
        stopDuelSpotIdleLoop(e.key);
        return;
      }
      const fightEl = stage.closest('.fight');
      if (fightEl?.classList.contains('is-animating') || stage.classList.contains('is-hitstop')) return;
      if (BUSY_WRAP_CLASSES.some((c) => e.wrapEl.classList.contains(c))) return;
      idx = (idx + 1) % seq.length;
      e.stageEl.dataset.idleFrame = String(seq[idx]);
    }, e.tempoMs);
  }
}

function miniBookHTML(book, color = '#7a2e2e') {
  const url = spineSpriteFor(book || { color });
  return `<div class="vfx-book"><img src="${url}" alt="" draggable="false"></div>`;
}

function spawnCallout(layer, x, y, text, tone = 'hit') {
  const el = document.createElement('div');
  el.className = `vfx-callout vfx-${tone}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.42) rotate(-9deg)', opacity: 0 },
    { transform: 'translate(-50%, -76%) scale(1.25) rotate(3deg)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, -102%) scale(1) rotate(-1deg)', opacity: 1, offset: 0.76 },
    { transform: 'translate(-50%, -138%) scale(.88) rotate(2deg)', opacity: 0 },
  ], { duration: 1220, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), 1260);
  return el;
}

function spawnStarburst(layer, x, y, color = '#ffe082', size = 88) {
  const el = document.createElement('div');
  el.className = 'vfx-burst';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.innerHTML = `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><polygon points="50,2 60,34 94,18 72,46 98,64 64,66 72,98 48,74 22,94 34,62 2,54 32,42 16,12 44,32" fill="${color}" stroke="#241a11" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="18" fill="#fffdf4"/></svg>`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.2) rotate(-25deg)', opacity: 1 },
    { transform: 'translate(-50%, -50%) scale(1.24) rotate(12deg)', opacity: 1, offset: 0.34 },
    { transform: 'translate(-50%, -50%) scale(1.48) rotate(34deg)', opacity: 0 },
  ], { duration: 540, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 580);
  return el;
}

function spawnShockwave(layer, x, y, color = '#ffe082', size = 94) {
  const el = document.createElement('div');
  el.className = 'vfx-shock';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderColor = color;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.18)', opacity: 0.96 },
    { transform: 'translate(-50%, -50%) scale(1.88)', opacity: 0 },
  ], { duration: 580, easing: 'cubic-bezier(.16,.84,.44,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), 620);
  return el;
}

/** Crisp studio hit-stop impact flash (brief luminous punch at point of contact). */
function spawnHitStopFlash(layer, x, y, color = '#fff7d4') {
  const el = document.createElement('div');
  el.className = 'vfx-hit-flash';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.background = `radial-gradient(circle, #ffffff 0%, ${color} 42%, rgba(255,224,130,0) 74%)`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.35)', opacity: 0.98 },
    { transform: 'translate(-50%, -50%) scale(1.45)', opacity: 0.95, offset: 0.38 },
    { transform: 'translate(-50%, -50%) scale(1.8)', opacity: 0 },
  ], { duration: 220, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 250);
  return el;
}

/** Dramatic storybook radial comic speed-lines around arena perimeter. */
function spawnSpeedLines(layer, dur = 480, color = 'rgba(255,232,165,.42)') {
  const el = document.createElement('div');
  el.className = 'vfx-speedlines';
  const w = layer.clientWidth || 900;
  const h = layer.clientHeight || 280;
  const cx = w / 2;
  const cy = h / 2;
  const rays = [];
  for (let i = 0; i < 20; i++) {
    const a = (Math.PI * 2 * i) / 20 + (i % 2 ? 0.04 : -0.04);
    const r1 = Math.max(w, h) * (0.28 + (i % 3) * 0.05);
    const r2 = Math.max(w, h) * 0.65;
    rays.push(`<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${color}" stroke-width="${i % 2 ? 3 : 5}" stroke-linecap="round"/>`);
  }
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${rays.join('')}</svg>`;
  layer.appendChild(el);
  el.animate([
    { opacity: 0, transform: 'scale(1.06)' },
    { opacity: 0.95, transform: 'scale(1)', offset: 0.18 },
    { opacity: 0.78, transform: 'scale(.98)', offset: 0.72 },
    { opacity: 0, transform: 'scale(1.04)' },
  ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), dur + 40);
  return el;
}

/** Theatrical spotlight dimming backdrop behind fighters during Power Moves / cutscenes. */
function spawnSuperDim(container, dur = 1100, alpha = 0.52) {
  if (!container) return { el: null, remove: () => {} };
  const el = document.createElement('div');
  el.className = 'vfx-super-dim';
  container.appendChild(el);
  el.animate([
    { opacity: 0, easing: 'ease-out' },
    { opacity: alpha, offset: 0.16, easing: 'linear' },
    { opacity: alpha, offset: 0.82, easing: 'ease-in' },
    { opacity: 0 },
  ], { duration: dur, easing: 'linear', fill: 'forwards' });
  const t = setTimeout(() => el.remove(), dur + 50);
  return { el, remove: () => { clearTimeout(t); el.remove(); } };
}

/** Warm gouache floor dust clouds kicked up by footsteps, sprints, landings, and stumbles. */
function spawnDustPuff(layer, x, floorY, dir = -1, count = 3) {
  const created = [];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'vfx-dust';
    const sz = 14 + Math.random() * 14;
    p.style.width = `${sz.toFixed(0)}px`;
    p.style.height = `${sz.toFixed(0)}px`;
    p.style.left = `${(x + (Math.random() - 0.5) * 20).toFixed(1)}px`;
    p.style.top = `${(floorY - 2 + (Math.random() - 0.5) * 6).toFixed(1)}px`;
    layer.appendChild(p);
    created.push(p);
    const dx = dir * (18 + Math.random() * 34) + (Math.random() - 0.5) * 14;
    const dy = -(10 + Math.random() * 20);
    p.animate([
      { transform: 'translate(-50%, -50%) scale(.35)', opacity: 0.88, easing: 'ease-out' },
      { transform: `translate(calc(-50% + ${(dx * 0.6).toFixed(1)}px), calc(-50% + ${(dy * 0.7).toFixed(1)}px)) scale(1.15)`, opacity: 0.65, offset: 0.55, easing: 'ease-out' },
      { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(1.55)`, opacity: 0 },
    ], { duration: 480 + i * 55, easing: 'linear', fill: 'forwards' });
    setTimeout(() => p.remove(), 560 + i * 55);
  }
  return created;
}

/** Subtle GPU camera zoom & pan on .stage-arena toward an impact focal point (frame-accurate linear outer timeline). */
function cameraFocus(arena, tx = 0, zoom = 1.058, dur = 820, peak = 0.48) {
  if (!arena) return null;
  const holdEnd = Math.min(0.84, peak + 0.2);
  return arena.animate([
    { transform: 'translate(0, 0) scale(1)', easing: 'cubic-bezier(.22,.8,.36,1)' },
    { transform: `translate(${tx.toFixed(1)}px, -5px) scale(${zoom})`, offset: peak, easing: 'linear' },
    { transform: `translate(${(tx * 0.85).toFixed(1)}px, -4px) scale(${(1 + (zoom - 1) * 0.85).toFixed(3)})`, offset: holdEnd, easing: 'ease-in-out' },
    { transform: 'translate(0, 0) scale(1)' },
  ], { duration: dur, easing: 'linear' });
}

/** Helper to set/clear semantic 4-stage combat pose state on a fighter's stage column. */
function setCombatPose(wrapEl, pose = '') {
  const stageEl = wrapEl?.closest?.('.bot-stage, .foe-stage');
  if (!stageEl) return;
  if (pose) stageEl.dataset.combatPose = pose;
  else delete stageEl.dataset.combatPose;
}

/** Color-tinted fighter silhouette afterimage ghost trailing lunges, dodges, and Power Moves. */
function spawnDuelAfterimage(layer, arenaRect, baseRect, sourceWrap, { dx = 0, dy = 0, rot = 0, sx = 1, sy = 1, face = 1, tint = 'gold' } = {}) {
  if (!layer || !sourceWrap || !baseRect) return null;
  const svg = sourceWrap.querySelector('svg');
  if (!svg) return null;
  const clone = svg.cloneNode(true);
  clone.removeAttribute('id');
  for (const el of clone.querySelectorAll('[id]')) el.removeAttribute('id');
  for (const el of clone.querySelectorAll('.eye-lid, .bot-shadow, .foe-shadow, .conjure-sigil')) el.remove();
  const host = document.createElement('div');
  host.className = `vfx-afterimage is-${tint}`;
  host.style.left = `${(baseRect.left - arenaRect.left).toFixed(1)}px`;
  host.style.top = `${(baseRect.top - arenaRect.top).toFixed(1)}px`;
  host.style.width = `${baseRect.width.toFixed(1)}px`;
  host.style.height = `${baseRect.height.toFixed(1)}px`;
  host.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scaleX(${(sx * face).toFixed(3)}) scaleY(${sy.toFixed(3)})`;
  host.appendChild(clone);
  layer.appendChild(host);
  setTimeout(() => host.remove(), 380);
  return host;
}

/** 3-layer glowing crescent slash arc (outer glow + mid hue + white-hot core). */
function spawnSlashArc(layer, x, y, { flip = false, style = 'gold', heavy = false } = {}) {
  if (!layer) return null;
  const palettes = {
    gold: ['#ffffff', '#ffe98a', '#ff9a2e'],
    crimson: ['#fff2f0', '#ff786e', '#d91f2a'],
    teal: ['#ffffff', '#9ff0c0', '#1d8a64'],
    power: ['#ffffff', '#ffe484', '#d48b1c'],
  };
  const [cCore, cMid, cOuter] = palettes[style] || palettes.gold;
  const size = heavy ? 174 : 142;
  const el = document.createElement('div');
  el.className = `vfx-slash-arc ${heavy ? 'is-heavy' : ''}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  const sx = flip ? -1 : 1;
  el.innerHTML = `<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">
    <g transform="translate(100 100) scale(${sx} 1) translate(-100 -100)">
      <path d="M 32 156 Q 16 52 154 22 Q 82 72 64 166 Z" fill="${cOuter}" opacity=".78"/>
      <path d="M 40 150 Q 30 62 156 28 Q 92 78 72 158 Z" fill="${cMid}"/>
      <path d="M 48 142 Q 44 74 150 34 Q 100 82 80 148 Z" fill="${cCore}"/>
    </g></svg>`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.42) rotate(-26deg)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.16) rotate(4deg)', opacity: 1, offset: 0.34 },
    { transform: 'translate(-50%, -50%) scale(1.28) rotate(14deg)', opacity: 0 },
  ], { duration: 340, easing: 'cubic-bezier(.16,.84,.32,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), 380);
  return el;
}

/** True impact hit-stop freeze with live --sprite-face reading and damped per-frame micro-vibration. */
async function triggerHitstop(stage, targetEl, ms = 90, { heavy = false, isPower = false } = {}) {
  if (!stage || ms < 24 || typeof requestAnimationFrame !== 'function') {
    await wait(ms);
    return;
  }
  stage.classList.add('is-hitstop');
  setCombatPose(targetEl, 'hurt');
  const prev = targetEl?.style.transform || '';
  const liveFace = () => Number(targetEl?.dataset.spriteFace || 1);
  const amp = isPower ? 9.5 : heavy ? 7.5 : 5;
  try {
    await new Promise((resolve) => {
      let t0 = 0;
      let step = 0;
      const tick = (ts) => {
        if (!t0) t0 = ts;
        const elapsed = ts - t0;
        if (elapsed >= ms) { resolve(); return; }
        step += 1;
        const decay = 1 - (elapsed / ms) * 0.38;
        const jx = (step % 2 === 0 ? 1 : -1) * amp * decay;
        const jy = ((step % 3) - 1) * 0.42 * amp * decay;
        if (targetEl) targetEl.style.transform = `translate(${jx.toFixed(1)}px, ${jy.toFixed(1)}px) scaleX(${liveFace()})`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  } finally {
    if (targetEl) targetEl.style.transform = prev;
    setCombatPose(targetEl, '');
    stage.classList.remove('is-hitstop');
  }
}

/** Weighted landing foot-settle micro-compression pivoting strictly on planted floor feet. */
function triggerFootSettle(wrapEl, layer, x, floorY, dir = -1, root = null) {
  if (!wrapEl) return;
  wrapEl.classList.remove('is-foot-settle');
  void wrapEl.offsetWidth;
  wrapEl.classList.add('is-foot-settle');
  if (layer) spawnDustPuff(layer, x, floorY, dir, 2);
  if (root) syncArenaGroundContact(root);
  setTimeout(() => wrapEl.classList.remove('is-foot-settle'), 220);
}

/** Paired pre-strike beat: attacker coils into the rug while defender plants into a guard brace. */
async function playPreStrikeTell(attackerEl, defenderEl, layer, x, floorY, dir = -1, speedMult = 1) {
  if (!attackerEl) return () => {};
  setCombatPose(attackerEl, 'windup');
  attackerEl.classList.remove('is-spot-coil', 'is-spot-brace');
  void attackerEl.offsetWidth;
  attackerEl.classList.add('is-spot-coil');
  if (layer) spawnDustPuff(layer, x, floorY, dir, 4);
  if (defenderEl) {
    setCombatPose(defenderEl, 'guard');
    defenderEl.classList.remove('is-spot-coil', 'is-spot-brace');
    void defenderEl.offsetWidth;
    defenderEl.classList.add('is-spot-brace');
  }
  await wait(Math.max(55, Math.round(165 * speedMult)));
  return () => {
    attackerEl.classList.remove('is-spot-coil', 'is-spot-brace');
    if (defenderEl) {
      defenderEl.classList.remove('is-spot-coil', 'is-spot-brace');
      setCombatPose(defenderEl, '');
    }
  };
}

/**
 * Floor-shadow-tracked kinetic lunge/coil/retreat arc with live --sprite-face reading,
 * mid-air pose swap (onMidPose at u >= 0.48), foreground grip lift, afterimages, and camera tracking.
 */
async function animateTrackedArc(wrapEl, shadowEl, arena, layer, arenaRect, {
  fromX = 0, toX = 140, arcY = -44, hopCount = 1, durationMs = 360,
  tiltPeak = 18, scalePeak = 1.14, ghostTint = 'gold', ghostTimes = [],
  camScale = 1.07, trackCamera = true, gripEl = null, onMidPose = null,
  originRect = null, isAlive = () => true,
} = {}) {
  if (!wrapEl || typeof requestAnimationFrame !== 'function') return;
  const baseRect = originRect || wrapEl.getBoundingClientRect();
  const liveFace = () => Number(wrapEl.dataset.spriteFace || 1);
  wrapEl.classList.add('is-kinetic-move');
  const firedGhosts = new Set();
  let midFired = false;
  const maxLift = Math.max(24, Math.abs(arcY));
  const dur = Math.max(60, durationMs);
  try {
    await new Promise((resolve) => {
      let t0 = 0;
      const tick = (ts) => {
        if (!isAlive()) { resolve(); return; }
        if (!t0) t0 = ts;
        const u = Math.min(1, (ts - t0) / dur);
        const ease = 1 - Math.pow(1 - u, 2.35);
        const x = fromX + (toX - fromX) * ease;
        const y = hopCount > 1
          ? -Math.abs(arcY) * Math.abs(Math.sin(Math.PI * hopCount * u))
          : arcY * Math.sin(Math.PI * u);
        const sCurve = Math.sin(Math.PI * u);
        const rot = tiltPeak * sCurve;
        const sx = 1 + (scalePeak - 1) * sCurve;
        const sy = 1 + (scalePeak - 1) * sCurve * 0.86;
        const f = liveFace();
        if (!midFired && onMidPose && u >= 0.48) {
          midFired = true;
          onMidPose();
        }
        wrapEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scaleX(${(sx * f).toFixed(3)}) scaleY(${sy.toFixed(3)})`;
        if (shadowEl) {
          const liftRatio = Math.min(1, Math.abs(y) / maxLift);
          shadowEl.style.transform = `translateX(${x.toFixed(1)}px) scale(${(1 - liftRatio * 0.42).toFixed(3)})`;
          shadowEl.style.opacity = (1 - liftRatio * 0.48).toFixed(2);
        }
        if (gripEl) {
          gripEl.classList.toggle('is-airborne', Math.abs(y) > 4 || Math.abs(x) > 10);
        }
        if (trackCamera && arena) {
          const camX = Math.max(-36, Math.min(36, -x * 0.16));
          const camY = Math.max(-10, Math.min(6, y * 0.08));
          const camS = 1 + (camScale - 1) * Math.sin(Math.PI * u);
          arena.style.transform = `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px) scale(${camS.toFixed(4)})`;
        }
        for (const gt of ghostTimes) {
          if (!firedGhosts.has(gt) && u >= gt) {
            firedGhosts.add(gt);
            spawnDuelAfterimage(layer, arenaRect, baseRect, wrapEl, { dx: x, dy: y, rot, sx, sy, face: f, tint: ghostTint });
          }
        }
        if (u >= 1) { resolve(); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  } finally {
    if (Math.abs(toX) < 1) {
      wrapEl.style.transform = '';
      wrapEl.classList.remove('is-kinetic-move');
      if (shadowEl) { shadowEl.style.transform = ''; shadowEl.style.opacity = ''; }
      if (gripEl) gripEl.classList.remove('is-airborne');
      if (trackCamera && arena) arena.style.transform = '';
    }
  }
}

/** Theatrical RPG angled cut-in banner flashing across the hall for Power Moves & FINAL FORM strikes. */
async function flashPowerCutin(stage, { botEl, name = 'Your Stacksmith', tag = 'POWER MOVE', title = '', variant = 'power', speedMult = 1, onSfx = () => {}, isAlive = () => true } = {}) {
  if (!stage || !title) return;
  const el = document.createElement('div');
  el.className = `vfx-cutin is-${variant}`;
  el.setAttribute('aria-hidden', 'true');
  let portraitMarkup = '';
  const svg = botEl?.querySelector('svg');
  if (svg) {
    const clone = svg.cloneNode(true);
    clone.removeAttribute('id');
    for (const n of clone.querySelectorAll('[id]')) n.removeAttribute('id');
    for (const lid of clone.querySelectorAll('.eye-lid, .bot-shadow, .conjure-sigil, .alcove-dust')) lid.remove();
    portraitMarkup = clone.outerHTML;
  }
  el.innerHTML = `<div class="vfx-cutin-inner">
    <div class="vfx-cutin-portrait">${portraitMarkup}</div>
    <div class="vfx-cutin-copy">
      <span class="vfx-cutin-tag">${tag}</span>
      <strong class="vfx-cutin-title">${title}</strong>
      <span class="vfx-cutin-sub">${name}</span>
    </div>
  </div>`;
  stage.appendChild(el);
  onSfx('reveal');
  const dur = Math.max(300, Math.round(620 * speedMult));
  el.animate([
    { transform: 'translateY(-50%) skewY(-2deg) scaleY(.18)', opacity: 0, easing: 'cubic-bezier(.16,.88,.28,1)' },
    { transform: 'translateY(-50%) skewY(-2deg) scaleY(1)', opacity: 1, offset: 0.2, easing: 'linear' },
    { transform: 'translateY(-50%) skewY(-2deg) scaleY(1)', opacity: 1, offset: 0.78, easing: 'ease-in' },
    { transform: 'translateY(-50%) skewY(-2deg) scaleY(.12)', opacity: 0 },
  ], { duration: dur, easing: 'linear', fill: 'forwards' });
  await wait(Math.round(dur * 0.85));
  el.remove();
  if (!isAlive()) return;
}

/** Tactile storybook library foley matched to each book automaton archetype. */
function archetypeFoley(archetype) {
  return archetype === 'heavy' ? 'stomp' : archetype === 'agile' ? 'flutter' : 'snap';
}

/** Dramatic Boss Phase II escalation banner (Dog-Ear rattled / Chaos Midnight Vortex at <= 50% HP). */
async function flashBossPhase2Cutin(stage, { foeEl, fightNum = 2, speedMult = 1, onSfx = () => {}, isAlive = () => true } = {}) {
  if (!stage) return;
  const isChaos = Number(fightNum) === 2;
  const el = document.createElement('div');
  el.className = 'vfx-cutin is-boss-p2';
  el.setAttribute('aria-hidden', 'true');
  let portraitMarkup = '';
  const svg = foeEl?.querySelector('svg');
  if (svg) {
    const clone = svg.cloneNode(true);
    clone.removeAttribute('id');
    for (const n of clone.querySelectorAll('[id]')) n.removeAttribute('id');
    for (const lid of clone.querySelectorAll('.foe-lid, .foe-shadow')) lid.remove();
    portraitMarkup = clone.outerHTML;
  }
  const tag = isChaos ? 'PHASE II' : 'RATTLED!';
  const title = isChaos ? 'MIDNIGHT VORTEX!' : 'DOG-EAR GOES HAYWIRE!';
  const sub = isChaos ? 'Chaos spins faster across the reading hall!' : 'Loose bindings clatter wildly!';
  el.innerHTML = `<div class="vfx-cutin-inner">
    <div class="vfx-cutin-copy">
      <span class="vfx-cutin-tag">${tag}</span>
      <strong class="vfx-cutin-title">${title}</strong>
      <span class="vfx-cutin-sub">${sub}</span>
    </div>
    <div class="vfx-cutin-portrait is-boss">${portraitMarkup}</div>
  </div>`;
  stage.appendChild(el);
  onSfx('phase2');
  const dur = Math.max(320, Math.round(740 * speedMult));
  el.animate([
    { transform: 'translateY(-50%) skewY(2deg) scaleY(.16)', opacity: 0, easing: 'cubic-bezier(.16,.88,.28,1)' },
    { transform: 'translateY(-50%) skewY(2deg) scaleY(1)', opacity: 1, offset: 0.2, easing: 'linear' },
    { transform: 'translateY(-50%) skewY(2deg) scaleY(1)', opacity: 1, offset: 0.78, easing: 'ease-in' },
    { transform: 'translateY(-50%) skewY(2deg) scaleY(.12)', opacity: 0 },
  ], { duration: dur, easing: 'linear', fill: 'forwards' });
  await wait(Math.round(dur * 0.86));
  el.remove();
  if (!isAlive()) return;
}

function spawnParticles(layer, x, y, { count = 10, kind = 'page', color = '#FAF1DF', spread = 105, dur = 820 } = {}) {
  const created = [];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = `vfx-part vfx-part-${kind}`;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    if (kind === 'spark' || kind === 'ink') p.style.background = color;
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const dist = spread * (0.45 + Math.random() * 0.7);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - 22;
    const rot = (Math.random() - 0.5) * 360;
    layer.appendChild(p);
    created.push(p);
    p.animate([
      { transform: 'translate(-50%, -50%) scale(.65) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy + 28).toFixed(1)}px)) scale(1.05) rotate(${rot.toFixed(0)}deg)`, opacity: 0 },
    ], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    setTimeout(() => p.remove(), dur + 50);
  }
  return created;
}

/** Paint-styled shield ward dome. When persist=true, lingers into Beat 2 to visibly parry enemy strikes! */
function spawnShieldDome(layer, x, y, defenseId, { persist = false } = {}) {
  const el = document.createElement('div');
  el.className = `vfx-shield vfx-shield-${defenseId}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  const spMap = {
    'shelf-wall': 'gear-shelf-wall',
    'book-shield': 'gear-shield',
    'bookend-brace': 'gear-brace',
    'clasp-lock': 'core-clasp',
    'glue-mend': 'gear-glue',
    'dust-jacket-cloak': 'gear-cloak',
  };
  const sp = spMap[defenseId];
  if (sp) {
    el.innerHTML = `<div class="vfx-shield-aura"></div><img src="${sprite(sp)}" width="114" height="114" alt="" draggable="false">`;
  } else {
    el.innerHTML = '<div class="vfx-shield-aura"></div><svg viewBox="0 0 140 140" width="136" height="136"><polygon points="70,8 124,38 124,102 70,132 16,102 16,38" fill="rgba(165,240,255,.3)" stroke="#b8f4ff" stroke-width="5"/></svg>';
  }
  layer.appendChild(el);
  if (persist) {
    el.animate([
      { transform: 'translate(-50%, -50%) scale(.35) rotate(-10deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.12) rotate(2deg)', opacity: 1, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 0.94 },
    ], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    return {
      el,
      flareParry() {
        el.animate([
          { transform: 'translate(-50%, -50%) scale(1)', filter: 'brightness(1)' },
          { transform: 'translate(-50%, -50%) scale(1.28) rotate(4deg)', filter: 'brightness(2)', offset: 0.32 },
          { transform: 'translate(-50%, -50%) scale(1.06)', filter: 'brightness(1.2)', offset: 0.72 },
          { transform: 'translate(-50%, -50%) scale(1.22)', opacity: 0 },
        ], { duration: 540, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => el.remove(), 580);
      },
      fadeOut() {
        el.animate([
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.92 },
          { transform: 'translate(-50%, -50%) scale(1.16)', opacity: 0 },
        ], { duration: 360, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => el.remove(), 400);
      },
    };
  }
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.35) rotate(-8deg)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.12) rotate(2deg)', opacity: 1, offset: 0.22 },
    { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 0.96, offset: 0.78 },
    { transform: 'translate(-50%, -50%) scale(1.16)', opacity: 0 },
  ], { duration: 1200, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 1240);
  return { el, flareParry() {}, fadeOut() { el.remove(); } };
}

function spawnProjectile(layer, x1, y1, x2, y2, { kind = 'page', dur = 500, delay = 0, arc = -44 } = {}) {
  const el = document.createElement('div');
  el.className = `vfx-proj vfx-proj-${kind}`;
  el.style.left = `${x1}px`;
  el.style.top = `${y1}px`;
  if (kind === 'quill') el.innerHTML = `<img src="${sprite('core-quill')}" width="46" height="46" alt="" draggable="false">`;
  else if (kind === 'footnote') el.innerHTML = `<img src="${sprite('gear-footnote')}" width="42" height="42" alt="" draggable="false">`;
  else if (kind === 'book') el.innerHTML = `<img src="${sprite('foe-chaos-book1')}" width="56" height="42" alt="" draggable="false">`;
  else if (kind === 'book2') el.innerHTML = `<img src="${sprite('foe-chaos-book2')}" width="56" height="42" alt="" draggable="false">`;
  else if (kind === 'bolt') el.innerHTML = '<svg viewBox="0 0 38 24" width="42" height="26"><polygon points="2,12 18,2 16,10 36,12 16,14 18,22" fill="#ffe184" stroke="#241a11" stroke-width="2"/></svg>';
  else el.innerHTML = '<svg viewBox="0 0 28 34" width="28" height="34"><rect x="2" y="2" width="24" height="30" rx="2" fill="#FAF1DF" stroke="#241a11" stroke-width="2"/><path d="M7 10 H21 M7 16 H18 M7 22 H20" stroke="#baa57e" stroke-width="1.6"/></svg>';
  layer.appendChild(el);
  const dx = x2 - x1;
  const dy = y2 - y1;
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.7) rotate(0deg)', opacity: 0.95 },
    { transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 + arc).toFixed(1)}px)) scale(1.18) rotate(${dx > 0 ? 180 : -180}deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(.95) rotate(${dx > 0 ? 360 : -360}deg)`, opacity: 0.96 },
  ], { duration: dur, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), dur + delay + 40);
  return el;
}

function spawnBeam(layer, x1, y1, x2, y2, kind = 'whip') {
  const el = document.createElement('div');
  el.className = `vfx-beam vfx-beam-${kind}`;
  const w = layer.clientWidth || 800;
  const h = layer.clientHeight || 280;
  if (kind === 'spotlight') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <polygon points="${x1},${y1 - 12} ${x2 + 64},${y2 - 96} ${x2 + 64},${y2 + 96} ${x1},${y1 + 12}" fill="rgba(255,233,142,.42)" stroke="#ffe082" stroke-width="3"/>
      <polygon points="${x1},${y1 - 5} ${x2 + 56},${y2 - 48} ${x2 + 56},${y2 + 48} ${x1},${y1 + 5}" fill="rgba(255,252,224,.34)"/>
    </svg>`;
  } else if (kind === 'tangle') {
    const mx = (x1 + x2) / 2;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} C${mx - 40} ${y1 - 54} ${mx + 40} ${y2 + 46} ${x2} ${y2 - 12}" fill="none" stroke="#241a11" stroke-width="11" stroke-linecap="round"/>
      <path d="M${x1} ${y1} C${mx - 40} ${y1 - 54} ${mx + 40} ${y2 + 46} ${x2} ${y2 - 12}" fill="none" stroke="#c85a64" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M${x1} ${y1 + 10} C${mx - 30} ${y1 + 52} ${mx + 30} ${y2 - 44} ${x2} ${y2 + 12}" fill="none" stroke="#241a11" stroke-width="10" stroke-linecap="round"/>
      <path d="M${x1} ${y1 + 10} C${mx - 30} ${y1 + 52} ${mx + 30} ${y2 - 44} ${x2} ${y2 + 12}" fill="none" stroke="#9674a8" stroke-width="5.5" stroke-linecap="round"/>
      <ellipse cx="${x2}" cy="${y2}" rx="46" ry="16" fill="none" stroke="#e07b84" stroke-width="5" stroke-dasharray="14 8"/>
    </svg>`;
  } else if (kind === 'snare') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <ellipse cx="${x2}" cy="${y2 - 12}" rx="56" ry="18" fill="none" stroke="#241a11" stroke-width="9"/>
      <ellipse cx="${x2}" cy="${y2 - 12}" rx="56" ry="18" fill="none" stroke="#ffe184" stroke-width="4.5" stroke-dasharray="14 6"/>
      <ellipse cx="${x2}" cy="${y2 + 16}" rx="50" ry="15" fill="none" stroke="#c92f39" stroke-width="5" stroke-dasharray="12 6"/>
    </svg>`;
  } else if (kind === 'slash') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x2 - 86} ${y2 - 74} Q${x2 + 10} ${y2 - 22} ${x2 + 54} ${y2 + 64}" fill="none" stroke="rgba(255,224,130,.85)" stroke-width="24" stroke-linecap="round"/>
      <path d="M${x2 - 86} ${y2 - 74} Q${x2 + 10} ${y2 - 22} ${x2 + 54} ${y2 + 64}" fill="none" stroke="#fffdf0" stroke-width="8" stroke-linecap="round"/>
      <path d="M${x2 - 66} ${y2 - 84} Q${x2 + 24} ${y2 - 30} ${x2 + 62} ${y2 + 44}" fill="none" stroke="#f2c85b" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    </svg>`;
  } else if (kind === 'hammer-arc') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x2 - 110} ${y2 - 126} Q${x2 + 24} ${y2 - 96} ${x2 + 34} ${y2 + 30}" fill="none" stroke="rgba(255,224,130,.82)" stroke-width="30" stroke-linecap="round"/>
      <path d="M${x2 - 110} ${y2 - 126} Q${x2 + 24} ${y2 - 96} ${x2 + 34} ${y2 + 30}" fill="none" stroke="#fffdf2" stroke-width="10" stroke-linecap="round"/>
    </svg>`;
  } else if (kind === 'ink') {
    const mx = (x1 + x2) / 2;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} Q${mx} ${y1 - 46} ${x2} ${y2}" fill="none" stroke="#182a40" stroke-width="22" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${mx} ${y1 - 46} ${x2} ${y2}" fill="none" stroke="#53c0ff" stroke-width="12" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${mx} ${y1 - 46} ${x2} ${y2}" fill="none" stroke="#e4f7ff" stroke-width="4" stroke-dasharray="16 8" stroke-linecap="round"/>
    </svg>`;
  } else if (kind === 'clock') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <circle cx="${x1}" cy="${y1}" r="74" fill="rgba(255,214,120,.14)" stroke="#ffe082" stroke-width="4" stroke-dasharray="12 6"/>
      <circle cx="${x1}" cy="${y1}" r="54" fill="none" stroke="#fff6d0" stroke-width="2" stroke-dasharray="4 6"/>
      <line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y1 - 44}" stroke="#ffe082" stroke-width="4" stroke-linecap="round"/>
      <line x1="${x1}" y1="${y1}" x2="${x1 + 30}" y2="${y1 + 12}" stroke="#ffe082" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  } else {
    // Undulating S-curve silk Bookmark Whip with crimson-gold crack!
    const q1 = x1 + (x2 - x1) * 0.35;
    const q2 = x1 + (x2 - x1) * 0.68;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} C${q1} ${y1 - 76} ${q2} ${y2 + 48} ${x2} ${y2}" fill="none" stroke="#241a11" stroke-width="13" stroke-linecap="round"/>
      <path d="M${x1} ${y1} C${q1} ${y1 - 76} ${q2} ${y2 + 48} ${x2} ${y2}" fill="none" stroke="#c92f39" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M${x1} ${y1} C${q1} ${y1 - 76} ${q2} ${y2 + 48} ${x2} ${y2}" fill="none" stroke="#ffe184" stroke-width="2.5" stroke-dasharray="10 7" stroke-linecap="round"/>
    </svg>`;
  }
  layer.appendChild(el);
  const dur = kind === 'slash' ? 460 : 720;
  el.animate([
    { opacity: 0, transform: 'scaleX(.26)', transformOrigin: `${x1}px ${y1}px` },
    { opacity: 1, transform: 'scaleX(1)', transformOrigin: `${x1}px ${y1}px`, offset: 0.22 },
    { opacity: 1, transform: 'scaleX(1)', transformOrigin: `${x1}px ${y1}px`, offset: 0.72 },
    { opacity: 0, transform: 'scaleX(1.04)', transformOrigin: `${x1}px ${y1}px` },
  ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), dur + 40);
  return el;
}

/** Giant painted golden Encyclopedia Hammer slamming down with golden trail! */
function spawnHammerSlam(layer, fx, fy) {
  const el = document.createElement('div');
  el.className = 'vfx-tome';
  el.style.left = `${fx}px`;
  el.style.top = `${fy}px`;
  el.innerHTML = `<img src="${sprite('gear-hammer')}" width="140" height="146" alt="" draggable="false">`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-85%, -205px) scale(.82) rotate(-92deg)', opacity: 0, easing: 'ease-out' },
    { transform: 'translate(-72%, -166px) scale(1.22) rotate(-70deg)', opacity: 1, offset: 0.34, easing: 'cubic-bezier(.6,.04,.85,.25)' },
    { transform: 'translate(-46%, -38px) scale(1.24) rotate(32deg)', opacity: 1, offset: 0.56, easing: 'linear' },
    { transform: 'translate(-46%, -38px) scale(1.2) rotate(28deg)', opacity: 1, offset: 0.68, easing: 'ease-out' },
    { transform: 'translate(-44%, -46px) scale(1.04) rotate(14deg)', opacity: 1, offset: 0.86, easing: 'ease-in' },
    { transform: 'translate(-40%, -36px) scale(.86) rotate(22deg)', opacity: 0 },
  ], { duration: 1080, easing: 'linear', fill: 'forwards' });
  setTimeout(() => el.remove(), 1120);
  return el;
}

function slotSpriteFor(slot, frameId) {
  if (slot === 'head') return 'bot-head';
  if (slot === 'armL' || slot === 'armR') return frameId === 'bookworm-runner' ? 'bot-leg' : 'bot-arm';
  if (slot === 'legL' || slot === 'legR') return frameId === 'popup-hopper' ? 'part-spring-leg' : 'bot-leg';
  if (slot === 'torso') return frameId === 'bookworm-runner' || frameId === 'accordion-serpent' ? 'part-accordion' : 'bot-torso';
  if (slot === 'wingL' || slot === 'wingR') return 'part-wing';
  if (slot === 'crest') return 'part-horns';
  if (slot === 'halo') return 'part-halo';
  if (slot === 'kneeL' || slot === 'kneeR' || slot === 'core') return 'core-lamp';
  if (slot === 'back' && frameId === 'atlas-glider') return 'glider-wings';
  if (slot === 'neck' || slot === 'tail' || slot === 'ribbonL' || slot === 'ribbonR' || slot === 'back') return 'bot-scarf';
  return 'bot-base';
}

const CHILD_SLOTS = {
  head: ['crest', 'halo', 'lamp'],
  armL: ['handL'],
  armR: ['handR'],
  legL: ['kneeL'],
  legR: ['kneeR'],
};

/**
 * Real-time impact part pop-off: hides knocked-off limb(s) immediately on the
 * live bot SVG and launches BOTH the actual painted part sprite AND its
 * heirloom storybook spine arcing & bouncing onto the library floor rug!
 */
function detachLiveParts(botEl, layer, arenaRect, bx, by, floorY, lostSlots, books, partBooks, frameId) {
  lostSlots.forEach((slot, i) => {
    const slotEl = botEl?.querySelector(`[data-slot="${slot}"]`);
    let sx = bx;
    let sy = by;
    if (slotEl) {
      const r = slotEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        sx = r.left + r.width / 2 - arenaRect.left;
        sy = r.top + r.height / 2 - arenaRect.top;
      }
      slotEl.style.opacity = '0';
      for (const ch of CHILD_SLOTS[slot] || []) {
        const cel = botEl.querySelector(`[data-slot="${ch}"]`);
        if (cel) cel.style.opacity = '0';
      }
      if (slot === 'armL') botEl.querySelectorAll('.bot-arm-l .gear').forEach((g) => { g.style.opacity = '0'; });
      if (slot === 'armR') botEl.querySelectorAll('.bot-arm-r .gear').forEach((g) => { g.style.opacity = '0'; });
      if (slot === 'head' && frameId === 'bookend-beetle') {
        const bk = botEl.querySelector('[data-slot="back"]');
        if (bk) bk.style.opacity = '0';
      }
    }

    const dir = i % 2 === 0 ? -1 : 1;
    const dx = dir * (64 + i * 32);
    const drop = Math.max(38, floorY - sy);

    // 1. Tumbling actual hand-painted bot part cutout!
    const partEl = document.createElement('div');
    partEl.className = 'vfx-part-pop';
    partEl.style.left = `${sx}px`;
    partEl.style.top = `${sy}px`;
    partEl.innerHTML = `<img src="${sprite(slotSpriteFor(slot, frameId))}" width="64" height="64" alt="" draggable="false">`;
    layer.appendChild(partEl);
    partEl.animate([
      { transform: 'translate(-50%, -50%) scale(1.08) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${(dx * 0.45).toFixed(0)}px), calc(-50% - 76px)) scale(1.16) rotate(${dir * 145}deg)`, opacity: 1, offset: 0.42 },
      { transform: `translate(calc(-50% + ${(dx * 0.85).toFixed(0)}px), calc(-50% + ${drop.toFixed(0)}px)) scale(.96) rotate(${dir * 275}deg)`, opacity: 0.98, offset: 0.76 },
      { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${(drop - 16).toFixed(0)}px)) scale(.9) rotate(${dir * 325}deg)`, opacity: 0.92, offset: 0.89 },
      { transform: `translate(calc(-50% + ${(dx * 1.06).toFixed(0)}px), calc(-50% + ${drop.toFixed(0)}px)) scale(.86) rotate(${dir * 345}deg)`, opacity: 0 },
    ], { duration: 920, delay: i * 80, easing: 'cubic-bezier(.25,.5,.5,1)', fill: 'forwards' });
    setTimeout(() => spawnDustPuff(layer, sx + dx * 0.85, floorY, dir, 2), 680 + i * 80);
    setTimeout(() => partEl.remove(), 980 + i * 80);

    // 2. Companion heirloom painted book spine tumbling out!
    const book = books[partBooks[slot]] || { id: slot, color: '#7a2e2e' };
    const bookEl = document.createElement('div');
    bookEl.className = 'vfx-lost-book';
    bookEl.style.left = `${sx}px`;
    bookEl.style.top = `${sy}px`;
    bookEl.innerHTML = miniBookHTML(book);
    layer.appendChild(bookEl);
    const bdx = -dir * (48 + i * 24);
    bookEl.animate([
      { transform: 'translate(-50%, -50%) scale(.92) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${(bdx * 0.52).toFixed(0)}px), calc(-50% - 86px)) scale(1.1) rotate(${-dir * 165}deg)`, opacity: 1, offset: 0.44 },
      { transform: `translate(calc(-50% + ${bdx.toFixed(0)}px), calc(-50% + ${drop.toFixed(0)}px)) scale(.92) rotate(${-dir * 315}deg)`, opacity: 0.96, offset: 0.86 },
      { transform: `translate(calc(-50% + ${bdx.toFixed(0)}px), calc(-50% + ${(drop - 6).toFixed(0)}px)) scale(.86) rotate(${-dir * 335}deg)`, opacity: 0 },
    ], { duration: 920, delay: 40 + i * 80, easing: 'cubic-bezier(.25,.5,.5,1)', fill: 'forwards' });
    setTimeout(() => bookEl.remove(), 1000 + i * 80);
  });
}

function updateMeterDom(root, hp, maxHp, foeName) {
  const span = root.querySelector('.meter span');
  const txt = root.querySelector('.meter-text');
  const meter = root.querySelector('.meter');
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  if (span) span.style.width = `${pct}%`;
  if (meter) meter.setAttribute('aria-valuenow', String(hp));
  if (txt) txt.textContent = `${foeName}: ${hp} of ${maxHp}`;
}

/** Expressive squash-and-stretch hit recoil (plus head snap on articulated rigs!). */
function recoilEl(el, dx, dur = 620) {
  if (!el) return;
  el.animate([
    { transform: 'translateX(0) scale(1, 1) rotate(0deg)', filter: 'brightness(1)' },
    { transform: `translateX(${dx}px) scale(1.2, .76) rotate(${dx > 0 ? 13 : -13}deg)`, filter: 'brightness(2)', offset: 0.22 },
    { transform: `translateX(${-dx * 0.28}px) scale(.93, 1.09) rotate(${dx > 0 ? -5 : 5}deg)`, filter: 'brightness(1.18)', offset: 0.6 },
    { transform: 'translateX(0) scale(1, 1) rotate(0deg)', filter: 'brightness(1)' },
  ], { duration: dur, easing: 'ease-out' });
  const head = el.querySelector('.foe-head, .bot-head, .chaos-eyes');
  if (head) {
    head.animate([
      { transform: 'rotate(0deg)' },
      { transform: `rotate(${dx > 0 ? 24 : -24}deg) translateY(-7px)`, offset: 0.28 },
      { transform: 'rotate(0deg)' },
    ], { duration: dur - 40, easing: 'ease-out' });
  }
}

/** Animate articulated bot legs in a lively multi-stride sprint across the rug. */
function animateBotStride(botEl, dur = 980) {
  const legL = botEl.querySelector('.bot-leg-l');
  const legR = botEl.querySelector('.bot-leg-r');
  if (legL) {
    legL.animate([
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-36deg)', offset: 0.16 },
      { transform: 'rotate(34deg)', offset: 0.34 },
      { transform: 'rotate(-32deg)', offset: 0.52 },
      { transform: 'rotate(24deg)', offset: 0.72 },
      { transform: 'rotate(0deg)' },
    ], { duration: dur, easing: 'ease-in-out' });
  }
  if (legR) {
    legR.animate([
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(36deg)', offset: 0.16 },
      { transform: 'rotate(-34deg)', offset: 0.34 },
      { transform: 'rotate(32deg)', offset: 0.52 },
      { transform: 'rotate(-24deg)', offset: 0.72 },
      { transform: 'rotate(0deg)' },
    ], { duration: dur, easing: 'ease-in-out' });
  }
}

function animateBotArms(botEl, rFrames, lFrames, dur = 860) {
  const armR = botEl.querySelector('.bot-arm-r');
  const armL = botEl.querySelector('.bot-arm-l');
  const smooth = (fs) => fs.map((f) => ({ easing: 'ease-in-out', ...f }));
  if (armR && rFrames) armR.animate(smooth(rFrames), { duration: dur, easing: 'linear' });
  if (armL && lFrames) armL.animate(smooth(lFrames), { duration: dur, easing: 'linear' });
}

function shakeStage(stage, intensity = 1) {
  if (!stage) return;
  const s = intensity;
  stage.animate([
    { transform: 'translate(0, 0)' },
    { transform: `translate(${(-7 * s).toFixed(1)}px, ${(3.5 * s).toFixed(1)}px)` },
    { transform: `translate(${(7 * s).toFixed(1)}px, ${(-3.5 * s).toFixed(1)}px)` },
    { transform: `translate(${(-4 * s).toFixed(1)}px, ${(2 * s).toFixed(1)}px)` },
    { transform: `translate(${(2.5 * s).toFixed(1)}px, ${(-1.5 * s).toFixed(1)}px)` },
    { transform: 'translate(0, 0)' },
  ], { duration: 360, easing: 'ease-out' });
}

function createCutsceneBanner(layer, text) {
  const el = document.createElement('div');
  el.className = 'vfx-cutscene-banner';
  el.textContent = text;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -14px) scale(.92)', opacity: 0 },
    { transform: 'translate(-50%, 0) scale(1)', opacity: 1 },
  ], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  return {
    el,
    setText(msg, dramatic = false) {
      el.classList.toggle('is-dramatic', dramatic);
      el.textContent = msg;
      el.animate([
        { transform: 'translate(-50%, 0) scale(.9)', opacity: 0.7 },
        { transform: 'translate(-50%, 0) scale(1.06)', opacity: 1, offset: 0.45 },
        { transform: 'translate(-50%, 0) scale(1)', opacity: 1 },
      ], { duration: 320, easing: 'ease-out', fill: 'forwards' });
    },
    dismiss() {
      el.animate([
        { transform: 'translate(-50%, 0) scale(1)', opacity: 1 },
        { transform: 'translate(-50%, -10px) scale(.94)', opacity: 0 },
      ], { duration: 320, easing: 'ease-in', fill: 'forwards' });
      setTimeout(() => el.remove(), 350);
    },
  };
}

/**
 * Animated entrance cutscene when a fight begins (or when "Replay intro" is clicked):
 * - Fight 1: Chaos (the book whirlwind) spirals down the moonlit staircase, conjures
 *   Dog-Ear's 6 painted parts out of the vortex one-by-one onto Dog-Ear's live rig,
 *   whips back up into the shadows, and Dog-Ear stumbles clumsily into being!
 * - Fight 2: Loose pages & open books from across the library swirl into Chaos as it
 *   descends from the arched window.
 */
export async function playFightEntranceFX({ root, fightNum, isAlive, onSfx = () => {}, onCleanup = () => {} }) {
  const arena = root.querySelector('.stage-arena');
  const layer = root.querySelector('.arena-vfx');
  const botEl = root.querySelector('.bot-wrap');
  const foeEl = root.querySelector('.foe-wrap');
  const stage = root.querySelector('.stage');
  if (!arena || !layer || !botEl || !foeEl) return;

  const ar = arena.getBoundingClientRect();
  const br = botEl.getBoundingClientRect();
  const fr = foeEl.getBoundingClientRect();
  if (!ar.width || !fr.width) return;

  const bx = br.left + br.width / 2 - ar.left;
  const by = br.top + br.height * 0.5 - ar.top;
  const fx = fr.left + fr.width / 2 - ar.left;
  const fy = fr.top + fr.height * 0.5 - ar.top;
  const floorY = Math.max(br.bottom, fr.bottom) - ar.top - 8;

  const tempNodes = [];
  const activeAnims = [];
  const hiddenBones = [];
  const trackNode = (el) => { if (el) tempNodes.push(el); return el; };
  const trackAnim = (a) => { if (a) activeAnims.push(a); return a; };

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    for (const a of activeAnims) { try { a.cancel(); } catch { /* ignore */ } }
    for (const b of hiddenBones) { b.style.opacity = ''; }
    for (const n of tempNodes) { try { n.remove(); } catch { /* ignore */ } }
  };
  onCleanup(cleanup);

  if (Number(fightNum) === 1) {
    // ---- FIGHT 1: CHAOS CONJURES DOG-EAR → DOG-EAR STUMBLES INTO BEING ----
    const foeSvg = foeEl.querySelector('.foe-dogear');
    const boneSelectors = ['.foe-shadow', '.foe-leg-l', '.foe-leg-r', '.foe-torso', '.foe-arm-l', '.foe-arm-r', '.foe-head'];
    const boneMap = {};
    for (const sel of boneSelectors) {
      const el = foeSvg?.querySelector(sel);
      if (el) {
        el.style.opacity = '0';
        hiddenBones.push(el);
        boneMap[sel] = el;
      }
    }

    const dim = spawnSuperDim(stage, 3300, 0.44);
    trackNode(dim.el);
    const banner = createCutsceneBanner(layer, 'Chaos swirls down the stairs, conjuring Dog-Ear!');
    trackNode(banner.el);

    // Swirling amber-crimson conjuration vortex ring right on the library rug under Dog-Ear's feet
    const vortex = trackNode(document.createElement('div'));
    vortex.className = 'vfx-vortex';
    vortex.style.left = `${fx}px`;
    vortex.style.top = `${floorY - 18}px`;
    vortex.innerHTML = '<div class="vfx-vortex-ring"></div><div class="vfx-vortex-core"></div>';
    layer.appendChild(vortex);
    trackAnim(vortex.animate([
      { transform: 'translate(-50%, -50%) scale(.15)', opacity: 0, easing: 'ease-out' },
      { transform: 'translate(-50%, -50%) scale(1.06)', opacity: 1, offset: 0.16, easing: 'linear' },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.94, offset: 0.84, easing: 'ease-in' },
      { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
    ], { duration: 2950, easing: 'linear', fill: 'forwards' }));

    // Live Chaos whirlwind actor swooping down the moonlit staircase!
    const chaosActor = trackNode(document.createElement('div'));
    chaosActor.className = 'vfx-intro-chaos';
    chaosActor.style.left = `${fx}px`;
    chaosActor.style.top = `${fy}px`;
    chaosActor.innerHTML = renderChaos({ mood: 'idle', id: 'intro-chaos', label: '' });
    layer.appendChild(chaosActor);

    const startDx = ar.width * 0.52 - fx;
    const startDy = -fy - 36;
    onSfx('whoosh');
    trackAnim(chaosActor.animate([
      { transform: `translate(calc(-50% + ${startDx.toFixed(0)}px), calc(-50% + ${startDy.toFixed(0)}px)) scale(.28) rotate(-22deg)`, opacity: 0, easing: 'ease-out' },
      { transform: `translate(calc(-50% + ${(startDx * 0.55 - 32).toFixed(0)}px), calc(-50% + ${(startDy * 0.4).toFixed(0)}px)) scale(.72) rotate(14deg)`, opacity: 1, offset: 0.45, easing: 'ease-in-out' },
      { transform: 'translate(calc(-50% + 26px), calc(-50% - 34px)) scale(.96) rotate(-8deg)', opacity: 1, offset: 0.82, easing: 'ease-out' },
      { transform: 'translate(calc(-50% + 22px), calc(-50% - 30px)) scale(.92) rotate(4deg)', opacity: 1 },
    ], { duration: 840, easing: 'linear', fill: 'forwards' }));

    // Stacksmith perks up and leans slightly back watching Chaos descend
    trackAnim(botEl.animate([
      { transform: 'translateX(0) rotate(0deg)' },
      { transform: 'translateX(-10px) rotate(-5deg)', offset: 0.45 },
      { transform: 'translateX(-6px) rotate(-3deg)' },
    ], { duration: 840, easing: 'ease-out', fill: 'forwards' }));

    spawnParticles(layer, ar.width * 0.56, Math.max(24, fy - 70), { count: 9, kind: 'page', spread: 96, dur: 760 });
    await wait(780);
    if (!isAlive()) { cleanup(); return; }

    // Phase 2: Chaos whips Dog-Ear's 6 painted parts out of the whirlwind one by one!
    banner.setText('Loose books whip together into a crooked monster…');
    trackAnim(chaosActor.animate([
      { transform: 'translate(calc(-50% + 22px), calc(-50% - 30px)) scale(.92) rotate(4deg)' },
      { transform: 'translate(calc(-50% + 44px), calc(-50% - 42px)) scale(.98) rotate(-10deg)', offset: 0.25 },
      { transform: 'translate(calc(-50% + 12px), calc(-50% - 26px)) scale(.9) rotate(12deg)', offset: 0.55 },
      { transform: 'translate(calc(-50% + 36px), calc(-50% - 38px)) scale(.98) rotate(-8deg)', offset: 0.8 },
      { transform: 'translate(calc(-50% + 24px), calc(-50% - 34px)) scale(.94) rotate(5deg)' },
    ], { duration: 1560, easing: 'ease-in-out', fill: 'forwards' }));

    const scale = fr.height / 350;
    const conjuredParts = [
      { sel: '.foe-leg-l', sp: 'foe-dogear-leg-l', w: 54, h: 92, ox: -28 * scale, oy: 82 * scale, sfx: 'thunk', dust: true },
      { sel: '.foe-leg-r', sp: 'foe-dogear-leg-r', w: 60, h: 92, ox: 28 * scale, oy: 82 * scale, sfx: 'thunk', dust: true },
      { sel: '.foe-torso', sp: 'foe-dogear-torso', w: 112, h: 92, ox: 0, oy: 6 * scale, sfx: 'clink', shock: true },
      { sel: '.foe-arm-l', sp: 'foe-dogear-arm-l', w: 94, h: 64, ox: -68 * scale, oy: -12 * scale, sfx: 'click', flip: true },
      { sel: '.foe-arm-r', sp: 'foe-dogear-arm-r', w: 92, h: 62, ox: 66 * scale, oy: -8 * scale, sfx: 'click' },
      { sel: '.foe-head', sp: 'foe-dogear-head', w: 110, h: 96, ox: 0, oy: -78 * scale, sfx: 'thunk', crown: true },
    ];

    for (let i = 0; i < conjuredParts.length; i++) {
      if (!isAlive()) { cleanup(); return; }
      const p = conjuredParts[i];
      const srcX = fx + 26 + (i % 2 ? 32 : -24);
      const srcY = fy - 42 + (i % 3 - 1) * 18;
      const dstX = fx + p.ox;
      const dstY = fy + p.oy;
      const flyer = trackNode(document.createElement('div'));
      flyer.className = 'vfx-conjure-part';
      flyer.style.left = `${srcX}px`;
      flyer.style.top = `${srcY}px`;
      flyer.innerHTML = `<img src="${sprite(p.sp)}" width="${Math.round(p.w * Math.max(0.65, scale))}" height="${Math.round(p.h * Math.max(0.65, scale))}" alt="" draggable="false" style="${p.flip ? 'transform:scaleX(-1)' : ''}">`;
      layer.appendChild(flyer);
      const dx = dstX - srcX;
      const dy = dstY - srcY;
      const arcX = (i % 2 ? 1 : -1) * 58;
      const arcY = -48;
      trackAnim(flyer.animate([
        { transform: 'translate(-50%, -50%) scale(.28) rotate(-140deg)', opacity: 0.4 },
        { transform: `translate(calc(-50% + ${(dx * 0.5 + arcX).toFixed(0)}px), calc(-50% + ${(dy * 0.5 + arcY).toFixed(0)}px)) scale(1.16) rotate(${i % 2 ? 45 : -45}deg)`, opacity: 1, offset: 0.52 },
        { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${dy.toFixed(0)}px)) scale(1) rotate(0deg)`, opacity: 1 },
      ], { duration: 245, easing: 'cubic-bezier(.22,.85,.32,1)', fill: 'forwards' }));

      await wait(230);
      if (!isAlive()) { cleanup(); return; }
      flyer.remove();

      if (i === 0 && boneMap['.foe-shadow']) boneMap['.foe-shadow'].style.opacity = '1';
      const bone = boneMap[p.sel];
      if (bone) {
        bone.style.opacity = '1';
        trackAnim(bone.animate([
          { transform: 'scale(1.42) rotate(-10deg)' },
          { transform: 'scale(.9) rotate(5deg)', offset: 0.55 },
          { transform: 'scale(1) rotate(0deg)' },
        ], { duration: 300, easing: 'cubic-bezier(.22,1.35,.36,1)' }));
      }
      onSfx(p.sfx);
      spawnParticles(layer, dstX, dstY, { count: p.crown ? 10 : 5, kind: 'spark', color: p.crown ? '#ffe082' : '#ff9f70', spread: 58, dur: 460 });
      if (p.dust) spawnDustPuff(layer, dstX, floorY, i === 0 ? -1 : 1, 2);
      if (p.shock) {
        spawnShockwave(layer, dstX, dstY, '#ffba73', 76);
        spawnParticles(layer, dstX, dstY, { count: 6, kind: 'page', spread: 74, dur: 540 });
      }
      if (p.crown) {
        spawnStarburst(layer, dstX, dstY, '#ffe082', 88);
        spawnShockwave(layer, dstX, dstY, '#ffe082', 92);
      }
    }

    await wait(140);
    if (!isAlive()) { cleanup(); return; }

    // Phase 3: Chaos zips triumphantly back up into the Nonfiction balcony!
    onSfx('page');
    spawnParticles(layer, fx + 24, fy - 34, { count: 10, kind: 'page', spread: 112, dur: 660 });
    trackAnim(chaosActor.animate([
      { transform: 'translate(calc(-50% + 24px), calc(-50% - 34px)) scale(.94) rotate(5deg)', opacity: 1 },
      { transform: 'translate(calc(-50% + 42px), calc(-50% - 62px)) scale(1.08) rotate(-14deg)', opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${startDx.toFixed(0)}px), calc(-50% + ${(startDy - 36).toFixed(0)}px)) scale(.24) rotate(28deg)`, opacity: 0 },
    ], { duration: 560, easing: 'cubic-bezier(.45,.05,.65,.95)', fill: 'forwards' }));

    await wait(440);
    if (!isAlive()) { cleanup(); return; }
    chaosActor.remove();

    // Phase 4: DOG-EAR STUMBLES CLUMSILY INTO BEING!
    banner.setText('DOG-EAR STUMBLES LOOSE!', true);
    const foeLegL = foeSvg?.querySelector('.foe-leg-l');
    const foeLegR = foeSvg?.querySelector('.foe-leg-r');
    const foeArmL = foeSvg?.querySelector('.foe-arm-l');
    const foeArmR = foeSvg?.querySelector('.foe-arm-r');
    const foeHead = foeSvg?.querySelector('.foe-head');

    // Whole-body clumsy stumble: nose-dive tip -> frantic backward catch -> crooked double-stomp!
    trackAnim(foeEl.animate([
      { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)', easing: 'ease-in' },
      { transform: 'translate(-38px, 6px) scale(1.06, .94) rotate(-19deg)', offset: 0.22, easing: 'ease-out' },
      { transform: 'translate(-48px, 12px) scale(1.12, .88) rotate(-24deg)', offset: 0.34, easing: 'ease-in-out' },
      { transform: 'translate(24px, -12px) scale(.94, 1.08) rotate(16deg)', offset: 0.58, easing: 'ease-in' },
      { transform: 'translate(-12px, 4px) scale(1.18, .82) rotate(-8deg)', offset: 0.78, easing: 'ease-out' },
      { transform: 'translate(2px, -6px) scale(.96, 1.05) rotate(3deg)', offset: 0.9, easing: 'ease-out' },
      { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
    ], { duration: 1360, easing: 'linear' }));

    // Frantically windmilling wooden ruler arms!
    if (foeArmL) {
      trackAnim(foeArmL.animate([
        { transform: 'rotate(0deg)', easing: 'ease-in-out' },
        { transform: 'rotate(-80deg)', offset: 0.28, easing: 'ease-in-out' },
        { transform: 'rotate(70deg)', offset: 0.58, easing: 'ease-in-out' },
        { transform: 'rotate(-42deg)', offset: 0.78, easing: 'ease-out' },
        { transform: 'rotate(0deg)' },
      ], { duration: 1360, easing: 'linear' }));
    }
    if (foeArmR) {
      trackAnim(foeArmR.animate([
        { transform: 'rotate(0deg)', easing: 'ease-in-out' },
        { transform: 'rotate(88deg)', offset: 0.28, easing: 'ease-in-out' },
        { transform: 'rotate(-82deg)', offset: 0.58, easing: 'ease-in-out' },
        { transform: 'rotate(44deg)', offset: 0.78, easing: 'ease-out' },
        { transform: 'rotate(0deg)' },
      ], { duration: 1360, easing: 'linear' }));
    }
    // Slipping, kicking book-pile legs!
    if (foeLegL) {
      trackAnim(foeLegL.animate([
        { transform: 'rotate(0deg)', easing: 'ease-in-out' },
        { transform: 'rotate(32deg) translateY(-6px)', offset: 0.26, easing: 'ease-in-out' },
        { transform: 'rotate(-28deg) translateY(-12px)', offset: 0.58, easing: 'ease-in-out' },
        { transform: 'rotate(8deg) translateY(2px)', offset: 0.78, easing: 'ease-out' },
        { transform: 'rotate(0deg)' },
      ], { duration: 1360, easing: 'linear' }));
    }
    if (foeLegR) {
      trackAnim(foeLegR.animate([
        { transform: 'rotate(0deg)', easing: 'ease-in-out' },
        { transform: 'rotate(-30deg)', offset: 0.28, easing: 'ease-in-out' },
        { transform: 'rotate(36deg) translateY(-10px)', offset: 0.58, easing: 'ease-in-out' },
        { transform: 'rotate(-6deg) translateY(2px)', offset: 0.78, easing: 'ease-out' },
        { transform: 'rotate(0deg)' },
      ], { duration: 1360, easing: 'linear' }));
    }
    // Stacked 4-book head wobbling precariously as if about to topple right off!
    if (foeHead) {
      trackAnim(foeHead.animate([
        { transform: 'rotate(0deg)', easing: 'ease-in-out' },
        { transform: 'rotate(-28deg) translate(-7px, 4px)', offset: 0.3, easing: 'ease-in-out' },
        { transform: 'rotate(24deg) translate(7px, -6px)', offset: 0.58, easing: 'ease-in-out' },
        { transform: 'rotate(-10deg)', offset: 0.8, easing: 'ease-out' },
        { transform: 'rotate(0deg)' },
      ], { duration: 1360, easing: 'linear' }));
    }

    // Beat A stumble slip FX
    onSfx('page');
    spawnDustPuff(layer, fx - 28, floorY, 1, 3);
    spawnParticles(layer, fx - 14, fy - 42, { count: 6, kind: 'page', spread: 72, dur: 660 });
    await wait(440);
    if (!isAlive()) { cleanup(); return; }

    // Beat B backward overcorrection catch FX
    onSfx('click');
    spawnDustPuff(layer, fx + 24, floorY, -1, 3);
    spawnParticles(layer, fx + 8, fy - 24, { count: 6, kind: 'page', spread: 80, dur: 640 });
    await wait(580);
    if (!isAlive()) { cleanup(); return; }

    // Beat C recovery stomp + Stacksmith dropping into heroic combat readiness!
    onSfx('thunk');
    shakeStage(stage, 0.75);
    spawnDustPuff(layer, fx - 22, floorY, -1, 3);
    spawnDustPuff(layer, fx + 22, floorY, 1, 3);
    spawnShockwave(layer, fx, floorY - 12, '#e4b64f', 78);

    trackAnim(botEl.animate([
      { transform: 'translateX(-6px) rotate(-3deg)', easing: 'ease-in' },
      { transform: 'translate(-12px, 8px) scale(1.08, .9) rotate(-5deg)', offset: 0.35, easing: 'ease-out' },
      { transform: 'translate(8px, -10px) scale(.98, 1.04) rotate(5deg)', offset: 0.68, easing: 'ease-out' },
      { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
    ], { duration: 540, easing: 'linear', fill: 'forwards' }));
    animateBotArms(botEl, [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-54deg)', offset: 0.55 },
      { transform: 'rotate(0deg)' },
    ], [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(36deg)', offset: 0.55 },
      { transform: 'rotate(0deg)' },
    ], 540);
    spawnDustPuff(layer, bx, floorY, -1, 2);

    await wait(560);
    if (!isAlive()) { cleanup(); return; }
    banner.dismiss();
    await wait(340);
    cleanup();
    return;
  }

  // ---- FIGHT 2: CHAOS WHIRLWIND BOSS DESCENT ----
  const chaosSvg = foeEl.querySelector('.foe-chaos');
  const chaosRoot = chaosSvg?.querySelector('.foe-root');
  const chaosShadow = chaosSvg?.querySelector('.foe-shadow');
  if (chaosRoot) { chaosRoot.style.opacity = '0'; hiddenBones.push(chaosRoot); }
  if (chaosShadow) { chaosShadow.style.opacity = '0'; hiddenBones.push(chaosShadow); }

  const dim = spawnSuperDim(stage, 2300, 0.48);
  trackNode(dim.el);
  const banner = createCutsceneBanner(layer, 'Every loose page in the library swirls into Chaos!');
  trackNode(banner.el);

  const vortex = trackNode(document.createElement('div'));
  vortex.className = 'vfx-vortex';
  vortex.style.left = `${fx}px`;
  vortex.style.top = `${floorY - 18}px`;
  vortex.innerHTML = '<div class="vfx-vortex-ring"></div><div class="vfx-vortex-core"></div>';
  layer.appendChild(vortex);
  trackAnim(vortex.animate([
    { transform: 'translate(-50%, -50%) scale(.15)', opacity: 0, easing: 'ease-out' },
    { transform: 'translate(-50%, -50%) scale(1.14)', opacity: 1, offset: 0.35, easing: 'linear' },
    { transform: 'translate(-50%, -50%) scale(1.04)', opacity: 0.9, offset: 0.8, easing: 'ease-in' },
    { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
  ], { duration: 1950, easing: 'linear', fill: 'forwards' }));

  // Pull orbiting storybooks and loose pages inward from all around the hall!
  onSfx('whoosh');
  const origins = [
    [ar.width * 0.25, 22, 'book'],
    [ar.width * 0.88, 18, 'book2'],
    [ar.width * 0.42, floorY - 12, 'page'],
    [ar.width * 0.95, fy - 30, 'page'],
    [ar.width * 0.55, 8, 'page'],
    [ar.width * 0.72, floorY - 6, 'book'],
  ];
  origins.forEach(([ox, oy, kind], idx) => {
    trackNode(spawnProjectile(layer, ox, oy, fx, fy - 12, { kind, dur: 640, delay: idx * 75, arc: -36 }));
  });

  await wait(620);
  if (!isAlive()) { cleanup(); return; }

  if (chaosRoot) chaosRoot.style.opacity = '1';
  if (chaosShadow) chaosShadow.style.opacity = '1';
  trackAnim(foeEl.animate([
    { transform: 'translate(26px, -135px) scale(.28) rotate(24deg)', opacity: 0, easing: 'ease-out' },
    { transform: 'translate(-12px, -36px) scale(1.14) rotate(-10deg)', opacity: 1, offset: 0.54, easing: 'ease-in' },
    { transform: 'translate(4px, 6px) scale(1.08, .92) rotate(4deg)', opacity: 1, offset: 0.78, easing: 'ease-out' },
    { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)', opacity: 1 },
  ], { duration: 760, easing: 'linear' }));

  await wait(440);
  if (!isAlive()) { cleanup(); return; }
  onSfx('thunk');
  shakeStage(stage, 0.9);
  spawnSpeedLines(layer, 460, 'rgba(255,190,120,.38)');
  spawnShockwave(layer, fx, fy, '#ffe082', 110);
  spawnShockwave(layer, fx, fy, '#ff8d70', 82);
  spawnDustPuff(layer, fx - 28, floorY, -1, 3);
  spawnDustPuff(layer, fx + 28, floorY, 1, 3);
  spawnParticles(layer, fx, fy, { count: 14, kind: 'page', spread: 138, dur: 740 });
  banner.setText('CHAOS DESCENDS!', true);

  // Stacksmith braces forward ready to defend the library
  trackAnim(botEl.animate([
    { transform: 'translate(0, 0) scale(1)', easing: 'ease-in' },
    { transform: 'translate(-10px, 8px) scale(1.1, .9) rotate(-5deg)', offset: 0.35, easing: 'ease-out' },
    { transform: 'translate(10px, -6px) rotate(4deg)', offset: 0.7, easing: 'ease-out' },
    { transform: 'translate(0, 0) scale(1)' },
  ], { duration: 540, easing: 'linear' }));

  await wait(820);
  if (!isAlive()) { cleanup(); return; }
  banner.dismiss();
  await wait(340);
  cleanup();
}

/**
 * Run a studio-quality multi-limb choreographed 2-beat (+ Surge/Victory Beat 3)
 * battle sequence with real full-hall melee contact, camera focus, hit-stop
 * flashes, comic speed-lines, floor dust puffs, lingering parrying shields, and
 * real-time part pop-offs. State math stays 100% pure in fight.js.
 */
export async function playTurnFX({ root, prevState, nextState, action, events, books, partBooks = {}, frameId = null, build = null, foeName, speed = null, fast = false, isAlive, onSfx = () => {} }) {
  const mode = speed || (fast ? 'quick' : 'normal');
  if (mode === 'turbo') return;

  const arena = root.querySelector('.stage-arena');
  const layer = root.querySelector('.arena-vfx');
  const botEl = root.querySelector('.bot-wrap');
  const foeEl = root.querySelector('.foe-wrap');
  const botShadow = root.querySelector('.bot-shadow-floor');
  const foeShadow = root.querySelector('.foe-shadow-floor');
  const botGrip = root.querySelector('.bot-grip');
  const foeGrip = root.querySelector('.foe-grip');
  const stage = root.querySelector('.stage');
  if (!arena || !layer || !botEl || !foeEl) return;

  const speedMult = mode === 'quick' ? 0.55 : 1;
  const W = (ms) => wait(Math.max(40, Math.round(ms * speedMult)));
  const D = (ms) => Math.max(60, Math.round(ms * speedMult));

  const ar = arena.getBoundingClientRect();
  const br = botEl.getBoundingClientRect();
  const fr = foeEl.getBoundingClientRect();
  const bx = br.left + br.width / 2 - ar.left;
  const by = br.top + br.height * 0.48 - ar.top;
  const fx = fr.left + fr.width / 2 - ar.left;
  const fy = fr.top + fr.height * 0.48 - ar.top;
  const floorY = Math.max(br.bottom, fr.bottom) - ar.top - 8;
  const dist = Math.max(120, fx - bx);
  // Real point-blank contact distances across the entire moonlit rug!
  const contactX = Math.max(105, dist - 114);
  const foeContactX = Math.max(105, dist - 118);
  const prof = combatKineticProfile(frameId);

  let pCount = 1;
  if (action.type === 'special' && (action.id === 'quill' || action.id === 'hourglass')) pCount += 1;
  if (events[pCount]?.t === 'extra') pCount += 1;
  const pEvents = events.slice(0, pCount);
  const tailEvents = events.slice(pCount);
  const b3Idx = tailEvents.findIndex((e) => e.t === 'surge' || e.t === 'wobbly' || e.t === 'repair' || e.t === 'won');
  const fEvents = b3Idx >= 0 ? tailEvents.slice(0, b3Idx) : tailEvents;
  const b3Events = b3Idx >= 0 ? tailEvents.slice(b3Idx) : [];

  const sumDamage = (list) => list.reduce((acc, e) => acc + (e.t === 'hit' ? (e.amount || 0) : 0), 0);
  const pDmg = sumDamage(pEvents);
  const fBounceDmg = sumDamage(fEvents);
  const hpAfterPlayer = Math.max(0, prevState.hp - pDmg);
  const isFinalForm = Boolean(build?.upgrade && build.upgrade === action.id);
  const fightNum = Number(root.querySelector('.fight')?.dataset.fightN || 1);
  const halfHp = Math.floor(prevState.maxHp / 2);
  let phase2Triggered = prevState.hp <= halfHp;
  const triggerPhase2IfNeeded = async (curHp) => {
    if (phase2Triggered || curHp <= 0 || curHp > halfHp || !isAlive()) return;
    phase2Triggered = true;
    stage?.classList.add('is-phase2');
    foeEl.closest?.('.foe-stage')?.classList.add('is-phase2');
    shakeStage(stage, 1.12);
    spawnSpeedLines(layer, D(520), 'rgba(255,140,120,.44)');
    spawnParticles(layer, fx, fy, { count: 16, kind: 'page', spread: 155, dur: D(820) });
    await flashBossPhase2Cutin(stage, { foeEl, fightNum, speedMult, onSfx, isAlive });
  };

  let activeShield = null;
  const resetTransient = () => {
    arena.style.transform = '';
    botEl.style.transform = '';
    foeEl.style.transform = '';
    botEl.classList.remove('is-kinetic-move', 'is-spot-coil', 'is-spot-brace');
    foeEl.classList.remove('is-kinetic-move', 'is-spot-coil', 'is-spot-brace');
    setCombatPose(botEl, '');
    setCombatPose(foeEl, '');
    if (botShadow) { botShadow.style.transform = ''; botShadow.style.opacity = ''; }
    if (foeShadow) { foeShadow.style.transform = ''; foeShadow.style.opacity = ''; }
    if (botGrip) botGrip.classList.remove('is-airborne');
    if (foeGrip) foeGrip.classList.remove('is-airborne');
    stage?.classList.remove('is-hitstop');
    syncArenaGroundContact(root);
  };

  try {
    // ---- BEAT 1: Player 4-Stage Kinetic Action ----
    if (action.type === 'attack') {
      const id = action.id;
      if (isFinalForm) {
        const upName = ATTACK_BY_ID[id]?.up || 'FINAL STRIKE';
        await flashPowerCutin(stage, {
          botEl, name: build?.name || 'Your Stacksmith', tag: 'FINAL FORM', title: `${upName.toUpperCase()}!`, variant: 'final', speedMult, onSfx, isAlive,
        });
        if (!isAlive()) return;
      }
      onSfx(archetypeFoley(prof.archetype));
      if (id === 'tome-drop') {
        // Stage 1: Paired pre-strike tell + Anticipation Coil pull-back
        const endTell = await playPreStrikeTell(botEl, foeEl, layer, bx, floorY, -1, speedMult);
        if (!isAlive()) { endTell(); return; }
        endTell();
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: 0, toX: prof.coilX, arcY: -6, hopCount: 1, durationMs: D(prof.coilMs),
          tiltPeak: -11, scalePeak: 1.04, trackCamera: false, gripEl: botGrip, originRect: br, isAlive,
        });
        if (!isAlive()) return;
        // Stage 2: Parabolic meteor leap + mid-air pose swap (launch -> strike)
        setCombatPose(botEl, 'launch');
        animateBotArms(botEl, [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(-145deg)', offset: 0.45 },
          { transform: 'rotate(48deg)', offset: 0.65 },
          { transform: 'rotate(0deg)' },
        ], [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(124deg)', offset: 0.45 },
          { transform: 'rotate(-26deg)', offset: 0.65 },
          { transform: 'rotate(0deg)' },
        ], D(980));
        animateBotStride(botEl, D(940));
        spawnHammerSlam(layer, fx, fy);
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: prof.coilX, toX: contactX, arcY: -94, hopCount: 1, durationMs: D(prof.rushMs + 70),
          tiltPeak: 22, scalePeak: 1.18, ghostTint: isFinalForm ? 'power' : 'gold',
          ghostTimes: prof.ghostTimes, camScale: prof.camScale + 0.014, gripEl: botGrip,
          onMidPose: () => setCombatPose(botEl, 'strike'), originRect: br, isAlive,
        });
        if (!isAlive()) return;
        // Stage 3: Impact Hitstop + particles + defender hurt reaction
        onSfx('thunk');
        shakeStage(stage, 1.25);
        spawnHitStopFlash(layer, fx, fy);
        spawnSlashArc(layer, fx - 8, fy, { style: isFinalForm ? 'power' : 'gold', heavy: true });
        spawnSpeedLines(layer, D(440));
        spawnBeam(layer, bx, by, fx, fy, 'hammer-arc');
        spawnShockwave(layer, fx, fy, '#ffe082', 114);
        spawnShockwave(layer, fx, floorY - 6, '#e4b64f', 92);
        spawnStarburst(layer, fx, fy, '#ffe082', 108);
        spawnDustPuff(layer, fx - 26, floorY, -1, 4);
        spawnDustPuff(layer, fx + 26, floorY, 1, 4);
        spawnParticles(layer, fx, fy, { count: 14, kind: 'page', spread: 132 });
        spawnParticles(layer, fx, fy, { count: 10, kind: 'spark', color: '#ffe082', spread: 106 });
        updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
        if (pDmg) spawnCallout(layer, fx, fy - 48, `-${pDmg}!`, isFinalForm ? 'special' : 'hit');
        await triggerHitstop(stage, foeEl, D(prof.hitstopMs + 18), { heavy: true, isPower: isFinalForm });
        if (!isAlive()) return;
        recoilEl(foeEl, prof.knockPx + 4);
        // Stage 4: Return arc (recover pose) + weighted foot-settle
        setCombatPose(botEl, 'recover');
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: contactX, toX: 0, arcY: -56, hopCount: 1, durationMs: D(prof.retMs + 40),
          tiltPeak: -18, scalePeak: 1.04, ghostTint: 'gold', ghostTimes: [0.35],
          camScale: 1.02, gripEl: botGrip, originRect: br, isAlive,
        });
        if (!isAlive()) return;
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
        await W(150);
      } else if (id === 'page-storm' || id === 'footnote-barrage' || id === 'quill-volley') {
        // Levitating magical cast pose unleashing a 6-projectile comet wave + hitstop!
        const kind = id === 'quill-volley' ? 'quill' : id === 'footnote-barrage' ? 'footnote' : 'book';
        const endTell = await playPreStrikeTell(botEl, foeEl, layer, bx, floorY, -1, speedMult);
        if (!isAlive()) { endTell(); return; }
        endTell();
        setCombatPose(botEl, 'strike');
        spawnShockwave(layer, bx, floorY - 4, '#ffe082', 78);
        if (botGrip) botGrip.classList.add('is-airborne');
        botEl.animate([
          { transform: 'translate(0, 0) rotate(0deg)', easing: 'ease-out' },
          { transform: 'translate(-12px, -24px) scale(1.04) rotate(-8deg)', offset: 0.24, easing: 'ease-in-out' },
          { transform: 'translate(26px, -18px) scale(1.06) rotate(11deg)', offset: 0.56, easing: 'ease-in' },
          { transform: 'translate(0, 0) rotate(0deg)' },
        ], { duration: D(880), easing: 'linear' });
        animateBotArms(botEl, [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(-118deg)', offset: 0.24 },
          { transform: 'rotate(30deg)', offset: 0.56 },
          { transform: 'rotate(0deg)' },
        ], [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(95deg)', offset: 0.28 },
          { transform: 'rotate(-18deg)', offset: 0.6 },
          { transform: 'rotate(0deg)' },
        ], D(880));
        for (let i = 0; i < 6; i++) {
          const k = kind === 'book' ? (i % 3 === 0 ? 'book' : i % 3 === 1 ? 'book2' : 'page') : kind;
          spawnProjectile(layer, bx + 34, by - 16 + (i - 2.5) * 11, fx, fy + (i - 2.5) * 11, {
            kind: k,
            dur: D(440),
            delay: Math.round(i * 64 * speedMult),
            arc: -24 - (i % 3) * 18,
          });
        }
        await W(420);
        if (!isAlive()) return;
        onSfx('click');
        spawnHitStopFlash(layer, fx - 12, fy - 10);
        recoilEl(foeEl, 14, D(220));
        await W(130);
        if (!isAlive()) return;
        onSfx('hit');
        cameraFocus(arena, -Math.min(24, dist * 0.04), 1.052, D(560), 0.3);
        shakeStage(stage, 0.92);
        spawnHitStopFlash(layer, fx, fy);
        spawnSlashArc(layer, fx, fy, { style: isFinalForm ? 'power' : 'gold', heavy: isFinalForm });
        spawnShockwave(layer, fx, fy, '#ffe082', 98);
        spawnStarburst(layer, fx, fy, '#ffe082', 94);
        spawnParticles(layer, fx, fy, { count: 14, kind: 'page', spread: 118 });
        spawnParticles(layer, fx, fy, { count: 8, kind: 'spark', color: '#ffe082', spread: 88 });
        updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
        if (pDmg) spawnCallout(layer, fx, fy - 44, `-${pDmg}!`, isFinalForm ? 'special' : 'hit');
        await triggerHitstop(stage, foeEl, D(prof.hitstopMs), { heavy: isFinalForm, isPower: isFinalForm });
        if (!isAlive()) return;
        recoilEl(foeEl, prof.knockPx);
        if (botGrip) botGrip.classList.remove('is-airborne');
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
        await W(340);
      } else if (id === 'bookmark-whip' || id === 'ribbon-lash') {
        // Stage 1: Paired coil/brace + Anticipation Coil pull-back
        const lunge = Math.min(dist * 0.34, 185);
        const endTell = await playPreStrikeTell(botEl, foeEl, layer, bx, floorY, -1, speedMult);
        if (!isAlive()) { endTell(); return; }
        endTell();
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: 0, toX: Math.round(prof.coilX * 0.8), arcY: -5, hopCount: 1, durationMs: D(prof.coilMs - 15),
          tiltPeak: -9, scalePeak: 1.03, trackCamera: false, gripEl: botGrip, originRect: br, isAlive,
        });
        if (!isAlive()) return;
        // Stage 2: Tracked lunge + mid-air pose swap + undulating silk whip
        setCombatPose(botEl, 'launch');
        animateBotArms(botEl, [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(-134deg)', offset: 0.28 },
          { transform: 'rotate(38deg)', offset: 0.56 },
          { transform: 'rotate(0deg)' },
        ], [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(48deg)', offset: 0.4 },
          { transform: 'rotate(0deg)' },
        ], D(860));
        animateBotStride(botEl, D(820));
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: Math.round(prof.coilX * 0.8), toX: lunge, arcY: -28, hopCount: 1, durationMs: D(prof.rushMs - 30),
          tiltPeak: 16, scalePeak: 1.09, ghostTint: isFinalForm ? 'power' : 'gold',
          ghostTimes: [0.25, 0.58], camScale: 1.055, gripEl: botGrip,
          onMidPose: () => setCombatPose(botEl, 'strike'), originRect: br, isAlive,
        });
        if (!isAlive()) return;
        spawnBeam(layer, bx + lunge * 0.72 + 26, by, fx - 8, fy, 'whip');
        await W(150);
        if (!isAlive()) return;
        // Stage 3: Impact Hitstop
        onSfx('hit');
        shakeStage(stage, 0.9);
        spawnHitStopFlash(layer, fx, fy, '#ffd0d0');
        spawnSlashArc(layer, fx - 6, fy, { style: id === 'ribbon-lash' ? 'crimson' : (isFinalForm ? 'power' : 'gold'), heavy: isFinalForm });
        spawnStarburst(layer, fx, fy, '#ff9898', 94);
        spawnShockwave(layer, fx, fy, '#e4b64f', 86);
        spawnParticles(layer, fx, fy, { count: 12, kind: 'spark', color: '#E4B64F', spread: 100 });
        if (id === 'ribbon-lash') {
          spawnBeam(layer, bx, by, fx, fy, 'snare');
          spawnCallout(layer, fx, fy + 16, 'SNARED!', 'special');
        }
        updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
        if (pDmg) spawnCallout(layer, fx, fy - 44, `-${pDmg}!`, isFinalForm ? 'special' : 'hit');
        await triggerHitstop(stage, foeEl, D(prof.hitstopMs), { heavy: isFinalForm, isPower: isFinalForm });
        if (!isAlive()) return;
        recoilEl(foeEl, prof.knockPx);
        // Stage 4: Return arc + weighted foot-settle
        setCombatPose(botEl, 'recover');
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: lunge, toX: 0, arcY: -24, hopCount: 1, durationMs: D(prof.retMs - 30),
          tiltPeak: -10, scalePeak: 1.02, ghostTint: 'gold', ghostTimes: [],
          camScale: 1.01, gripEl: botGrip, originRect: br, isAlive,
        });
        if (!isAlive()) return;
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
        await W(150);
      } else {
        // Stage 1: Paired pre-strike tell + Anticipation Coil pull-back
        const endTell = await playPreStrikeTell(botEl, foeEl, layer, bx, floorY, -1, speedMult);
        if (!isAlive()) { endTell(); return; }
        endTell();
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: 0, toX: prof.coilX, arcY: -6, hopCount: 1, durationMs: D(prof.coilMs),
          tiltPeak: -10, scalePeak: 1.04, trackCamera: false, gripEl: botGrip, originRect: br, isAlive,
        });
        if (!isAlive()) return;
        // Stage 2: Full-hall melee sprint + mid-air pose swap (launch -> strike)
        setCombatPose(botEl, 'launch');
        setTimeout(() => { if (isAlive()) spawnDustPuff(layer, bx + contactX * 0.42, floorY, -1, 3); }, D(160));
        animateBotStride(botEl, D(920));
        animateBotArms(botEl, [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(-118deg)', offset: 0.36 },
          { transform: 'rotate(50deg)', offset: 0.56 },
          { transform: 'rotate(0deg)' },
        ], [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(54deg)', offset: 0.4 },
          { transform: 'rotate(-24deg)', offset: 0.62 },
          { transform: 'rotate(0deg)' },
        ], D(920));
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: prof.coilX, toX: contactX, arcY: prof.arcY, hopCount: prof.hopCount, durationMs: D(prof.rushMs),
          tiltPeak: prof.tiltPeak, scalePeak: prof.scalePeak, ghostTint: isFinalForm ? 'power' : 'gold',
          ghostTimes: prof.ghostTimes, camScale: prof.camScale, gripEl: botGrip,
          onMidPose: () => setCombatPose(botEl, 'strike'), originRect: br, isAlive,
        });
        if (!isAlive()) return;
        // Stage 3: Impact Hitstop + defender hurt
        onSfx('thunk');
        shakeStage(stage, prof.heavySlash || isFinalForm ? 1.2 : 1.05);
        spawnHitStopFlash(layer, fx - 12, fy);
        spawnSlashArc(layer, fx - 12, fy, { style: isFinalForm ? 'power' : 'gold', heavy: prof.heavySlash || isFinalForm });
        spawnSpeedLines(layer, D(400));
        spawnBeam(layer, bx, by, fx, fy, 'slash');
        spawnShockwave(layer, fx - 10, fy, '#ffe082', 102);
        spawnStarburst(layer, fx - 10, fy, '#ffe082', 100);
        spawnDustPuff(layer, fx - 14, floorY, 1, 3);
        spawnParticles(layer, fx, fy, { count: 12, kind: 'page', spread: 118 });
        spawnParticles(layer, fx, fy, { count: 8, kind: 'spark', color: '#ffe082', spread: 96 });
        updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
        if (pDmg) spawnCallout(layer, fx, fy - 46, `-${pDmg}!`, isFinalForm ? 'special' : 'hit');
        await triggerHitstop(stage, foeEl, D(prof.hitstopMs), { heavy: prof.heavySlash, isPower: isFinalForm });
        if (!isAlive()) return;
        recoilEl(foeEl, prof.knockPx);
        // Stage 4: Return arc (recover pose) + weighted foot-settle
        setCombatPose(botEl, 'recover');
        await animateTrackedArc(botEl, botShadow, arena, layer, ar, {
          fromX: contactX, toX: 0, arcY: -64, hopCount: 1, durationMs: D(prof.retMs),
          tiltPeak: -22, scalePeak: 1.04, ghostTint: 'gold', ghostTimes: [0.35],
          camScale: 1.02, gripEl: botGrip, originRect: br, isAlive,
        });
        if (!isAlive()) return;
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
        await W(150);
      }
    } else if (action.type === 'defend') {
      onSfx('clink');
      setCombatPose(botEl, 'guard');
      spawnDustPuff(layer, bx - 16, floorY, -1, 2);
      spawnDustPuff(layer, bx + 16, floorY, 1, 2);
      botEl.animate([
        { transform: 'translateY(0) scale(1)', easing: 'ease-in' },
        { transform: 'translateY(0) scale(1.12, .88)', offset: 0.28, easing: 'ease-out' },
        { transform: 'translateY(0) scale(1.03, .98)', offset: 0.66, easing: 'ease-in-out' },
        { transform: 'translateY(0) scale(1)' },
      ], { duration: D(620), easing: 'linear' });
      animateBotArms(botEl, null, [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(76deg)', offset: 0.28 },
        { transform: 'rotate(60deg)', offset: 0.78 },
        { transform: 'rotate(0deg)' },
      ], D(760));
      activeShield = spawnShieldDome(layer, bx + 26, by, action.id, { persist: true });
      spawnShockwave(layer, bx + 20, by, '#b8ecd0', 84);
      const tag = action.id === 'glue-mend' ? 'GLUE READY!' : action.id === 'page-flutter-dodge' ? 'DODGE READY!' : 'SHIELD UP!';
      spawnCallout(layer, bx, by - 50, tag, 'block');
      await W(520);
    } else if (action.type === 'special') {
      // Theatrical Studio Power Move with RPG Cut-In Strip, background spotlight dim, afterimages, and hitstop!
      const cid = action.id;
      const specName = CORE_BY_ID[cid]?.special || 'Power Move';
      await flashPowerCutin(stage, {
        botEl, name: build?.name || 'Your Stacksmith', tag: 'POWER MOVE', title: `${specName.toUpperCase()}!`, variant: 'power', speedMult, onSfx, isAlive,
      });
      if (!isAlive()) return;
      onSfx('chime');
      setCombatPose(botEl, 'strike');
      if (botGrip) botGrip.classList.add('is-airborne');
      spawnSuperDim(stage, D(1140), 0.56);
      spawnSpeedLines(layer, D(600), 'rgba(255,228,132,.48)');
      cameraFocus(arena, cid === 'quill' ? -20 : 16, 1.076, D(980), 0.44);
      spawnDustPuff(layer, bx - 18, floorY, -1, 3);
      spawnDustPuff(layer, bx + 18, floorY, 1, 3);
      spawnDuelAfterimage(layer, ar, br, botEl, { dx: 0, dy: -16, rot: -4, sx: 1.08, sy: 1.08, face: Number(botEl.dataset.spriteFace || 1), tint: 'power' });
      botEl.animate([
        { transform: 'translateY(0) scale(1)', filter: 'brightness(1)', easing: 'ease-out' },
        { transform: 'translateY(-36px) scale(1.16)', filter: 'brightness(1.45)', offset: 0.42, easing: 'linear' },
        { transform: 'translateY(-34px) scale(1.14)', filter: 'brightness(1.38)', offset: 0.58, easing: 'ease-in' },
        { transform: 'translateY(0) scale(1)', filter: 'brightness(1)' },
      ], { duration: D(880), easing: 'linear' });
      animateBotArms(botEl, [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-130deg)', offset: 0.42 },
        { transform: 'rotate(-122deg)', offset: 0.58 },
        { transform: 'rotate(0deg)' },
      ], [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(130deg)', offset: 0.42 },
        { transform: 'rotate(122deg)', offset: 0.58 },
        { transform: 'rotate(0deg)' },
      ], D(880));
      spawnShockwave(layer, bx, by, '#ffe082', 112);
      spawnParticles(layer, bx, by, { count: 12, kind: 'spark', color: '#ffe082', spread: 100 });
      if (cid === 'lamp') {
        spawnBeam(layer, bx + 22, by - 28, fx, fy, 'spotlight');
        spawnParticles(layer, fx, fy, { count: 14, kind: 'spark', color: '#fff3b0', spread: 118 });
        spawnCallout(layer, (bx + fx) / 2, by - 54, 'SPOTLIGHT!', 'special');
        await W(700);
        if (botGrip) botGrip.classList.remove('is-airborne');
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
      } else if (cid === 'quill') {
        spawnBeam(layer, bx + 28, by, fx, fy, 'ink');
        await W(320);
        if (!isAlive()) return;
        onSfx('thunk');
        shakeStage(stage, 1.22);
        spawnHitStopFlash(layer, fx, fy, '#b8ecff');
        spawnSlashArc(layer, fx, fy, { style: 'power', heavy: true });
        spawnShockwave(layer, fx, fy, '#8ce0ff', 116);
        spawnStarburst(layer, fx, fy, '#8ce0ff', 108);
        spawnParticles(layer, fx, fy, { count: 16, kind: 'ink', color: '#70d2ff', spread: 128 });
        spawnParticles(layer, fx, fy, { count: 10, kind: 'page', spread: 118 });
        updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
        spawnCallout(layer, fx, fy - 46, `-${pDmg || 3}!`, 'special');
        await triggerHitstop(stage, foeEl, D(118), { heavy: true, isPower: true });
        if (!isAlive()) return;
        recoilEl(foeEl, 36);
        if (botGrip) botGrip.classList.remove('is-airborne');
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
        await W(400);
      } else if (cid === 'hourglass') {
        spawnBeam(layer, bx, by, fx, fy, 'clock');
        spawnStarburst(layer, bx, by, '#ffb38a', 102);
        spawnProjectile(layer, bx + 26, by - 10, fx, fy - 8, { kind: 'bolt', dur: D(400), arc: -26 });
        spawnProjectile(layer, bx + 26, by + 10, fx, fy + 8, { kind: 'bolt', dur: D(440), delay: Math.round(80 * speedMult), arc: 22 });
        await W(440);
        if (!isAlive()) return;
        onSfx('hit');
        shakeStage(stage, 1.05);
        spawnHitStopFlash(layer, fx, fy, '#ffd8b0');
        spawnSlashArc(layer, fx, fy, { style: 'power', heavy: true });
        spawnStarburst(layer, fx, fy, '#ffb38a', 98);
        spawnShockwave(layer, fx, fy, '#ffb38a', 100);
        updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
        spawnCallout(layer, fx, fy - 44, `-${pDmg || 2}!`, 'special');
        spawnCallout(layer, bx, by - 54, 'EXTRA TURN!', 'special');
        await triggerHitstop(stage, foeEl, D(108), { heavy: true, isPower: true });
        if (!isAlive()) return;
        recoilEl(foeEl, 30);
        if (botGrip) botGrip.classList.remove('is-airborne');
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
        await W(400);
      } else {
        activeShield = spawnShieldDome(layer, bx + 24, by, cid === 'clasp' ? 'clasp-lock' : 'laminate-coat', { persist: true });
        spawnCallout(layer, bx, by - 52, cid === 'clasp' ? 'COUNTER-CLASP!' : 'REDIRECT!', 'special');
        await W(540);
        if (botGrip) botGrip.classList.remove('is-airborne');
        setCombatPose(botEl, '');
        triggerFootSettle(botEl, layer, bx, floorY, -1, root);
      }
    }

    if (!isAlive()) { activeShield?.fadeOut(); return; }
    await triggerPhase2IfNeeded(hpAfterPlayer);
    if (!isAlive()) { activeShield?.fadeOut(); return; }

    // ---- BEAT 2: Foe Counter-Chain 4-Stage Move + Real-Time Part Pop-Offs / Parries ----
    if (fEvents.length > 0 && prevState.next) {
      await W(140);
      if (!isAlive()) { activeShield?.fadeOut(); return; }
      const kind = prevState.next;
      const counterSpeed = speedMult * 0.65; // Snappier counter-chain windup (Section 7.4)
      const foeArmR = foeEl.querySelector('.foe-arm-r');
      const foeArmL = foeEl.querySelector('.foe-arm-l');
      const foeLegL = foeEl.querySelector('.foe-leg-l');
      const foeLegR = foeEl.querySelector('.foe-leg-r');
      let foeNeedsReturn = false;

      if (kind === 'shove') {
        // Stage 1: Paired counter coil + Stacksmith guard brace + coil pull-back
        const endTell = await playPreStrikeTell(foeEl, botEl, layer, fx, floorY, 1, counterSpeed);
        if (!isAlive()) { endTell(); activeShield?.fadeOut(); return; }
        endTell();
        await animateTrackedArc(foeEl, foeShadow, arena, layer, ar, {
          fromX: 0, toX: 20, arcY: -5, hopCount: 1, durationMs: D(115),
          tiltPeak: 9, scalePeak: 1.04, trackCamera: false, gripEl: foeGrip, originRect: fr, isAlive,
        });
        if (!isAlive()) { activeShield?.fadeOut(); return; }
        // Stage 2: Full-hall bull-charge + mid-air pose swap + crimson afterimages
        setCombatPose(foeEl, 'launch');
        setTimeout(() => { if (isAlive()) spawnDustPuff(layer, fx - foeContactX * 0.45, floorY, 1, 3); }, D(160));
        if (foeArmR) foeArmR.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-86deg)', offset: 0.25 }, { transform: 'rotate(56deg)', offset: 0.56 }, { transform: 'rotate(0deg)' }], { duration: D(840), easing: 'linear' });
        if (foeArmL) foeArmL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(46deg)', offset: 0.25 }, { transform: 'rotate(-54deg)', offset: 0.56 }, { transform: 'rotate(0deg)' }], { duration: D(840), easing: 'linear' });
        if (foeLegL) foeLegL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(34deg)', offset: 0.3 }, { transform: 'rotate(-30deg)', offset: 0.6 }, { transform: 'rotate(0deg)' }], { duration: D(840), easing: 'linear' });
        if (foeLegR) foeLegR.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-34deg)', offset: 0.3 }, { transform: 'rotate(30deg)', offset: 0.6 }, { transform: 'rotate(0deg)' }], { duration: D(840), easing: 'linear' });
        await animateTrackedArc(foeEl, foeShadow, arena, layer, ar, {
          fromX: 20, toX: -foeContactX, arcY: -34, hopCount: 2, durationMs: D(400),
          tiltPeak: -18, scalePeak: 1.15, ghostTint: 'crimson', ghostTimes: [0.22, 0.5, 0.74],
          camScale: 1.064, gripEl: foeGrip,
          onMidPose: () => setCombatPose(foeEl, 'strike'), originRect: fr, isAlive,
        });
        foeNeedsReturn = true;
      } else if (kind === 'tangle') {
        const endTell = await playPreStrikeTell(foeEl, botEl, layer, fx, floorY, 1, counterSpeed);
        if (!isAlive()) { endTell(); activeShield?.fadeOut(); return; }
        endTell();
        setCombatPose(foeEl, 'strike');
        foeEl.animate([
          { transform: 'scale(1)', easing: 'ease-in' },
          { transform: 'translateX(18px) rotate(8deg)', offset: 0.2, easing: 'ease-out' },
          { transform: 'translateX(-46px) scale(1.12, .92) rotate(-10deg)', offset: 0.46, easing: 'ease-in-out' },
          { transform: 'scale(1)' },
        ], { duration: D(760), easing: 'linear' });
        if (foeArmL) foeArmL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-56deg)', offset: 0.42 }, { transform: 'rotate(0deg)' }], { duration: D(740), easing: 'linear' });
        spawnBeam(layer, fx - 24, fy, bx + 16, by, 'tangle');
        await W(380);
        setCombatPose(foeEl, '');
      } else {
        const endTell = await playPreStrikeTell(foeEl, botEl, layer, fx, floorY, 1, counterSpeed);
        if (!isAlive()) { endTell(); activeShield?.fadeOut(); return; }
        endTell();
        setCombatPose(foeEl, 'strike');
        foeEl.animate([
          { transform: 'translateX(0) rotate(0deg)', easing: 'ease-in' },
          { transform: 'translateX(14px) rotate(8deg) scale(1.08)', offset: 0.2, easing: 'ease-out' },
          { transform: 'translateX(-48px) rotate(-16deg) scale(1.1)', offset: 0.46, easing: 'ease-in-out' },
          { transform: 'translateX(0) rotate(0deg)' },
        ], { duration: D(760), easing: 'linear' });
        if (foeArmL) foeArmL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(44deg)', offset: 0.24 }, { transform: 'rotate(-48deg)', offset: 0.48 }, { transform: 'rotate(0deg)' }], { duration: D(740), easing: 'linear' });
        for (let i = 0; i < 5; i++) {
          spawnProjectile(layer, fx - 22, fy + (i - 2) * 13, bx, by + (i - 2) * 13, {
            kind: i === 0 ? 'book' : i === 2 ? 'book2' : 'page',
            dur: D(400),
            delay: Math.round(i * 60 * speedMult),
            arc: -24 - (i % 2) * 18,
          });
        }
        await W(380);
        setCombatPose(foeEl, '');
      }

      if (!isAlive()) { activeShield?.fadeOut(); return; }

      const blocked = fEvents.some((e) => e.t === 'block' || e.t === 'miss') || (action.type === 'special' && action.id === 'compass');
      const fLost = fEvents.filter((e) => e.t === 'lost').flatMap((e) => e.parts || []);
      const healed = fEvents.some((e) => e.t === 'heal');
      const restored = fEvents.some((e) => e.t === 'restore');

      if (blocked && fLost.length === 0) {
        onSfx('clink');
        activeShield?.flareParry();
        activeShield = null;
        spawnHitStopFlash(layer, bx + 28, by, '#c9ffe0');
        spawnSlashArc(layer, bx + 26, by, { flip: true, style: 'teal' });
        spawnShockwave(layer, bx + 28, by, '#b8ecd0', 102);
        spawnStarburst(layer, bx + 28, by, '#b8ecd0', 88);
        spawnParticles(layer, bx + 28, by, { count: 12, kind: 'spark', color: '#E4B64F', spread: 96 });
        const bText = action.type === 'special' && action.id === 'compass' ? 'REDIRECTED!'
          : fEvents.some((e) => /dodge/i.test(e.text)) ? 'DODGED!'
          : fEvents.some((e) => /miss/i.test(e.text)) ? 'MISSED!'
          : fEvents.some((e) => /coil/i.test(e.text)) ? 'ABSORBED!'
          : 'BLOCKED!';
        const bFace = Number(botEl.dataset.spriteFace || 1);
        if (/dodge|miss/i.test(bText)) {
          setCombatPose(botEl, 'dodge');
          spawnParticles(layer, bx, by, { count: 10, kind: 'page', spread: 74, dur: D(500) });
          spawnDuelAfterimage(layer, ar, br, botEl, { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, face: bFace, tint: 'silver' });
          spawnDuelAfterimage(layer, ar, br, botEl, { dx: -14, dy: -40, rot: -16, sx: 0.96, sy: 1.04, face: bFace, tint: 'silver' });
          botEl.animate([
            { transform: 'translate(0, 0) rotate(0deg)', easing: 'ease-out' },
            { transform: 'translate(-20px, -62px) rotate(-24deg)', offset: 0.44, easing: 'ease-in' },
            { transform: 'translate(0, 0) rotate(0deg)' },
          ], { duration: D(600), easing: 'linear' });
          setTimeout(() => { if (isAlive()) { setCombatPose(botEl, ''); triggerFootSettle(botEl, layer, bx, floorY, -1, root); } }, D(520));
        } else {
          // Crisp braced guard micro-slide!
          setCombatPose(botEl, 'guard');
          botEl.animate([
            { transform: 'translateX(0)' },
            { transform: 'translateX(-14px) scale(1.06, .94)', offset: 0.35 },
            { transform: 'translateX(0)' },
          ], { duration: D(320), easing: 'ease-out' });
          setTimeout(() => { if (isAlive()) setCombatPose(botEl, ''); }, D(340));
        }
        spawnCallout(layer, bx, by - 50, bText, 'block');
      } else if (fLost.length > 0) {
        activeShield?.fadeOut();
        activeShield = null;
        onSfx('hit');
        shakeStage(stage, 1.15);
        spawnHitStopFlash(layer, bx, by, '#ffcece');
        spawnSlashArc(layer, bx + 10, by, { flip: true, style: 'crimson', heavy: fLost.length >= 2 });
        spawnStarburst(layer, bx, by, '#ff9c9c', 92);
        // Real-time anatomical part pop-off on impact + damped hitstop!
        detachLiveParts(botEl, layer, ar, bx, by, floorY, fLost, books, partBooks, frameId);
        spawnParticles(layer, bx, by, { count: 10, kind: 'page', spread: 96 });
        spawnCallout(layer, bx, by - 48, `-${fLost.length} PART${fLost.length === 1 ? '' : 'S'}!`, 'lost');
        await triggerHitstop(stage, botEl, D(92), { heavy: fLost.length >= 2 });
        if (!isAlive()) return;
        recoilEl(botEl, -28);
      } else if (fEvents.some((e) => e.t === 'soften')) {
        activeShield?.flareParry();
        activeShield = null;
        setCombatPose(botEl, 'guard');
        onSfx('clink');
        spawnShockwave(layer, bx + 22, by, '#b8ecd0', 84);
        spawnCallout(layer, bx, by - 48, 'SOFTENED!', 'block');
      } else {
        activeShield?.fadeOut();
        activeShield = null;
      }

      if (foeNeedsReturn && isAlive()) {
        setCombatPose(foeEl, 'recover');
        await animateTrackedArc(foeEl, foeShadow, arena, layer, ar, {
          fromX: -foeContactX, toX: 0, arcY: -34, hopCount: 1, durationMs: D(320),
          tiltPeak: 12, scalePeak: 1.03, ghostTint: 'crimson', ghostTimes: [0.4],
          camScale: 1.01, gripEl: foeGrip, originRect: fr, isAlive,
        });
        setCombatPose(foeEl, '');
        if (isAlive()) triggerFootSettle(foeEl, layer, fx, floorY, 1, root);
      }

      if (fBounceDmg > 0) {
        await W(160);
        if (!isAlive()) return;
        spawnProjectile(layer, bx + 26, by, fx, fy, { kind: 'bolt', dur: D(340), arc: -26 });
        await W(320);
        if (!isAlive()) return;
        onSfx('thunk');
        shakeStage(stage, 0.95);
        spawnHitStopFlash(layer, fx, fy);
        spawnSlashArc(layer, fx, fy, { style: 'teal' });
        spawnStarburst(layer, fx, fy, '#ffe082', 96);
        spawnShockwave(layer, fx, fy, '#ffe082', 92);
        updateMeterDom(root, nextState.hp, prevState.maxHp, foeName);
        spawnCallout(layer, fx, fy - 44, `-${fBounceDmg}!`, 'special');
        await triggerHitstop(stage, foeEl, D(84));
        if (!isAlive()) return;
        recoilEl(foeEl, 28);
        await triggerPhase2IfNeeded(nextState.hp);
        if (!isAlive()) return;
      } else if (healed) {
        updateMeterDom(root, nextState.hp, prevState.maxHp, foeName);
        spawnCallout(layer, fx, fy - 44, '+1 PAGE', 'lost');
      }

      if (restored) {
        onSfx('clink');
        spawnShockwave(layer, bx, by, '#9ff0c0', 78);
        spawnParticles(layer, bx, by + 16, { count: 14, kind: 'spark', color: '#9ff0c0', spread: 82 });
        spawnCallout(layer, bx, by - 10, 'SNAPPED BACK!', 'block');
      }

      await W(300);
    } else {
      activeShield?.fadeOut();
      activeShield = null;
    }
  } finally {
    resetTransient();
  }

  if (!isAlive()) return;

  // ---- BEAT 3: Surge or Victory ----
  if (nextState.phase === 'repair') {
    onSfx('hit');
    const sLost = b3Events.filter((e) => e.t === 'lost').flatMap((e) => e.parts || []);
    if (sLost.length) {
      detachLiveParts(botEl, layer, ar, bx, by, floorY, sLost, books, partBooks, frameId);
    }
    const label = b3Events.some((e) => e.t === 'wobbly') ? 'WOBBLING!' : 'CHAOS SURGES!';
    spawnSpeedLines(layer, 500, 'rgba(255,156,156,.42)');
    spawnCallout(layer, (bx + fx) / 2, by - 44, label, 'lost');
    spawnParticles(layer, fx, fy, { count: 18, kind: 'page', spread: 178, dur: 860 });
    shakeStage(stage, 1.15);
    await wait(780);
  } else if (nextState.phase === 'won') {
    onSfx('fanfare');
    botEl.closest?.('.bot-stage')?.classList.add('is-victory');
    setCombatPose(botEl, 'victory');
    updateMeterDom(root, 0, prevState.maxHp, foeName);
    spawnSpeedLines(layer, 580, 'rgba(255,228,130,.46)');
    spawnShockwave(layer, fx, fy, '#ffe082', 128);
    spawnStarburst(layer, fx, fy, '#ffe082', 112);

    const dogearSvg = foeEl.querySelector('.foe-dogear');
    const chaosSvg = foeEl.querySelector('.foe-chaos');
    if (dogearSvg) {
      // Dog-Ear unravels in reverse: all 6 painted parts tumble gently onto the rug!
      const scale = fr.height / 350;
      const parts = [
        { sel: '.foe-head', sp: 'foe-dogear-head', w: 108, h: 94, ox: 0, oy: -76 * scale, dx: -44, rot: -150 },
        { sel: '.foe-arm-r', sp: 'foe-dogear-arm-r', w: 92, h: 62, ox: 64 * scale, oy: -8 * scale, dx: 82, rot: 210 },
        { sel: '.foe-arm-l', sp: 'foe-dogear-arm-l', w: 92, h: 62, ox: -64 * scale, oy: -12 * scale, dx: -84, rot: -210, flip: true },
        { sel: '.foe-torso', sp: 'foe-dogear-torso', w: 110, h: 90, ox: 0, oy: 6 * scale, dx: 18, rot: 115 },
        { sel: '.foe-leg-l', sp: 'foe-dogear-leg-l', w: 54, h: 90, ox: -28 * scale, oy: 78 * scale, dx: -52, rot: -125 },
        { sel: '.foe-leg-r', sp: 'foe-dogear-leg-r', w: 60, h: 90, ox: 28 * scale, oy: 78 * scale, dx: 56, rot: 130 },
      ];
      parts.forEach((p, idx) => {
        const bone = dogearSvg.querySelector(p.sel);
        if (bone) bone.style.opacity = '0';
        const sx = fx + p.ox;
        const sy = fy + p.oy;
        const drop = Math.max(24, floorY - sy - 8);
        const el = document.createElement('div');
        el.className = 'vfx-part-pop';
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
        el.innerHTML = `<img src="${sprite(p.sp)}" width="${Math.round(p.w * Math.max(0.65, scale))}" height="${Math.round(p.h * Math.max(0.65, scale))}" alt="" draggable="false" style="${p.flip ? 'transform:scaleX(-1)' : ''}">`;
        layer.appendChild(el);
        el.animate([
          { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1, easing: 'ease-out' },
          { transform: `translate(calc(-50% + ${(p.dx * 0.55).toFixed(0)}px), calc(-50% - 54px)) scale(1.06) rotate(${(p.rot * 0.55).toFixed(0)}deg)`, opacity: 1, offset: 0.42, easing: 'ease-in' },
          { transform: `translate(calc(-50% + ${p.dx.toFixed(0)}px), calc(-50% + ${drop.toFixed(0)}px)) scale(.92) rotate(${p.rot.toFixed(0)}deg)`, opacity: 0.96, offset: 0.82, easing: 'ease-out' },
          { transform: `translate(calc(-50% + ${(p.dx * 1.06).toFixed(0)}px), calc(-50% + ${(drop - 10).toFixed(0)}px)) scale(.88) rotate(${(p.rot + 14).toFixed(0)}deg)`, opacity: 0 },
        ], { duration: 920, delay: idx * 45, easing: 'linear', fill: 'forwards' });
        setTimeout(() => { if (isAlive()) spawnDustPuff(layer, sx + p.dx, floorY, p.dx > 0 ? 1 : -1, 2); }, 720 + idx * 45);
        setTimeout(() => el.remove(), 980 + idx * 45);
      });
      const sh = dogearSvg.querySelector('.foe-shadow');
      if (sh) sh.style.opacity = '0';
    } else if (chaosSvg) {
      // Chaos's swirling whirlwind unwinds as books & golden pages drift gently back up to the shelves!
      onSfx('whoosh');
      foeEl.animate([
        { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1, easing: 'ease-out' },
        { transform: 'translate(0, -18px) scale(1.18) rotate(-32deg)', opacity: 1, offset: 0.3, easing: 'ease-in' },
        { transform: 'translate(0, -76px) scale(.18) rotate(320deg)', opacity: 0 },
      ], { duration: 920, easing: 'linear', fill: 'forwards' });
      const shelves = [
        [ar.width * 0.2, -18, 'book'],
        [ar.width * 0.44, -22, 'page'],
        [ar.width * 0.62, -26, 'book2'],
        [ar.width * 0.86, -16, 'page'],
        [ar.width * 0.32, -12, 'page'],
        [ar.width * 0.76, -24, 'book'],
      ];
      shelves.forEach(([tx, ty, kind], idx) => {
        spawnProjectile(layer, fx, fy, tx, ty, { kind, dur: 760, delay: idx * 55, arc: -48 });
      });
    }

    spawnParticles(layer, fx, fy, { count: 20, kind: 'page', spread: 168, dur: 980 });
    spawnParticles(layer, fx, fy, { count: 16, kind: 'spark', color: '#ffe082', spread: 142, dur: 940 });
    spawnCallout(layer, (bx + fx) / 2, by - 48, 'LIBRARY SAFE!', 'special');
    botEl.animate([
      { transform: 'translateY(0)' },
      { transform: 'translateY(-38px) rotate(-7deg)', offset: 0.34 },
      { transform: 'translateY(0)', offset: 0.58 },
      { transform: 'translateY(-24px) rotate(7deg)', offset: 0.8 },
      { transform: 'translateY(0)' },
    ], { duration: 980, easing: 'ease-out' });
    animateBotArms(botEl, [
      { transform: 'rotate(0deg)' }, { transform: 'rotate(-136deg)', offset: 0.4 }, { transform: 'rotate(-114deg)', offset: 0.75 }, { transform: 'rotate(0deg)' },
    ], [
      { transform: 'rotate(0deg)' }, { transform: 'rotate(136deg)', offset: 0.4 }, { transform: 'rotate(114deg)', offset: 0.75 }, { transform: 'rotate(0deg)' },
    ], 980);
    await wait(960);
  }
}

/**
 * Live ambient animations for pivotal story beats (skipped automatically under Reduce Motion):
 * - beat:reveal: 3 painted golden books levitate & converge over the alcove star sigil
 * - beat:warning: shelves rattle subtly + Chaos's fierce eyes glint in the alcove shadows with loose pages
 * - beat:wake: warm golden aura & rising sparkles bloom from the guardian's lamp eyes & core
 * - end (Sunrise): warm golden morning sunbeams shimmer across the library
 */
export function playBeatFX({ root, step, onSfx = () => {} }) {
  if (!root || !step) return;
  if (step === 'beat:reveal') {
    const bench = root.querySelector('.bench');
    if (!bench) return;
    onSfx('reveal');
    const r = bench.getBoundingClientRect();
    const cx = r.width / 2;
    const cy = r.height * 0.62;
    const ring = document.createElement('div');
    ring.className = 'beat-vfx-ring';
    ring.style.left = `${cx}px`;
    ring.style.top = `${r.height * 0.82}px`;
    bench.appendChild(ring);
    ring.animate([
      { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.12)', opacity: 0.92, offset: 0.4 },
      { transform: 'translate(-50%, -50%) scale(1.45)', opacity: 0 },
    ], { duration: 1350, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => ring.remove(), 1400);

    [[-72, -32, 'spine-0'], [0, -76, 'spine-1'], [72, -32, 'spine-2']].forEach(([ox, oy, sp], i) => {
      const b = document.createElement('div');
      b.className = 'beat-vfx-book';
      b.style.left = `${cx + ox}px`;
      b.style.top = `${cy + oy}px`;
      b.innerHTML = `<img src="${sprite(sp)}" width="30" height="54" alt="" draggable="false">`;
      bench.appendChild(b);
      b.animate([
        { transform: 'translate(-50%, 34px) scale(.5) rotate(-18deg)', opacity: 0 },
        { transform: 'translate(-50%, -18px) scale(1.12) rotate(6deg)', opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${(-ox * 0.65).toFixed(0)}px), calc(-50% + ${(48 - oy).toFixed(0)}px)) scale(.45) rotate(22deg)`, opacity: 0 },
      ], { duration: 1200, delay: i * 110, easing: 'cubic-bezier(.22,.8,.36,1)', fill: 'forwards' });
      setTimeout(() => b.remove(), 1260 + i * 110);
    });
    celebrateBench(root);
  } else if (step === 'beat:warning') {
    const bench = root.querySelector('.bench');
    const bookcase = root.querySelector('.bookcase');
    if (bookcase) {
      bookcase.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(-2px)' },
        { transform: 'translateX(0)' },
      ], { duration: 420, iterations: 2, easing: 'ease-in-out' });
    }
    if (bench) {
      const eyes = document.createElement('div');
      eyes.className = 'beat-chaos-glint';
      eyes.innerHTML = `<img src="${sprite('foe-chaos-eyes')}" width="118" height="84" alt="" draggable="false">`;
      bench.appendChild(eyes);
      eyes.animate([
        { transform: 'translate(-50%, -14px) scale(.55)', opacity: 0 },
        { transform: 'translate(-50%, 0) scale(1.08)', opacity: 0.92, offset: 0.3 },
        { transform: 'translate(-50%, 4px) scale(1)', opacity: 0.85, offset: 0.72 },
        { transform: 'translate(-50%, -10px) scale(.85)', opacity: 0 },
      ], { duration: 1850, easing: 'ease-in-out', fill: 'forwards' });
      setTimeout(() => eyes.remove(), 1900);
    }
  } else if (step === 'beat:wake') {
    onSfx('harp');
    celebrateBench(root);
  } else if (step === 'end') {
    onSfx('sunrise');
    const scene = root.querySelector('.scene-end');
    if (scene) {
      const rays = document.createElement('div');
      rays.className = 'sunrise-beams';
      rays.setAttribute('aria-hidden', 'true');
      rays.innerHTML = '<span></span><span></span><span></span>';
      scene.appendChild(rays);
    }
  }
}

/**
 * Curved parabolic book-to-bot flight showing the ACTUAL painted gouache
 * storybook spine, golden sparkle trail, and a landing rivet spark burst.
 */
export function flyPartArc({ srcEl, destEl, book, color, label, delay = 0, onLand }) {
  const s = srcEl.getBoundingClientRect();
  const d = destEl.getBoundingClientRect();
  const sx = s.left + s.width / 2;
  const sy = s.top + s.height / 2;
  const dx = d.left + d.width / 2 - sx;
  const dy = d.top + d.height / 2 - sy;
  const lift = -Math.max(76, Math.min(150, Math.abs(dx) * 0.26));

  const el = document.createElement('div');
  el.className = 'part-flyer';
  el.style.left = `${sx - 24}px`;
  el.style.top = `${sy - 46}px`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<img class="flyer-img" src="${spineSpriteFor(book || { color })}" alt="" draggable="false"><span class="flyer-tag">${label}</span>`;
  document.body.appendChild(el);

  const anim = el.animate([
    { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${(dx * 0.45).toFixed(1)}px, ${(dy * 0.45 + lift).toFixed(1)}px) rotate(${dx > 0 ? 115 : -115}deg) scale(1.12)`, opacity: 1, offset: 0.48 },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${dx > 0 ? 230 : -230}deg) scale(.48)`, opacity: 0.92 },
  ], { duration: 700, delay, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'forwards' });

  for (let i = 1; i <= 4; i++) {
    setTimeout(() => {
      const sp = document.createElement('div');
      sp.className = 'flyer-spark';
      const t = i / 5;
      const px = sx + dx * t;
      const py = sy + dy * t + lift * Math.sin(t * Math.PI);
      sp.style.left = `${px}px`;
      sp.style.top = `${py}px`;
      document.body.appendChild(sp);
      sp.animate([
        { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 1 },
        { transform: 'translate(-50%, -72%) scale(.1)', opacity: 0 },
      ], { duration: 380, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => sp.remove(), 420);
    }, delay + i * 115);
  }

  anim.onfinish = () => {
    el.remove();
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement('div');
      sp.className = 'flyer-spark';
      sp.style.left = `${d.left + d.width / 2}px`;
      sp.style.top = `${d.top + d.height / 2}px`;
      document.body.appendChild(sp);
      const a = (Math.PI * 2 * i) / 8;
      sp.animate([
        { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 1 },
        { transform: `translate(calc(-50% + ${(Math.cos(a) * 38).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * 38).toFixed(1)}px)) scale(.1)`, opacity: 0 },
      ], { duration: 360, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => sp.remove(), 400);
    }
    onLand?.();
  };
}

/** Golden sparkle celebration burst in the reading alcove when a choice/upgrade is selected. */
export function celebrateBench(root) {
  const bot = root.querySelector('.bench .bot');
  if (!bot) return;
  const r = bot.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height * 0.45;
  for (let i = 0; i < 12; i++) {
    const sp = document.createElement('div');
    sp.className = 'flyer-spark';
    sp.style.left = `${cx}px`;
    sp.style.top = `${cy}px`;
    document.body.appendChild(sp);
    const a = (Math.PI * 2 * i) / 12;
    const dist = 58 + (i % 3) * 28;
    sp.animate([
      { transform: 'translate(-50%, -50%) scale(1.35)', opacity: 1 },
      { transform: `translate(calc(-50% + ${(Math.cos(a) * dist).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * dist - 18).toFixed(1)}px)) scale(.1)`, opacity: 0 },
    ], { duration: 560, delay: i * 24, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => sp.remove(), 640);
  }
}
