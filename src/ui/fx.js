// Full multi-limb choreographed Studio Ghibli gouache combat & workbench VFX
// engine. Animates articulated bot/foe bones (arms, legs, heads, wings, swirl
// layers) alongside painted WebP combat props, golden arc trails, starbursts,
// comic callouts, and painted flying books. Automatically bypassed under Reduce
// Motion; every animation cleans up its own nodes and cancels safely on exit.

import { sprite, spineSpriteFor } from './sprites.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
    { transform: 'translate(-50%, -50%) scale(.45) rotate(-8deg)', opacity: 0 },
    { transform: 'translate(-50%, -74%) scale(1.22) rotate(3deg)', opacity: 1, offset: 0.22 },
    { transform: 'translate(-50%, -96%) scale(1) rotate(-1deg)', opacity: 1, offset: 0.72 },
    { transform: 'translate(-50%, -128%) scale(.88) rotate(2deg)', opacity: 0 },
  ], { duration: 840, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), 880);
}

function spawnStarburst(layer, x, y, color = '#ffe082', size = 86) {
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
    { transform: 'translate(-50%, -50%) scale(1.2) rotate(12deg)', opacity: 1, offset: 0.35 },
    { transform: 'translate(-50%, -50%) scale(1.42) rotate(32deg)', opacity: 0 },
  ], { duration: 380, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 420);
}

function spawnShockwave(layer, x, y, color = '#ffe082') {
  const el = document.createElement('div');
  el.className = 'vfx-shock';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.borderColor = color;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0.95 },
    { transform: 'translate(-50%, -50%) scale(1.75)', opacity: 0 },
  ], { duration: 420, easing: 'cubic-bezier(.16,.84,.44,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), 460);
}

function spawnParticles(layer, x, y, { count = 10, kind = 'page', color = '#FAF1DF', spread = 105, dur = 600 } = {}) {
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
    p.animate([
      { transform: 'translate(-50%, -50%) scale(.65) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy + 28).toFixed(1)}px)) scale(1.05) rotate(${rot.toFixed(0)}deg)`, opacity: 0 },
    ], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    setTimeout(() => p.remove(), dur + 50);
  }
}

function spawnShieldDome(layer, x, y, defenseId) {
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
    el.innerHTML = `<div class="vfx-shield-aura"></div><img src="${sprite(sp)}" width="112" height="112" alt="" draggable="false">`;
  } else {
    el.innerHTML = '<svg viewBox="0 0 140 140" width="136" height="136"><polygon points="70,8 124,38 124,102 70,132 16,102 16,38" fill="rgba(165,240,255,.28)" stroke="#b8f4ff" stroke-width="5"/></svg>';
  }
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.35) rotate(-8deg)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.1) rotate(2deg)', opacity: 1, offset: 0.22 },
    { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 0.95, offset: 0.78 },
    { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 0 },
  ], { duration: 940, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 980);
}

