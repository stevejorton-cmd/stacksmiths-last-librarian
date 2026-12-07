// Choreographed combat animation engine & workbench tactile VFX.
// Pure Web Animations API + lightweight SVG/DOM overlays inside .arena-vfx.
// Automatically bypassed under Reduce Motion; every animation cleans up its own
// temporary nodes and cancels safely if the player navigates away.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function miniBookHTML(color = '#7a2e2e', label = '') {
  return `<div class="vfx-book" style="--c:${color}"><span class="vfx-book-pages"></span><span class="vfx-book-tag">${label}</span></div>`;
}

function spawnCallout(layer, x, y, text, tone = 'hit') {
  const el = document.createElement('div');
  el.className = `vfx-callout vfx-${tone}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.5)', opacity: 0 },
    { transform: 'translate(-50%, -70%) scale(1.18)', opacity: 1, offset: 0.22 },
    { transform: 'translate(-50%, -95%) scale(1)', opacity: 1, offset: 0.72 },
    { transform: 'translate(-50%, -125%) scale(.9)', opacity: 0 },
  ], { duration: 820, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), 860);
}

function spawnStarburst(layer, x, y, color = '#ffe082', size = 78) {
  const el = document.createElement('div');
  el.className = 'vfx-burst';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.innerHTML = `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><polygon points="50,2 60,34 94,18 72,46 98,64 64,66 72,98 48,74 22,94 34,62 2,54 32,42 16,12 44,32" fill="${color}" stroke="#241a11" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="16" fill="#fffdf4"/></svg>`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.2) rotate(-25deg)', opacity: 1 },
    { transform: 'translate(-50%, -50%) scale(1.15) rotate(12deg)', opacity: 1, offset: 0.35 },
    { transform: 'translate(-50%, -50%) scale(1.35) rotate(28deg)', opacity: 0 },
  ], { duration: 360, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 400);
}

function spawnParticles(layer, x, y, { count = 8, kind = 'page', color = '#FAF1DF', spread = 95, dur = 580 } = {}) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = `vfx-part vfx-part-${kind}`;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    if (kind === 'spark' || kind === 'ink') p.style.background = color;
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const dist = spread * (0.45 + Math.random() * 0.65);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - 18;
    const rot = (Math.random() - 0.5) * 320;
    layer.appendChild(p);
    p.animate([
      { transform: 'translate(-50%, -50%) scale(.6) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy + 26).toFixed(1)}px)) scale(1) rotate(${rot.toFixed(0)}deg)`, opacity: 0 },
    ], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    setTimeout(() => p.remove(), dur + 50);
  }
}

