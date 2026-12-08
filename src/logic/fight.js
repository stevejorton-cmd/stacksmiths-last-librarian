// Bot vs Chaos fight. Pure and deterministic: no randomness, no DOM.
//
// Each turn: the student picks one move (attack, defense, or a charged Power
// Move). Then Chaos does the attack it forecast. Hits knock book-parts off.
// Repair shelves (real shelving) snap parts back on and charge the Power Move.
//
// Fairness rules (tested for all 3,200 builds in tests/fight.test.mjs):
// - There is no losing. The bot keeps a core frame that never falls off.
// - Every fight has exactly its planned repair shelves, so every student
//   practices the same number of books.
// - Chaos scripts use Scatter, Shove and Tangle equally often.

import { ATTACK_BY_ID, DEFENSE_BY_ID, CORE_BY_ID, CHAOS_KINDS } from '../data/automaton.js';
import { PART_NAMES } from './build.js';

export const FIGHTS = {
  1: {
    id: 1,
    chaos: 'Dog-Ear',
    hp: 12,
    script: ['shove', 'scatter', 'tangle', 'scatter', 'tangle', 'shove'],
    thresholds: [8, 4],
    repairs: [{ set: 'repairFE1', size: 3 }, { set: 'repairFE2', size: 3 }],
    repairsByTrack: {
      fiction: [{ set: 'repairFE1', size: 3 }, { set: 'repairFE2', size: 3 }],
      nonfiction: [{ set: 'repairNE1', size: 3 }, { set: 'repairNE2', size: 3 }],
    },
  },
  2: {
    id: 2,
    chaos: 'Chaos',
    hp: 16,
    script: ['tangle', 'scatter', 'shove', 'shove', 'tangle', 'scatter'],
    thresholds: [11, 5],
    repairs: [{ set: 'repairD1', size: 3 }, { set: 'repairD2', size: 5 }],
    repairsByTrack: {
      fiction: [{ set: 'repairF1', size: 3 }, { set: 'repairF3', size: 5 }],
      nonfiction: [{ set: 'repairD1', size: 3 }, { set: 'repairD2', size: 5 }],
    },
  },
};

export function fightRepairsFor(fight, track = 'fiction') {
  const cfg = FIGHTS[fight];
  if (!cfg) return [];
  const t = track === 'nonfiction' ? 'nonfiction' : 'fiction';
  return cfg.repairsByTrack?.[t] || cfg.repairs;
}

/** Parts that never fall off: the bot can wobble, never break. */
export const CORE_PARTS = ['core', 'torso', 'base', 'back'];
/** Big, unmistakably visible parts knocked off at random first. */
export const PRIMARY_KNOCK = ['head', 'armL', 'armR', 'legL', 'legR', 'footL', 'footR', 'wingL', 'wingR', 'crest', 'halo', 'padL', 'padR', 'neck', 'tail'];
/** Secondary accents knocked off only if all primary parts are already gone. */
export const SECONDARY_KNOCK = ['ribbonL', 'ribbonR', 'chest', 'kneeL', 'kneeR', 'handL', 'handR', 'lamp'];
export const KNOCK_ORDER = [...PRIMARY_KNOCK, ...SECONDARY_KNOCK];
export const WOBBLY = 5;
export const ALL_BASE_PARTS = ['footL', 'footR', 'base', 'legL', 'legR', 'torso', 'core', 'back', 'armL', 'armR', 'handL', 'handR', 'neck', 'head', 'lamp'];

const clone = (s) => JSON.parse(JSON.stringify(s));

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h || 1) >>> 0;
}