function spawnProjectile(layer, x1, y1, x2, y2, { kind = 'page', dur = 340, delay = 0, arc = -46 } = {}) {
  const el = document.createElement('div');
  el.className = `vfx-proj vfx-proj-${kind}`;
  el.style.left = `${x1}px`;
  el.style.top = `${y1}px`;
  if (kind === 'quill') el.innerHTML = `<img src="${sprite('core-quill')}" width="46" height="46" alt="" draggable="false">`;
  else if (kind === 'footnote') el.innerHTML = `<img src="${sprite('gear-footnote')}" width="42" height="42" alt="" draggable="false">`;
  else if (kind === 'book') el.innerHTML = `<img src="${sprite('foe-chaos-book1')}" width="54" height="40" alt="" draggable="false">`;
  else if (kind === 'bolt') el.innerHTML = '<svg viewBox="0 0 36 24" width="38" height="26"><polygon points="2,12 18,2 16,10 34,12 16,14 18,22" fill="#ffe184" stroke="#241a11" stroke-width="2"/></svg>';
  else el.innerHTML = '<svg viewBox="0 0 28 34" width="28" height="34"><rect x="2" y="2" width="24" height="30" rx="2" fill="#FAF1DF" stroke="#241a11" stroke-width="2"/><path d="M7 10 H21 M7 16 H18 M7 22 H20" stroke="#baa57e" stroke-width="1.6"/></svg>';
  layer.appendChild(el);
  const dx = x2 - x1;
  const dy = y2 - y1;
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.7) rotate(0deg)', opacity: 0.92 },
    { transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 + arc).toFixed(1)}px)) scale(1.14) rotate(${dx > 0 ? 180 : -180}deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(.95) rotate(${dx > 0 ? 360 : -360}deg)`, opacity: 0.96 },
  ], { duration: dur, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), dur + delay + 40);
}

function spawnBeam(layer, x1, y1, x2, y2, kind = 'whip') {
  const el = document.createElement('div');
  el.className = `vfx-beam vfx-beam-${kind}`;
  const w = layer.clientWidth || 800;
  const h = layer.clientHeight || 280;
  if (kind === 'spotlight') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polygon points="${x1},${y1 - 14} ${x2 + 48},${y2 - 86} ${x2 + 48},${y2 + 86} ${x1},${y1 + 14}" fill="rgba(255,233,142,.46)" stroke="#ffe082" stroke-width="3"/></svg>`;
  } else if (kind === 'tangle') {
    const mx = (x1 + x2) / 2;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} Q${mx} ${y1 - 40} ${x2} ${y2 - 12}" fill="none" stroke="#b46c6d" stroke-width="8" stroke-linecap="round"/>
      <path d="M${x1} ${y1 + 8} Q${mx} ${y1 + 44} ${x2} ${y2 + 12}" fill="none" stroke="#8b768f" stroke-width="7" stroke-linecap="round"/>
    </svg>`;
  } else if (kind === 'hammer-arc') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x2 - 96} ${y2 - 115} Q${x2 + 18} ${y2 - 92} ${x2 + 28} ${y2 + 24}" fill="none" stroke="rgba(255,224,130,.75)" stroke-width="26" stroke-linecap="round"/>
      <path d="M${x2 - 96} ${y2 - 115} Q${x2 + 18} ${y2 - 92} ${x2 + 28} ${y2 + 24}" fill="none" stroke="#fff8dc" stroke-width="8" stroke-linecap="round"/>
    </svg>`;
  } else {
    const mx = (x1 + x2) / 2;
    const stroke = kind === 'ink' ? '#63c8ff' : '#c92f39';
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} Q${mx} ${y1 - 58} ${x2} ${y2}" fill="none" stroke="#241a11" stroke-width="12" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${mx} ${y1 - 58} ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="7" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${mx} ${y1 - 58} ${x2} ${y2}" fill="none" stroke="#ffe184" stroke-width="2.5" stroke-dasharray="10 8" stroke-linecap="round"/>
    </svg>`;
  }
  layer.appendChild(el);
  el.animate([
    { opacity: 0, transform: 'scaleX(.3)', transformOrigin: `${x1}px ${y1}px` },
    { opacity: 1, transform: 'scaleX(1)', transformOrigin: `${x1}px ${y1}px`, offset: 0.25 },
    { opacity: 1, transform: 'scaleX(1)', transformOrigin: `${x1}px ${y1}px`, offset: 0.72 },
    { opacity: 0, transform: 'scaleX(1.04)', transformOrigin: `${x1}px ${y1}px` },
  ], { duration: 480, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 520);
}

/** Giant painted golden Encyclopedia Hammer slamming down with golden trail! */
function spawnHammerSlam(layer, fx, fy) {
  const el = document.createElement('div');
  el.className = 'vfx-tome';
  el.style.left = `${fx}px`;
  el.style.top = `${fy}px`;
  el.innerHTML = `<img src="${sprite('gear-hammer')}" width="128" height="134" alt="" draggable="false">`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-75%, -195px) scale(.85) rotate(-85deg)', opacity: 0 },
    { transform: 'translate(-68%, -155px) scale(1.18) rotate(-65deg)', opacity: 1, offset: 0.28 },
    { transform: 'translate(-48%, -42px) scale(1.15) rotate(28deg)', opacity: 1, offset: 0.62 },
    { transform: 'translate(-44%, -50px) scale(1.02) rotate(12deg)', opacity: 1, offset: 0.82 },
    { transform: 'translate(-42%, -38px) scale(.85) rotate(20deg)', opacity: 0 },
  ], { duration: 520, easing: 'cubic-bezier(.52,.08,.68,.19)', fill: 'forwards' });
  setTimeout(() => el.remove(), 560);
}

function spawnFlyingLostBooks(layer, bx, by, floorY, lostBooks) {
  lostBooks.forEach((b, i) => {
    const el = document.createElement('div');
    el.className = 'vfx-lost-book';
    el.style.left = `${bx}px`;
    el.style.top = `${by}px`;
    el.innerHTML = miniBookHTML(b);
    layer.appendChild(el);
    const dir = i % 2 === 0 ? -1 : 1;
    const dx = dir * (52 + i * 26);
    const drop = Math.max(40, floorY - by);
    el.animate([
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${(dx * 0.55).toFixed(0)}px), calc(-50% - 76px)) scale(1.1) rotate(${dir * 150}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${drop.toFixed(0)}px)) scale(.92) rotate(${dir * 310}deg)`, opacity: 0.96, offset: 0.88 },
      { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${(drop - 8).toFixed(0)}px)) scale(.88) rotate(${dir * 330}deg)`, opacity: 0 },
    ], { duration: 560, delay: i * 55, easing: 'cubic-bezier(.25,.5,.5,1)', fill: 'forwards' });
    setTimeout(() => el.remove(), 620 + i * 55);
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
function recoilEl(el, dx) {
  if (!el) return;
  el.animate([
    { transform: 'translateX(0) scale(1, 1) rotate(0deg)', filter: 'brightness(1)' },
    { transform: `translateX(${dx}px) scale(1.18, .78) rotate(${dx > 0 ? 11 : -11}deg)`, filter: 'brightness(1.85)', offset: 0.24 },
    { transform: `translateX(${-dx * 0.3}px) scale(.94, 1.08) rotate(${dx > 0 ? -5 : 5}deg)`, filter: 'brightness(1.2)', offset: 0.62 },
    { transform: 'translateX(0) scale(1, 1) rotate(0deg)', filter: 'brightness(1)' },
  ], { duration: 400, easing: 'ease-out' });
  const head = el.querySelector('.foe-head, .bot-head, .chaos-eyes');
  if (head) {
    head.animate([
      { transform: 'rotate(0deg)' },
      { transform: `rotate(${dx > 0 ? 22 : -22}deg) translateY(-6px)`, offset: 0.3 },
      { transform: 'rotate(0deg)' },
    ], { duration: 380, easing: 'ease-out' });
  }
}

/** Animate articulated bot legs in a lively running stride while dashing across the rug. */
function animateBotStride(botEl, dur = 540) {
  const legL = botEl.querySelector('.bot-leg-l');
  const legR = botEl.querySelector('.bot-leg-r');
  if (legL) {
    legL.animate([
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-30deg)', offset: 0.22 },
      { transform: 'rotate(28deg)', offset: 0.48 },
      { transform: 'rotate(-22deg)', offset: 0.74 },
      { transform: 'rotate(0deg)' },
    ], { duration: dur, easing: 'ease-in-out' });
  }
  if (legR) {
    legR.animate([
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(30deg)', offset: 0.22 },
      { transform: 'rotate(-28deg)', offset: 0.48 },
      { transform: 'rotate(22deg)', offset: 0.74 },
      { transform: 'rotate(0deg)' },
    ], { duration: dur, easing: 'ease-in-out' });
  }
}

function animateBotArms(botEl, rFrames, lFrames, dur = 480) {
  const armR = botEl.querySelector('.bot-arm-r');
  const armL = botEl.querySelector('.bot-arm-l');
  if (armR && rFrames) armR.animate(rFrames, { duration: dur, easing: 'cubic-bezier(.22,.8,.36,1)' });
  if (armL && lFrames) armL.animate(lFrames, { duration: dur, easing: 'cubic-bezier(.22,.8,.36,1)' });
}

function shakeStage(stage) {
  if (!stage) return;
  stage.animate([
    { transform: 'translate(0, 0)' },
    { transform: 'translate(-6px, 3px)' },
    { transform: 'translate(6px, -3px)' },
    { transform: 'translate(-3px, 2px)' },
    { transform: 'translate(0, 0)' },
  ], { duration: 240, easing: 'ease-out' });
}

/**
 * Run a full multi-limb choreographed 2-beat (+ Surge/Victory Beat 3) battle
 * sequence for one resolved turn. State math stays 100% deterministic in fight.js.
 */
export async function playTurnFX({ root, prevState, nextState, action, events, books, partBooks = {}, foeName, isAlive, onSfx = () => {} }) {
  const arena = root.querySelector('.stage-arena');
  const layer = root.querySelector('.arena-vfx');
  const botEl = root.querySelector('.bot-wrap');
  const foeEl = root.querySelector('.foe-wrap');
  const stage = root.querySelector('.stage');
  if (!arena || !layer || !botEl || !foeEl) return;

  const ar = arena.getBoundingClientRect();
  const br = botEl.getBoundingClientRect();
  const fr = foeEl.getBoundingClientRect();
  const bx = br.left + br.width / 2 - ar.left;
  const by = br.top + br.height * 0.48 - ar.top;
  const fx = fr.left + fr.width / 2 - ar.left;
  const fy = fr.top + fr.height * 0.48 - ar.top;
  const floorY = Math.max(br.bottom, fr.bottom) - ar.top - 10;
  const dist = Math.max(120, fx - bx);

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

  // ---- BEAT 1: Player Multi-Limb Action ----
  if (action.type === 'attack') {
    const id = action.id;
    onSfx('click');
    if (id === 'tome-drop') {
      // Heroic two-handed overhead Encyclopedia Hammer leap-slam!
      const leapX = Math.min(dist * 0.42, 200);
      botEl.animate([
        { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
        { transform: 'translate(-10px, 8px) scale(1.12, .86) rotate(-8deg)', offset: 0.16 },
        { transform: `translate(${(leapX * 0.65).toFixed(0)}px, -54px) scale(.96, 1.08) rotate(8deg)`, offset: 0.46 },
        { transform: `translate(${leapX.toFixed(0)}px, -6px) scale(1.1, .92) rotate(14deg)`, offset: 0.62 },
        { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
      ], { duration: 600, easing: 'cubic-bezier(.22,.8,.36,1)' });
      animateBotArms(botEl, [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-135deg)', offset: 0.36 },
        { transform: 'rotate(38deg)', offset: 0.62 },
        { transform: 'rotate(0deg)' },
      ], [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(115deg)', offset: 0.36 },
        { transform: 'rotate(-24deg)', offset: 0.62 },
        { transform: 'rotate(0deg)' },
      ], 600);
      animateBotStride(botEl, 580);
      spawnHammerSlam(layer, fx, fy);
      await wait(310);
      if (!isAlive()) return;
      onSfx('thunk');
      shakeStage(stage);
      spawnBeam(layer, bx, by, fx, fy, 'hammer-arc');
      spawnShockwave(layer, fx, fy, '#ffe082');
      spawnStarburst(layer, fx, fy, '#ffe082', 98);
      spawnParticles(layer, fx, fy, { count: 12, kind: 'page', spread: 118 });
      spawnParticles(layer, fx, fy, { count: 8, kind: 'spark', color: '#ffe082', spread: 95 });
      recoilEl(foeEl, 28);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 42, `-${pDmg}!`, 'hit');
      await wait(280);
    } else if (id === 'page-storm' || id === 'footnote-barrage' || id === 'quill-volley') {
      const kind = id === 'quill-volley' ? 'quill' : id === 'footnote-barrage' ? 'footnote' : 'book';
      botEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(-16px) rotate(-10deg)', offset: 0.25 },
        { transform: 'translateX(28px) rotate(12deg)', offset: 0.6 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 460, easing: 'ease-out' });
      animateBotArms(botEl, [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-95deg)', offset: 0.25 },
        { transform: 'rotate(24deg)', offset: 0.6 },
        { transform: 'rotate(0deg)' },
      ], [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(45deg)', offset: 0.35 },
        { transform: 'rotate(0deg)' },
      ], 460);
      for (let i = 0; i < 4; i++) {
        spawnProjectile(layer, bx + 32, by - 12 + (i - 1.5) * 14, fx, fy + (i - 1.5) * 12, { kind: i === 0 && kind === 'book' ? 'book' : kind === 'book' ? 'page' : kind, dur: 300, delay: i * 55, arc: -28 - i * 10 });
      }
      await wait(330);
      if (!isAlive()) return;
      onSfx('hit');
      spawnShockwave(layer, fx, fy, '#ffe082');
      spawnStarburst(layer, fx, fy, '#ffe082', 88);
      spawnParticles(layer, fx, fy, { count: 10, kind: 'page', spread: 102 });
      recoilEl(foeEl, 24);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 40, `-${pDmg}!`, 'hit');
      await wait(250);
    } else if (id === 'bookmark-whip' || id === 'ribbon-lash') {
      botEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(-14px) rotate(-10deg)', offset: 0.18 },
        { transform: 'translateX(40px) rotate(14deg)', offset: 0.44 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 460, easing: 'ease-out' });
      animateBotArms(botEl, [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-118deg)', offset: 0.2 },
        { transform: 'rotate(28deg)', offset: 0.48 },
        { transform: 'rotate(0deg)' },
      ], null, 460);
      spawnBeam(layer, bx + 36, by, fx - 12, fy, 'whip');
      await wait(200);
      if (!isAlive()) return;
      onSfx('hit');
      spawnStarburst(layer, fx, fy, '#ff9898', 86);
      spawnParticles(layer, fx, fy, { count: 10, kind: 'spark', color: '#E4B64F', spread: 92 });
      recoilEl(foeEl, 26);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 40, `-${pDmg}!`, 'hit');
      if (id === 'ribbon-lash') spawnCallout(layer, fx, fy + 10, 'SNARED!', 'special');
      await wait(260);
    } else {
      // Melee running hop-dash (Spine Slam, Index Strike): alternating pumping legs + arm thrust + springy hop back!
      const hopX = Math.min(dist * 0.58, 270);
      botEl.animate([
        { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
        { transform: 'translate(-10px, 6px) scale(1.1, .88) rotate(-8deg)', offset: 0.15 },
        { transform: `translate(${(hopX * 0.58).toFixed(0)}px, -38px) scale(.96, 1.06) rotate(10deg)`, offset: 0.4 },
        { transform: `translate(${hopX.toFixed(0)}px, 0) scale(1.1, .92) rotate(16deg)`, offset: 0.56 },
        { transform: `translate(${(hopX * 0.52).toFixed(0)}px, -26px) rotate(-6deg)`, offset: 0.8 },
        { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
      ], { duration: 580, easing: 'cubic-bezier(.22,.8,.36,1)' });
      animateBotStride(botEl, 560);
      animateBotArms(botEl, [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-75deg)', offset: 0.25 },
        { transform: 'rotate(-24deg)', offset: 0.56 },
        { transform: 'rotate(0deg)' },
      ], [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(36deg)', offset: 0.45 },
        { transform: 'rotate(0deg)' },
      ], 560);
      await wait(300);
      if (!isAlive()) return;
      onSfx('thunk');
      shakeStage(stage);
      spawnShockwave(layer, fx - 10, fy, '#ffe082');
      spawnStarburst(layer, fx - 12, fy, '#ffe082', 92);
      spawnParticles(layer, fx, fy, { count: 10, kind: 'page', spread: 100 });
      recoilEl(foeEl, 28);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 40, `-${pDmg}!`, 'hit');
      await wait(280);
    }
  } else if (action.type === 'defend') {
    onSfx('clink');
    botEl.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(8px) scale(1.1, .88)', offset: 0.28 },
      { transform: 'translateY(-6px) scale(1.02)', offset: 0.68 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 400, easing: 'ease-out' });
    animateBotArms(botEl, null, [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(68deg)', offset: 0.3 },
      { transform: 'rotate(54deg)', offset: 0.78 },
      { transform: 'rotate(0deg)' },
    ], 560);
    spawnShieldDome(layer, bx + 20, by, action.id);
    const tag = action.id === 'glue-mend' ? 'GLUE READY!' : action.id === 'page-flutter-dodge' ? 'DODGE READY!' : 'SHIELD UP!';
    spawnCallout(layer, bx, by - 48, tag, 'block');
    await wait(360);
  } else if (action.type === 'special') {
    const cid = action.id;
    onSfx('chime');
    botEl.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-28px) scale(1.12)', offset: 0.42 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
    animateBotArms(botEl, [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-118deg)', offset: 0.4 },
      { transform: 'rotate(0deg)' },
    ], [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(118deg)', offset: 0.4 },
      { transform: 'rotate(0deg)' },
    ], 520);
    spawnShockwave(layer, bx, by, '#ffe082');
    if (cid === 'lamp') {
      spawnBeam(layer, bx + 20, by - 26, fx, fy, 'spotlight');
      spawnCallout(layer, (bx + fx) / 2, by - 50, 'SPOTLIGHT!', 'special');
      await wait(400);
    } else if (cid === 'quill') {
      spawnBeam(layer, bx + 28, by, fx, fy, 'ink');
      await wait(190);
      if (!isAlive()) return;
      onSfx('thunk');
      spawnShockwave(layer, fx, fy, '#8ce0ff');
      spawnStarburst(layer, fx, fy, '#8ce0ff', 96);
      spawnParticles(layer, fx, fy, { count: 14, kind: 'ink', color: '#70d2ff', spread: 112 });
      recoilEl(foeEl, 30);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 40, `-${pDmg || 3}!`, 'special');
      await wait(290);
    } else if (cid === 'hourglass') {
      spawnStarburst(layer, bx, by, '#ffb38a', 98);
      spawnProjectile(layer, bx + 24, by, fx, fy, { kind: 'bolt', dur: 260, arc: -22 });
      await wait(260);
      if (!isAlive()) return;
      onSfx('hit');
      spawnStarburst(layer, fx, fy, '#ffb38a', 88);
      recoilEl(foeEl, 24);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 40, `-${pDmg || 2}!`, 'special');
      spawnCallout(layer, bx, by - 50, 'EXTRA TURN!', 'special');
      await wait(310);
    } else {
      spawnShieldDome(layer, bx + 18, by, cid === 'clasp' ? 'clasp-lock' : 'laminate-coat');
      spawnCallout(layer, bx, by - 50, cid === 'clasp' ? 'COUNTER-CLASP!' : 'REDIRECT!', 'special');
      await wait(360);
    }
  }

  if (!isAlive()) return;

  // ---- BEAT 2: Foe Multi-Limb Counterattack ----
  if (fEvents.length > 0 && prevState.next) {
    const kind = prevState.next;
    const lungeX = Math.min(dist * 0.46, 220);
    const foeArmR = foeEl.querySelector('.foe-arm-r');
    const foeArmL = foeEl.querySelector('.foe-arm-l');
    const foeLegL = foeEl.querySelector('.foe-leg-l');
    const foeLegR = foeEl.querySelector('.foe-leg-r');

    if (kind === 'shove') {
      foeEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(18px) rotate(8deg)', offset: 0.2 },
        { transform: `translateX(${-lungeX.toFixed(0)}px) rotate(-14deg)`, offset: 0.52 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 500, easing: 'cubic-bezier(.3,.8,.4,1)' });
      if (foeArmR) foeArmR.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-75deg)', offset: 0.22 }, { transform: 'rotate(45deg)', offset: 0.54 }, { transform: 'rotate(0deg)' }], { duration: 500 });
      if (foeLegL) foeLegL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(26deg)', offset: 0.35 }, { transform: 'rotate(-20deg)', offset: 0.65 }, { transform: 'rotate(0deg)' }], { duration: 500 });
      if (foeLegR) foeLegR.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-26deg)', offset: 0.35 }, { transform: 'rotate(20deg)', offset: 0.65 }, { transform: 'rotate(0deg)' }], { duration: 500 });
    } else if (kind === 'tangle') {
      foeEl.animate([
        { transform: 'scale(1)' },
        { transform: 'translateX(-32px) scale(1.1, .94) rotate(-6deg)', offset: 0.45 },
        { transform: 'scale(1)' },
      ], { duration: 480, easing: 'ease-out' });
      if (foeArmL) foeArmL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-42deg)', offset: 0.4 }, { transform: 'rotate(0deg)' }], { duration: 460 });
      spawnBeam(layer, fx - 24, fy, bx + 18, by, 'tangle');
    } else {
      foeEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(-38px) rotate(-14deg) scale(1.06)', offset: 0.45 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 480, easing: 'ease-out' });
      if (foeArmL) foeArmL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(38deg)', offset: 0.25 }, { transform: 'rotate(-38deg)', offset: 0.5 }, { transform: 'rotate(0deg)' }], { duration: 460 });
      for (let i = 0; i < 4; i++) {
        spawnProjectile(layer, fx - 22, fy + (i - 1.5) * 14, bx, by + (i - 1.5) * 14, { kind: i === 0 ? 'book' : 'page', dur: 280, delay: i * 48, arc: -26 });
      }
    }

    await wait(250);
    if (!isAlive()) return;

    const blocked = fEvents.some((e) => e.t === 'block' || e.t === 'miss') || (action.type === 'special' && action.id === 'compass');
    const fLost = fEvents.filter((e) => e.t === 'lost').flatMap((e) => e.parts || []);
    const healed = fEvents.some((e) => e.t === 'heal');
    const restored = fEvents.some((e) => e.t === 'restore');

    if (blocked && fLost.length === 0) {
      onSfx('clink');
      spawnShockwave(layer, bx + 26, by, '#b8ecd0');
      spawnStarburst(layer, bx + 26, by, '#b8ecd0', 80);
      spawnParticles(layer, bx + 26, by, { count: 10, kind: 'spark', color: '#E4B64F', spread: 85 });
      const bText = action.type === 'special' && action.id === 'compass' ? 'REDIRECTED!'
        : fEvents.some((e) => /dodge/i.test(e.text)) ? 'DODGED!'
        : fEvents.some((e) => /miss/i.test(e.text)) ? 'MISSED!'
        : fEvents.some((e) => /coil/i.test(e.text)) ? 'ABSORBED!'
        : 'BLOCKED!';
      if (/dodge|miss/i.test(bText)) {
        botEl.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-36px) rotate(-14deg)', offset: 0.45 }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' });
      }
      spawnCallout(layer, bx, by - 46, bText, 'block');
    } else if (fLost.length > 0) {
      onSfx('hit');
      shakeStage(stage);
      recoilEl(botEl, -24);
      const lostObjs = fLost.map((slot) => books[partBooks[slot]] || { id: slot, color: '#7a2e2e' });
      spawnFlyingLostBooks(layer, bx, by, floorY, lostObjs);
      spawnParticles(layer, bx, by, { count: 8, kind: 'page', spread: 86 });
      spawnCallout(layer, bx, by - 44, `-${fLost.length} PART${fLost.length === 1 ? '' : 'S'}!`, 'lost');
    } else if (fEvents.some((e) => e.t === 'soften')) {
      onSfx('clink');
      spawnCallout(layer, bx, by - 44, 'SOFTENED!', 'block');
    }

    if (fBounceDmg > 0) {
      await wait(140);
      if (!isAlive()) return;
      spawnProjectile(layer, bx + 24, by, fx, fy, { kind: 'bolt', dur: 220, arc: -26 });
      await wait(210);
      if (!isAlive()) return;
      onSfx('thunk');
      spawnStarburst(layer, fx, fy, '#ffe082', 92);
      recoilEl(foeEl, 26);
      updateMeterDom(root, nextState.hp, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 40, `-${fBounceDmg}!`, 'special');
    } else if (healed) {
      updateMeterDom(root, nextState.hp, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 40, '+1 PAGE', 'lost');
    }

    if (restored) {
      onSfx('clink');
      spawnParticles(layer, bx, by + 18, { count: 12, kind: 'spark', color: '#9ff0c0', spread: 75 });
      spawnCallout(layer, bx, by - 12, 'SNAPPED BACK!', 'block');
    }

    await wait(250);
  }

  if (!isAlive()) return;

  // ---- BEAT 3: Surge or Victory ----
  if (nextState.phase === 'repair') {
    onSfx('hit');
    const sLost = b3Events.filter((e) => e.t === 'lost').flatMap((e) => e.parts || []);
    if (sLost.length) {
      const surgeBooks = sLost.map((slot) => books[partBooks[slot]] || { id: slot, color: '#7a2e2e' });
      spawnFlyingLostBooks(layer, bx, by, floorY, surgeBooks);
    }
    const label = b3Events.some((e) => e.t === 'wobbly') ? 'WOBBLING!' : 'CHAOS SURGES!';
    spawnCallout(layer, (bx + fx) / 2, by - 40, label, 'lost');
    spawnParticles(layer, fx, fy, { count: 16, kind: 'page', spread: 170, dur: 620 });
    shakeStage(stage);
    await wait(440);
  } else if (nextState.phase === 'won') {
    onSfx('chime');
    updateMeterDom(root, 0, prevState.maxHp, foeName);
    spawnShockwave(layer, fx, fy, '#ffe082');
    spawnParticles(layer, fx, fy, { count: 18, kind: 'page', spread: 160, dur: 780 });
    spawnCallout(layer, (bx + fx) / 2, by - 44, 'VICTORY!', 'special');
    botEl.animate([
      { transform: 'translateY(0)' },
      { transform: 'translateY(-32px) rotate(-6deg)', offset: 0.35 },
      { transform: 'translateY(0)', offset: 0.6 },
      { transform: 'translateY(-20px) rotate(6deg)', offset: 0.8 },
      { transform: 'translateY(0)' },
    ], { duration: 660, easing: 'ease-out' });
    animateBotArms(botEl, [
      { transform: 'rotate(0deg)' }, { transform: 'rotate(-130deg)', offset: 0.4 }, { transform: 'rotate(-110deg)', offset: 0.75 }, { transform: 'rotate(0deg)' },
    ], [
      { transform: 'rotate(0deg)' }, { transform: 'rotate(130deg)', offset: 0.4 }, { transform: 'rotate(110deg)', offset: 0.75 }, { transform: 'rotate(0deg)' },
    ], 660);
    await wait(520);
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

/** Golden sparkle celebration burst on the workbench when a choice/upgrade is selected. */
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