function spawnShieldDome(layer, x, y, defenseId) {
  const el = document.createElement('div');
  el.className = `vfx-shield vfx-shield-${defenseId}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  const visuals = {
    'shelf-wall': '<svg viewBox="0 0 120 140" width="110" height="130"><rect x="18" y="10" width="84" height="120" rx="8" fill="#5a3f28" stroke="#E4B64F" stroke-width="5"/><line x1="22" y1="50" x2="98" y2="50" stroke="#E4B64F" stroke-width="4"/><line x1="22" y1="90" x2="98" y2="90" stroke="#E4B64F" stroke-width="4"/><rect x="30" y="20" width="14" height="28" fill="#7a2e2e"/><rect x="48" y="20" width="14" height="28" fill="#2b3f63"/><rect x="66" y="20" width="16" height="28" fill="#2f5d50"/></svg>',
    'dust-jacket-cloak': '<svg viewBox="0 0 140 140" width="136" height="136"><circle cx="70" cy="70" r="60" fill="rgba(116,66,138,.3)" stroke="#e4b64f" stroke-width="4" stroke-dasharray="14 6"/></svg>',
    'laminate-coat': '<svg viewBox="0 0 140 140" width="136" height="136"><polygon points="70,8 124,38 124,102 70,132 16,102 16,38" fill="rgba(165,240,255,.26)" stroke="#b8f4ff" stroke-width="5"/></svg>',
  };
  el.innerHTML = visuals[defenseId] || '<svg viewBox="0 0 140 140" width="136" height="136"><path d="M70 10 L122 30 V74 Q122 114 70 132 Q18 114 18 74 V30 Z" fill="rgba(23,100,71,.32)" stroke="#b8ecd0" stroke-width="5"/><path d="M70 22 L110 38 V72 Q110 102 70 118 Q30 102 30 72 V38 Z" fill="none" stroke="#E4B64F" stroke-width="2.5"/></svg>';
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.06)', opacity: 1, offset: 0.2 },
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.92, offset: 0.78 },
    { transform: 'translate(-50%, -50%) scale(1.12)', opacity: 0 },
  ], { duration: 920, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 960);
}

function spawnProjectile(layer, x1, y1, x2, y2, { kind = 'page', dur = 340, delay = 0, arc = -46 } = {}) {
  const el = document.createElement('div');
  el.className = `vfx-proj vfx-proj-${kind}`;
  el.style.left = `${x1}px`;
  el.style.top = `${y1}px`;
  if (kind === 'quill') el.innerHTML = '<svg viewBox="0 0 40 20" width="38" height="18"><path d="M2 10 L36 10" stroke="#E4B64F" stroke-width="3"/><path d="M8 10 Q18 1 36 10 Q18 19 8 10 Z" fill="#FAF1DF" stroke="#241a11" stroke-width="1.6"/></svg>';
  else if (kind === 'footnote') el.innerHTML = '<svg viewBox="0 0 32 32" width="28" height="28"><circle cx="16" cy="16" r="13" fill="#E4B64F" stroke="#241a11" stroke-width="2"/><path d="M16 7 V25 M8 11 L24 21 M24 11 L8 21" stroke="#241a11" stroke-width="3" stroke-linecap="round"/></svg>';
  else if (kind === 'bolt') el.innerHTML = '<svg viewBox="0 0 36 24" width="36" height="24"><polygon points="2,12 18,2 16,10 34,12 16,14 18,22" fill="#ffe184" stroke="#241a11" stroke-width="2"/></svg>';
  else el.innerHTML = '<svg viewBox="0 0 28 34" width="26" height="32"><rect x="2" y="2" width="24" height="30" rx="2" fill="#FAF1DF" stroke="#241a11" stroke-width="2"/><path d="M7 10 H21 M7 16 H18 M7 22 H20" stroke="#baa57e" stroke-width="1.6"/></svg>';
  layer.appendChild(el);
  const dx = x2 - x1;
  const dy = y2 - y1;
  el.animate([
    { transform: 'translate(-50%, -50%) scale(.7) rotate(0deg)', opacity: 0.9 },
    { transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 + arc).toFixed(1)}px)) scale(1.1) rotate(${dx > 0 ? 180 : -180}deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(.95) rotate(${dx > 0 ? 360 : -360}deg)`, opacity: 0.95 },
  ], { duration: dur, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
  setTimeout(() => el.remove(), dur + delay + 40);
}