function nextRand(s) {
  let t = (s.rng = ((s.rng || 1) + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createFight({ build, fight = 1, parts = ALL_BASE_PARTS, seed = null, track = 'fiction' }) {
  const cfg = FIGHTS[fight];
  const initSeed = Number.isInteger(seed) && seed > 0
    ? (seed >>> 0)
    : hashSeed(`${fight}:${build.frame}:${build.core}:${(build.attacks || []).join(',')}:${(build.defenses || []).join(',')}`);
  const s = {
    fight,
    track: track === 'nonfiction' ? 'nonfiction' : 'fiction',
    rng: initSeed,
    build: {
      frame: build.frame,
      core: build.core,
      attacks: [...(build.attacks || [])],
      defenses: [...(build.defenses || [])],
      upgrade: build.upgrade || null,
    },
    hp: cfg.hp,
    maxHp: cfg.hp,
    turn: 1,
    phase: 'choose',
    parts: [...parts],
    missing: [],
    scriptIndex: 0,
    next: cfg.script[0],
    charged: build.frame === 'pocket-reader',
    repairsDone: 0,
    repair: null,
    f: {
      glideUsed: false, silkUsed: false, hits: 0, stagger: false, nextPlus: 0, snare: false,
      lastAction: null, lastAttack: null, ramp: 0, reload: false, burrow: false,
      spotlight: false, spotPlus: false, clasp: false, redirect: false, extra: 0,
    },
  };
  return s;
}

export function isUpgraded(s, id) { return s.build.upgrade === id; }

/** Damage an attack would deal right now (before Chaos acts). */
export function attackDamage(s, id) {
  const a = ATTACK_BY_ID[id];
  const f = s.f;
  let d = 2;
  if (a.id === 'tome-drop') d = 3;
  if (a.id === 'footnote-barrage') d = f.lastAttack === 'footnote-barrage' ? Math.min(4, f.ramp + 1) : 2;
  if (a.bonusKind && a.bonusKind === s.next) d += 1;
  if (a.rule === 'afterDefend' && f.lastAction === 'defend') d += 1;
  if (a.rule === 'fullBuild' && s.missing.length === 0) d += 1;
  if (isUpgraded(s, id)) d += 1;
  if (s.build.frame === 'catalog-crane' && !f.reachUsed) d += 2;
  if (s.build.frame === 'popup-hopper' && f.lastAction === 'defend') d += 1;
  if (f.burrow) d += 2;
  if (f.spotPlus) d += 3;
  if (f.silkPlus) d += 2;
  d += f.nextPlus;
  if (f.stagger) d -= 1;
  return Math.max(1, d);
}

/** Why an attack is good right now, in kid words (or null). */
export function attackTip(s, id) {
  const a = ATTACK_BY_ID[id];
  const f = s.f;
  if (a.bonusKind && a.bonusKind === s.next) return `Chaos is about to ${CHAOS_KINDS[s.next].name}: 1 extra damage.`;
  if (a.rule === 'afterDefend' && f.lastAction === 'defend') return 'You defended last turn: 1 extra damage.';
  if (a.rule === 'fullBuild' && s.missing.length === 0) return 'No parts missing: 2 extra damage.';
  if (a.rule === 'ramp' && f.lastAttack === 'footnote-barrage') return 'Keep the barrage going: it grows.';
  return null;
}

/** What a defense would do against the forecast attack. */
export function defenseEffect(s, id) {
  const d = DEFENSE_BY_ID[id];
  const kind = s.next;
  if (d.blocks === kind) return 'block';
  if (d.softens === kind) return 'soften';
  if (d.rule === 'laminate') return kind === 'scatter' ? 'soften' : 'block';
  if (d.rule === 'mend') return 'mend';
  return 'none';
}

export function legalActions(s) {
  if (s.phase !== 'choose') return [];
  const out = [];
  for (const id of s.build.attacks) {
    const a = ATTACK_BY_ID[id];
    const ready = !(a.rule === 'reload' && s.f.reload);
    out.push({ type: 'attack', id, ready });
  }
  for (const id of s.build.defenses) out.push({ type: 'defend', id, ready: true });
  out.push({ type: 'special', id: s.build.core, ready: s.charged });
  return out;
}

function knockOff(s, n, events) {
  const lost = [];
  for (let i = 0; i < n; i++) {
    let pool = PRIMARY_KNOCK.filter((id) => s.parts.includes(id));
    if (!pool.length) pool = SECONDARY_KNOCK.filter((id) => s.parts.includes(id));
    if (!pool.length) break;
    const p = pool[Math.floor(nextRand(s) * pool.length)];
    s.parts = s.parts.filter((x) => x !== p);
    s.missing.push(p);
    lost.push(p);
  }
  if (lost.length) {
    const names = lost.map((p) => PART_NAMES[p] || p);
    const label = names.length === 1 ? `${names[0]} knocked off!` : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]} knocked off!`;
    events.push({ t: 'lost', parts: lost, text: label });
  }
  return lost;
}

function restore(s, list) {
  for (const p of list) {
    if (!s.parts.includes(p)) s.parts.push(p);
  }
  s.missing = s.missing.filter((p) => !list.includes(p));
}

function damageChaos(s, d, events, text) {
  const cfg = FIGHTS[s.fight];
  let hp = s.hp - d;
  // Planned repair shelves always happen: Chaos cannot fall before them.
  if (hp <= 0 && s.repairsDone < cfg.repairs.length) {
    hp = 1;
    s.f.forceSurge = true;
  }
  s.hp = Math.max(0, hp);
  events.push({ t: 'hit', amount: d, text });
}

function chaosActs(s, defending, events) {
  const cfg = FIGHTS[s.fight];
  const f = s.f;
  const kind = s.next;
  const K = CHAOS_KINDS[kind];
  const advance = () => {
    s.scriptIndex += 1;
    s.next = cfg.script[s.scriptIndex % cfg.script.length];
  };
  if (f.spotlight) {
    f.spotlight = false;
    events.push({ t: 'miss', text: `Spotlight! Chaos's ${K.name} misses.` });
    advance();
    return;
  }
  if (f.clasp) {
    f.clasp = false;
    events.push({ t: 'block', text: `Counter-Clasp locks out the ${K.name}.` });
    damageChaos(s, 3, events, 'Counter-Clasp hits back for 3.');
    advance();
    return;
  }
  if (f.redirect) {
    f.redirect = false;
    damageChaos(s, 3, events, `Redirect! The ${K.name} turns back on Chaos for 3.`);
    advance();
    return;
  }
  f.hits += 1;
  if (s.build.frame === 'atlas-glider' && !f.glideUsed) {
    f.glideUsed = true;
    events.push({ t: 'miss', text: `Glide! Your Stacksmith sails over the ${K.name}.` });
    advance();
    return;
  }
  if (s.build.frame === 'accordion-serpent' && f.hits % 3 === 0) {
    events.push({ t: 'block', text: `Coil! The ${K.name} sinks into the folded pages.` });
    advance();
    return;
  }
  let loss = kind === 'scatter' ? 2 : 1;
  let stagger = kind === 'shove';
  let heal = kind === 'tangle';
  if (s.build.frame === 'dictionary-golem' && kind === 'shove') { loss = 0; stagger = false; }
  if (s.build.frame === 'folio-tortoise' && kind === 'scatter') { loss = 1; damageChaos(s, 1, events, 'Hard Cover bounces 1 damage back.'); }
  if (s.build.frame === 'bookend-beetle' && kind === 'tangle') heal = false;
  let mend = false;
  let blocked = false;
  if (defending) {
    const d = DEFENSE_BY_ID[defending];
    const eff = defenseEffect(s, defending);
    if (eff === 'block') {
      loss = 0; stagger = false; heal = false; blocked = true;
    } else if (eff === 'soften') {
      if (kind === 'scatter') loss = Math.min(loss, 1);
      if (kind === 'shove') stagger = false;
      if (kind === 'tangle') heal = false;
      if (d.rule === 'laminate') { if (kind !== 'scatter') loss = 0; }
    }
    if (d.rule === 'mend') mend = true;
    if (blocked && d.rider === 'nextPlus') f.nextPlus += 1;
    if (blocked) events.push({ t: 'block', text: `${d.name} stops the ${K.name}.` });
    else if (eff === 'soften') events.push({ t: 'soften', text: `${d.name} softens the ${K.name}.` });
    if (blocked && isUpgraded(s, defending)) damageChaos(s, 1, events, `${d.up} hits back for 1.`);
  }
  if (f.snare && !blocked) { loss = Math.max(0, loss - 1); stagger = false; heal = false; events.push({ t: 'soften', text: 'The ribbon snare holds Chaos back.' }); }
  f.snare = false;
  if (!blocked) events.push({ t: 'chaos', kind, text: `Chaos uses ${K.name}.` });
  const lost = loss > 0 ? knockOff(s, loss, events) : [];
  if (s.build.frame === 'index-spider' && !f.silkUsed && lost.length >= 2) {
    f.silkUsed = true;
    restore(s, lost);
    f.silkPlus = true;
    events.push({ t: 'restore', parts: lost, text: 'Spider Silk snaps the lost parts back on. Next strike deals 2 extra.' });
  }
  if (mend && s.missing.length) {
    const back = s.missing.slice(-2);
    restore(s, back);
    events.push({ t: 'restore', parts: back, text: `Glue Mend sticks ${back.length} part${back.length > 1 ? 's' : ''} back on.` });
  }
  if (stagger) { f.stagger = true; events.push({ t: 'stagger', text: 'Staggered: your next strike deals 1 less.' }); }
  if (heal && s.hp < s.maxHp) { s.hp += 1; events.push({ t: 'heal', text: 'Chaos pulls 1 loose page back in.' }); }
  advance();
}

function checkRepair(s, events) {
  const cfg = FIGHTS[s.fight];
  const repairs = fightRepairsFor(s.fight, s.track);
  if (s.hp <= 0) return;
  if (s.repairsDone >= repairs.length) return;
  const surge = s.f.forceSurge || s.hp <= cfg.thresholds[s.repairsDone];
  const wobbly = s.missing.length >= WOBBLY;
  if (!surge && !wobbly) return;
  s.f.forceSurge = false;
  const plan = repairs[s.repairsDone];
  if (surge && s.missing.length < plan.size) {
    events.push({ t: 'surge', text: 'CHAOS SURGES! Parts fly everywhere!' });
    knockOff(s, plan.size - s.missing.length, events);
  } else {
    events.push({ t: 'wobbly', text: 'Your Stacksmith is wobbling!' });
  }
  s.phase = 'repair';
  s.repair = { set: plan.set, size: plan.size, placed: 0 };
  events.push({ t: 'repair', text: 'Repairs needed! Shelve the scattered books to snap the parts back on.' });
}

/** One full turn. Returns { state, events }. Never mutates the input. */
export function takeTurn(state, action) {
  const s = clone(state);
  const events = [];
  if (s.phase !== 'choose') return { state: s, events };
  const f = s.f;
  let defending = null;
  if (action.type === 'attack') {
    const a = ATTACK_BY_ID[action.id];
    if (!a || !s.build.attacks.includes(a.id)) return { state: s, events: [{ t: 'error', text: 'Not one of your moves.' }] };
    if (a.rule === 'reload' && f.reload) return { state: s, events: [{ t: 'error', text: `${a.name} is reloading.` }] };
    const d = attackDamage(s, a.id);
    const name = isUpgraded(s, a.id) ? a.up : a.name;
    damageChaos(s, d, events, `${name} hits for ${d}.`);
    f.ramp = a.id === 'footnote-barrage' ? (f.lastAttack === 'footnote-barrage' ? Math.min(4, f.ramp + 1) : 2) : 0;
    f.reachUsed = true;
    f.reload = a.rule === 'reload';
    if (a.rule === 'snare') f.snare = true;
    f.stagger = false; f.nextPlus = 0; f.burrow = false; f.spotPlus = false; f.silkPlus = false;
    f.lastAction = 'attack';
    f.lastAttack = a.id;
  } else if (action.type === 'defend') {
    const d = DEFENSE_BY_ID[action.id];
    if (!d || !s.build.defenses.includes(d.id)) return { state: s, events: [{ t: 'error', text: 'Not one of your moves.' }] };
    defending = d.id;
    f.reload = false;
    f.lastAction = 'defend';
    f.lastAttack = null;
    f.ramp = 0;
    events.push({ t: 'defend', text: `${isUpgraded(s, d.id) ? d.up : d.name} ready.` });
  } else if (action.type === 'special') {
    if (!s.charged) return { state: s, events: [{ t: 'error', text: 'Your Power Move is not charged yet. Repairs charge it.' }] };
    s.charged = false;
    const c = CORE_BY_ID[s.build.core];
    f.reload = false;
    events.push({ t: 'special', text: `Power Move: ${c.special}!` });
    if (c.id === 'lamp') { f.spotlight = true; f.spotPlus = true; }
    if (c.id === 'clasp') f.clasp = true;
    if (c.id === 'quill') { damageChaos(s, 3, events, 'Quick Ink splashes Chaos for 3.'); }
    if (c.id === 'compass') f.redirect = true;
    if (c.id === 'hourglass') { damageChaos(s, 2, events, 'Rewind hits for 2.'); f.extra = 1; }
    f.lastAction = 'special';
    f.lastAttack = null;
  } else {
    return { state: s, events: [{ t: 'error', text: 'Unknown action.' }] };
  }

  if (s.hp <= 0) {
    s.phase = 'won';
    events.push({ t: 'won', text: 'Chaos breaks apart into harmless loose pages!' });
    return { state: s, events };
  }
  // Rewind: after the Power Move, one more action before Chaos moves.
  if (f.extra > 0) {
    if (action.type !== 'special') f.extra -= 1;
    if (f.extra > 0) {
      events.push({ t: 'extra', text: 'Rewind: take one more action before Chaos moves.' });
      checkRepair(s, events);
      return { state: s, events };
    }
  }
  chaosActs(s, defending, events);
  if (s.hp <= 0) {
    s.phase = 'won';
    events.push({ t: 'won', text: 'Chaos breaks apart into harmless loose pages!' });
    return { state: s, events };
  }
  s.turn += 1;
  checkRepair(s, events);
  return { state: s, events };
}

/** Books needed on a repair shelf before the Power Move charges. */
export function chargeNeed(s) {
  return s.build.core === 'quill' ? 2 : (s.repair?.size || 3);
}

/** A correct book on the repair shelf: one part snaps back. */
export function repairBook(state) {
  const s = clone(state);
  if (s.phase !== 'repair' || !s.repair) return { state: s, part: null };
  const part = s.missing[s.missing.length - 1] || null;
  if (part) restore(s, [part]);
  s.repair.placed += 1;
  if (s.repair.placed >= chargeNeed(s)) s.charged = true;
  return { state: s, part };
}

/** Repair shelf complete: everything snaps back, Power Move charged. */
export function finishRepair(state) {
  const s = clone(state);
  if (s.phase !== 'repair') return s;
  restore(s, [...s.missing]);
  s.charged = true;
  s.repairsDone += 1;
  s.repair = null;
  s.phase = 'choose';
  if (s.build.frame === 'bookworm-runner') s.f.burrow = true;
  return s;
}

/**
 * A simple, consistent player used by the fairness tests and the teacher's
 * Fight Lab "auto" button: Power Move when charged, otherwise the move with
 * the best immediate value.
 */
export function suggestAction(s) {
  const acts = legalActions(s).filter((a) => a.ready);
  const special = acts.find((a) => a.type === 'special');
  if (special) return special;
  let best = null;
  let bestScore = -Infinity;
  const kind = s.next;
  const raw = { scatter: 2, shove: 1, tangle: 1 }[kind];
  for (const a of acts) {
    let score;
    if (a.type === 'attack') {
      score = attackDamage(s, a.id);
    } else {
      const eff = defenseEffect(s, a.id);
      const d = DEFENSE_BY_ID[a.id];
      score = 0;
      if (eff === 'block') score = raw * 0.6 + (kind === 'shove' ? 1 : 0) + (kind === 'tangle' ? 1 : 0) + (d.rider ? 1 : 0);
      else if (eff === 'soften') score = (kind === 'scatter' ? 0.6 : 1);
      else if (eff === 'mend') score = Math.min(2, s.missing.length + raw) * 0.6;
      score -= 0.25;
    }
    if (score > bestScore) { bestScore = score; best = a; }
  }
  return best;
}

/** Play a whole fight with suggestAction, auto-completing repairs. */
export function simulate(build, fight = 1, { maxTurns = 40 } = {}) {
  let s = createFight({ build, fight });
  let actions = 0;
  let repairs = 0;
  let books = 0;
  while (s.phase !== 'won' && actions < maxTurns) {
    if (s.phase === 'repair') {
      const size = s.repair.size;
      for (let i = 0; i < size; i++) { s = repairBook(s).state; books += 1; }
      s = finishRepair(s);
      repairs += 1;
      continue;
    }
    const a = suggestAction(s);
    s = takeTurn(s, a).state;
    actions += 1;
  }
  return { won: s.phase === 'won', actions, turns: s.turn, repairs, books, state: s };
}