function spawnBeam(layer, x1, y1, x2, y2, kind = 'whip') {
  const el = document.createElement('div');
  el.className = `vfx-beam vfx-beam-${kind}`;
  const w = layer.clientWidth || 800;
  const h = layer.clientHeight || 280;
  if (kind === 'spotlight') {
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polygon points="${x1},${y1 - 14} ${x2 + 40},${y2 - 75} ${x2 + 40},${y2 + 75} ${x1},${y1 + 14}" fill="rgba(255,233,142,.42)" stroke="#ffe082" stroke-width="2.5"/></svg>`;
  } else if (kind === 'tangle') {
    const mx = (x1 + x2) / 2;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} Q${mx} ${y1 - 36} ${x2} ${y2 - 12}" fill="none" stroke="#b46c6d" stroke-width="7" stroke-linecap="round"/>
      <path d="M${x1} ${y1 + 8} Q${mx} ${y1 + 40} ${x2} ${y2 + 12}" fill="none" stroke="#8b768f" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
  } else {
    const mx = (x1 + x2) / 2;
    const stroke = kind === 'ink' ? '#70d2ff' : '#c92f39';
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <path d="M${x1} ${y1} Q${mx} ${y1 - 54} ${x2} ${y2}" fill="none" stroke="#241a11" stroke-width="11" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${mx} ${y1 - 54} ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${mx} ${y1 - 54} ${x2} ${y2}" fill="none" stroke="#ffe184" stroke-width="2" stroke-dasharray="10 8" stroke-linecap="round"/>
    </svg>`;
  }
  layer.appendChild(el);
  el.animate([
    { opacity: 0, transform: 'scaleX(.3)', transformOrigin: `${x1}px ${y1}px` },
    { opacity: 1, transform: 'scaleX(1)', transformOrigin: `${x1}px ${y1}px`, offset: 0.25 },
    { opacity: 1, transform: 'scaleX(1)', transformOrigin: `${x1}px ${y1}px`, offset: 0.72 },
    { opacity: 0, transform: 'scaleX(1.04)', transformOrigin: `${x1}px ${y1}px` },
  ], { duration: 460, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 500);
}

function spawnFallingTome(layer, fx, fy) {
  const el = document.createElement('div');
  el.className = 'vfx-tome';
  el.style.left = `${fx}px`;
  el.style.top = `${fy}px`;
  el.innerHTML = `<svg viewBox="0 0 96 64" width="94" height="62">
    <rect x="4" y="6" width="88" height="50" rx="6" fill="#7a2e2e" stroke="#241a11" stroke-width="3.5"/>
    <rect x="20" y="18" width="68" height="26" rx="2" fill="#f5ead3" stroke="#241a11" stroke-width="2"/>
    <line x1="24" y1="26" x2="84" y2="26" stroke="#c4ae86" stroke-width="2"/>
    <line x1="24" y1="36" x2="84" y2="36" stroke="#c4ae86" stroke-width="2"/>
    <rect x="4" y="6" width="20" height="50" rx="5" fill="#5e1f1f" stroke="#241a11" stroke-width="3"/>
    <rect x="17" y="8" width="4" height="46" fill="#E4B64F"/>
    <rect x="76" y="8" width="12" height="12" rx="2" fill="#E4B64F" stroke="#241a11" stroke-width="1.5"/>
  </svg>`;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%, -210px) scale(.9) rotate(-14deg)', opacity: 0 },
    { transform: 'translate(-50%, -180px) scale(1.15) rotate(-8deg)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -24px) scale(1.12, .84) rotate(4deg)', opacity: 1, offset: 0.62 },
    { transform: 'translate(-50%, -36px) scale(1) rotate(0deg)', opacity: 1, offset: 0.8 },
    { transform: 'translate(-50%, -24px) scale(.85)', opacity: 0 },
  ], { duration: 480, easing: 'cubic-bezier(.55,.06,.68,.19)', fill: 'forwards' });
  setTimeout(() => el.remove(), 520);
}

function spawnFlyingLostBooks(layer, bx, by, floorY, colors) {
  colors.forEach((col, i) => {
    const el = document.createElement('div');
    el.className = 'vfx-lost-book';
    el.style.left = `${bx}px`;
    el.style.top = `${by}px`;
    el.innerHTML = miniBookHTML(col);
    layer.appendChild(el);
    const dir = i % 2 === 0 ? -1 : 1;
    const dx = dir * (48 + i * 24);
    const drop = Math.max(40, floorY - by);
    el.animate([
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${(dx * 0.55).toFixed(0)}px), calc(-50% - 72px)) scale(1.08) rotate(${dir * 140}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${drop.toFixed(0)}px)) scale(.92) rotate(${dir * 290}deg)`, opacity: 0.95, offset: 0.88 },
      { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${(drop - 8).toFixed(0)}px)) scale(.88) rotate(${dir * 310}deg)`, opacity: 0 },
    ], { duration: 540, delay: i * 55, easing: 'cubic-bezier(.25,.5,.5,1)', fill: 'forwards' });
    setTimeout(() => el.remove(), 600 + i * 55);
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

function recoilEl(el, dx) {
  if (!el) return;
  el.animate([
    { transform: 'translateX(0) rotate(0deg)', filter: 'brightness(1)' },
    { transform: `translateX(${dx}px) rotate(${dx > 0 ? 9 : -9}deg)`, filter: 'brightness(1.85)', offset: 0.25 },
    { transform: `translateX(${-dx * 0.35}px) rotate(${dx > 0 ? -4 : 4}deg)`, filter: 'brightness(1.2)', offset: 0.65 },
    { transform: 'translateX(0) rotate(0deg)', filter: 'brightness(1)' },
  ], { duration: 360, easing: 'ease-out' });
}

function shakeStage(stage) {
  if (!stage) return;
  stage.animate([
    { transform: 'translate(0, 0)' },
    { transform: 'translate(-5px, 3px)' },
    { transform: 'translate(5px, -3px)' },
    { transform: 'translate(-3px, 2px)' },
    { transform: 'translate(0, 0)' },
  ], { duration: 220, easing: 'ease-out' });
}

/**
 * Run a choreographed 2-beat battle animation for one resolved turn.
 * Purely visual — state math was already computed deterministically by fight.js.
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

  // Split Beat 1 (player), Beat 2 (foe), and Beat 3 (surge/victory) accurately.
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

  // ---- BEAT 1: Player Action ----
  if (action.type === 'attack') {
    const id = action.id;
    onSfx('click');
    if (id === 'tome-drop') {
      botEl.animate([
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(6px) scale(1.08, .92)', offset: 0.2 },
        { transform: 'translateY(-26px) scale(.96, 1.08)', offset: 0.55 },
        { transform: 'translateY(0) scale(1)' },
      ], { duration: 420, easing: 'ease-out' });
      spawnFallingTome(layer, fx, fy);
      await wait(290);
      if (!isAlive()) return;
      onSfx('thunk');
      shakeStage(stage);
      spawnStarburst(layer, fx, fy, '#ffe082', 92);
      spawnParticles(layer, fx, fy, { count: 10, kind: 'page', spread: 105 });
      recoilEl(foeEl, 26);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 36, `-${pDmg}!`, 'hit');
      await wait(260);
    } else if (id === 'page-storm' || id === 'footnote-barrage' || id === 'quill-volley') {
      const kind = id === 'quill-volley' ? 'quill' : id === 'footnote-barrage' ? 'footnote' : 'page';
      botEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(-14px) rotate(-8deg)', offset: 0.25 },
        { transform: 'translateX(26px) rotate(10deg)', offset: 0.6 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 420, easing: 'ease-out' });
      for (let i = 0; i < 4; i++) {
        spawnProjectile(layer, bx + 28, by - 10 + (i - 1.5) * 14, fx, fy + (i - 1.5) * 12, { kind, dur: 290, delay: i * 55, arc: -26 - i * 10 });
      }
      await wait(320);
      if (!isAlive()) return;
      onSfx('hit');
      spawnStarburst(layer, fx, fy, '#ffe082', 84);
      spawnParticles(layer, fx, fy, { count: 9, kind: 'page', spread: 96 });
      recoilEl(foeEl, 22);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 36, `-${pDmg}!`, 'hit');
      await wait(240);
    } else if (id === 'bookmark-whip' || id === 'ribbon-lash') {
      botEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(36px) rotate(12deg)', offset: 0.4 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 420, easing: 'ease-out' });
      spawnBeam(layer, bx + 32, by, fx - 12, fy, 'whip');
      await wait(190);
      if (!isAlive()) return;
      onSfx('hit');
      spawnStarburst(layer, fx, fy, '#ff9898', 82);
      spawnParticles(layer, fx, fy, { count: 8, kind: 'spark', color: '#E4B64F', spread: 85 });
      recoilEl(foeEl, 24);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 38, `-${pDmg}!`, 'hit');
      if (id === 'ribbon-lash') spawnCallout(layer, fx, fy + 8, 'SNARED!', 'special');
      await wait(260);
    } else {
      // Melee hop-dash (Spine Slam, Index Strike): hop across the stage and slam!
      const hopX = Math.min(dist * 0.56, 260);
      botEl.animate([
        { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
        { transform: 'translate(-8px, 6px) scale(1.1, .88) rotate(-6deg)', offset: 0.16 },
        { transform: `translate(${(hopX * 0.6).toFixed(0)}px, -36px) scale(.96, 1.06) rotate(8deg)`, offset: 0.42 },
        { transform: `translate(${hopX.toFixed(0)}px, 0) scale(1.08, .94) rotate(14deg)`, offset: 0.56 },
        { transform: `translate(${(hopX * 0.55).toFixed(0)}px, -22px) rotate(-4deg)`, offset: 0.8 },
        { transform: 'translate(0, 0) scale(1, 1) rotate(0deg)' },
      ], { duration: 540, easing: 'cubic-bezier(.22,.8,.36,1)' });
      await wait(290);
      if (!isAlive()) return;
      onSfx('thunk');
      shakeStage(stage);
      spawnStarburst(layer, fx - 12, fy, '#ffe082', 88);
      spawnParticles(layer, fx, fy, { count: 9, kind: 'page', spread: 95 });
      recoilEl(foeEl, 26);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      if (pDmg) spawnCallout(layer, fx, fy - 36, `-${pDmg}!`, 'hit');
      await wait(270);
    }
  } else if (action.type === 'defend') {
    onSfx('clink');
    botEl.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(5px) scale(1.08, .92)', offset: 0.3 },
      { transform: 'translateY(-6px) scale(1.02)', offset: 0.7 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 360, easing: 'ease-out' });
    spawnShieldDome(layer, bx + 12, by, action.id);
    const tag = action.id === 'glue-mend' ? 'GLUE READY!' : action.id === 'page-flutter-dodge' ? 'DODGE READY!' : 'SHIELD UP!';
    spawnCallout(layer, bx, by - 44, tag, 'block');
    await wait(340);
  } else if (action.type === 'special') {
    const cid = action.id;
    onSfx('chime');
    botEl.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-22px) scale(1.1)', offset: 0.45 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (cid === 'lamp') {
      spawnBeam(layer, bx + 18, by - 26, fx, fy, 'spotlight');
      spawnCallout(layer, (bx + fx) / 2, by - 46, 'SPOTLIGHT!', 'special');
      await wait(380);
    } else if (cid === 'quill') {
      spawnBeam(layer, bx + 26, by, fx, fy, 'ink');
      await wait(190);
      if (!isAlive()) return;
      onSfx('thunk');
      spawnStarburst(layer, fx, fy, '#8ce0ff', 92);
      spawnParticles(layer, fx, fy, { count: 12, kind: 'ink', color: '#70d2ff', spread: 105 });
      recoilEl(foeEl, 28);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 38, `-${pDmg || 3}!`, 'special');
      await wait(280);
    } else if (cid === 'hourglass') {
      spawnStarburst(layer, bx, by, '#ffb38a', 96);
      spawnProjectile(layer, bx + 24, by, fx, fy, { kind: 'bolt', dur: 260, arc: -20 });
      await wait(260);
      if (!isAlive()) return;
      onSfx('hit');
      spawnStarburst(layer, fx, fy, '#ffb38a', 84);
      recoilEl(foeEl, 22);
      updateMeterDom(root, hpAfterPlayer, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 36, `-${pDmg || 2}!`, 'special');
      spawnCallout(layer, bx, by - 46, 'EXTRA TURN!', 'special');
      await wait(300);
    } else {
      spawnShieldDome(layer, bx + 14, by, 'laminate-coat');
      spawnCallout(layer, bx, by - 46, cid === 'clasp' ? 'COUNTER-CLASP!' : 'REDIRECT!', 'special');
      await wait(340);
    }
  }

  if (!isAlive()) return;

  // ---- BEAT 2: Foe Counterattack ----
  if (fEvents.length > 0 && prevState.next) {
    const kind = prevState.next;
    const lungeX = Math.min(dist * 0.44, 210);
    if (kind === 'shove') {
      foeEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(14px) rotate(6deg)', offset: 0.2 },
        { transform: `translateX(${-lungeX.toFixed(0)}px) rotate(-12deg)`, offset: 0.52 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 480, easing: 'cubic-bezier(.3,.8,.4,1)' });
    } else if (kind === 'tangle') {
      foeEl.animate([
        { transform: 'scale(1)' },
        { transform: 'translateX(-28px) scale(1.08)', offset: 0.45 },
        { transform: 'scale(1)' },
      ], { duration: 460, easing: 'ease-out' });
      spawnBeam(layer, fx - 24, fy, bx + 18, by, 'tangle');
    } else {
      foeEl.animate([
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(-34px) rotate(-14deg)', offset: 0.45 },
        { transform: 'translateX(0) rotate(0deg)' },
      ], { duration: 460, easing: 'ease-out' });
      for (let i = 0; i < 4; i++) {
        spawnProjectile(layer, fx - 20, fy + (i - 1.5) * 14, bx, by + (i - 1.5) * 14, { kind: 'page', dur: 270, delay: i * 45, arc: -24 });
      }
    }

    await wait(240);
    if (!isAlive()) return;

    const blocked = fEvents.some((e) => e.t === 'block' || e.t === 'miss') || (action.type === 'special' && action.id === 'compass');
    const fLost = fEvents.filter((e) => e.t === 'lost').flatMap((e) => e.parts || []);
    const healed = fEvents.some((e) => e.t === 'heal');
    const restored = fEvents.some((e) => e.t === 'restore');

    if (blocked && fLost.length === 0) {
      onSfx('clink');
      spawnStarburst(layer, bx + 26, by, '#b8ecd0', 76);
      spawnParticles(layer, bx + 26, by, { count: 9, kind: 'spark', color: '#E4B64F', spread: 80 });
      const bText = action.type === 'special' && action.id === 'compass' ? 'REDIRECTED!'
        : fEvents.some((e) => /dodge/i.test(e.text)) ? 'DODGED!'
        : fEvents.some((e) => /miss/i.test(e.text)) ? 'MISSED!'
        : fEvents.some((e) => /coil/i.test(e.text)) ? 'ABSORBED!'
        : 'BLOCKED!';
      spawnCallout(layer, bx, by - 44, bText, 'block');
    } else if (fLost.length > 0) {
      onSfx('hit');
      shakeStage(stage);
      recoilEl(botEl, -22);
      const lostCols = fLost.map((slot) => books[partBooks[slot]]?.color || '#7a2e2e');
      spawnFlyingLostBooks(layer, bx, by, floorY, lostCols);
      spawnParticles(layer, bx, by, { count: 7, kind: 'page', spread: 80 });
      spawnCallout(layer, bx, by - 40, `-${fLost.length} PART${fLost.length === 1 ? '' : 'S'}!`, 'lost');
    } else if (fEvents.some((e) => e.t === 'soften')) {
      onSfx('clink');
      spawnCallout(layer, bx, by - 40, 'SOFTENED!', 'block');
    }

    if (fBounceDmg > 0) {
      await wait(140);
      if (!isAlive()) return;
      spawnProjectile(layer, bx + 24, by, fx, fy, { kind: 'bolt', dur: 220, arc: -26 });
      await wait(210);
      if (!isAlive()) return;
      onSfx('thunk');
      spawnStarburst(layer, fx, fy, '#ffe082', 88);
      recoilEl(foeEl, 24);
      updateMeterDom(root, nextState.hp, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 38, `-${fBounceDmg}!`, 'special');
    } else if (healed) {
      updateMeterDom(root, nextState.hp, prevState.maxHp, foeName);
      spawnCallout(layer, fx, fy - 36, '+1 PAGE', 'lost');
    }

    if (restored) {
      onSfx('clink');
      spawnParticles(layer, bx, by + 18, { count: 10, kind: 'spark', color: '#9ff0c0', spread: 70 });
      spawnCallout(layer, bx, by - 12, 'SNAPPED BACK!', 'block');
    }

    await wait(240);
  }

  if (!isAlive()) return;

  // ---- BEAT 3: Surge or Victory ----
  if (nextState.phase === 'repair') {
    onSfx('hit');
    const sLost = b3Events.filter((e) => e.t === 'lost').flatMap((e) => e.parts || []);
    if (sLost.length) {
      const surgeCols = sLost.map((slot) => books[partBooks[slot]]?.color || '#7a2e2e');
      spawnFlyingLostBooks(layer, bx, by, floorY, surgeCols);
    }
    const label = b3Events.some((e) => e.t === 'wobbly') ? 'WOBBLING!' : 'CHAOS SURGES!';
    spawnCallout(layer, (bx + fx) / 2, by - 36, label, 'lost');
    spawnParticles(layer, fx, fy, { count: 14, kind: 'page', spread: 160, dur: 600 });
    shakeStage(stage);
    await wait(420);
  } else if (nextState.phase === 'won') {
    onSfx('chime');
    updateMeterDom(root, 0, prevState.maxHp, foeName);
    spawnParticles(layer, fx, fy, { count: 16, kind: 'page', spread: 150, dur: 760 });
    spawnCallout(layer, (bx + fx) / 2, by - 40, 'VICTORY!', 'special');
    botEl.animate([
      { transform: 'translateY(0)' },
      { transform: 'translateY(-28px) rotate(-6deg)', offset: 0.35 },
      { transform: 'translateY(0)', offset: 0.6 },
      { transform: 'translateY(-18px) rotate(6deg)', offset: 0.8 },
      { transform: 'translateY(0)' },
    ], { duration: 640, easing: 'ease-out' });
    await wait(500);
  }
}

/**
 * Curved parabolic book-to-bot flight with mini 2.5D hardcover, golden trail
 * sparkles, and a rivet spark burst on landing.
 */
export function flyPartArc({ srcEl, destEl, color, label, delay = 0, onLand }) {
  const s = srcEl.getBoundingClientRect();
  const d = destEl.getBoundingClientRect();
  const sx = s.left + s.width / 2;
  const sy = s.top + s.height / 2;
  const dx = d.left + d.width / 2 - sx;
  const dy = d.top + d.height / 2 - sy;
  const lift = -Math.max(70, Math.min(140, Math.abs(dx) * 0.25));

  const el = document.createElement('div');
  el.className = 'part-flyer';
  el.style.setProperty('--c', color);
  el.style.left = `${sx - 28}px`;
  el.style.top = `${sy - 38}px`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span class="flyer-pages"></span><span class="flyer-tag">${label}</span>`;
  document.body.appendChild(el);

  const anim = el.animate([
    { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${(dx * 0.45).toFixed(1)}px, ${(dy * 0.45 + lift).toFixed(1)}px) rotate(${dx > 0 ? 110 : -110}deg) scale(1.08)`, opacity: 1, offset: 0.48 },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${dx > 0 ? 220 : -220}deg) scale(.52)`, opacity: 0.9 },
  ], { duration: 680, delay, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'forwards' });

  // Trail sparkles along the arc
  for (let i = 1; i <= 3; i++) {
    setTimeout(() => {
      const sp = document.createElement('div');
      sp.className = 'flyer-spark';
      const t = i / 4;
      const px = sx + dx * t;
      const py = sy + dy * t + lift * Math.sin(t * Math.PI);
      sp.style.left = `${px}px`;
      sp.style.top = `${py}px`;
      document.body.appendChild(sp);
      sp.animate([
        { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1 },
        { transform: 'translate(-50%, -70%) scale(.1)', opacity: 0 },
      ], { duration: 360, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => sp.remove(), 400);
    }, delay + i * 130);
  }

  anim.onfinish = () => {
    el.remove();
    // Rivet spark burst at landing destination
    for (let i = 0; i < 6; i++) {
      const sp = document.createElement('div');
      sp.className = 'flyer-spark';
      sp.style.left = `${d.left + d.width / 2}px`;
      sp.style.top = `${d.top + d.height / 2}px`;
      document.body.appendChild(sp);
      const a = (Math.PI * 2 * i) / 6;
      sp.animate([
        { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${(Math.cos(a) * 32).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * 32).toFixed(1)}px)) scale(.1)`, opacity: 0 },
      ], { duration: 340, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => sp.remove(), 380);
    }
    onLand?.();
  };
}

/** Golden sparkle burst on the workbench when a choice/upgrade is selected. */
export function celebrateBench(root) {
  const bot = root.querySelector('.bench .bot');
  if (!bot) return;
  const r = bot.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height * 0.45;
  for (let i = 0; i < 10; i++) {
    const sp = document.createElement('div');
    sp.className = 'flyer-spark';
    sp.style.left = `${cx}px`;
    sp.style.top = `${cy}px`;
    document.body.appendChild(sp);
    const a = (Math.PI * 2 * i) / 10;
    const dist = 54 + (i % 3) * 26;
    sp.animate([
      { transform: 'translate(-50%, -50%) scale(1.3)', opacity: 1 },
      { transform: `translate(calc(-50% + ${(Math.cos(a) * dist).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * dist - 16).toFixed(1)}px)) scale(.1)`, opacity: 0 },
    ], { duration: 540, delay: i * 25, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => sp.remove(), 620);
  }
}
