// The build-as-you-shelve plan: which round builds which parts, when build
// choices pop up, and the seeded "3 random options" offers. Pure.

import { makeRng, hashString } from './rng.js';
import { FRAMES, CORES, ATTACKS, DEFENSES, NAME_FIRST, NAME_LAST, FRAME_BY_ID, CORE_BY_ID, ATTACK_BY_ID, DEFENSE_BY_ID, TRIM_BY_ID } from '../data/automaton.js';

/**
 * Rounds of shelving, never more than 7 books each. Every correct book
 * becomes the next part in `slots`. `choices` maps "after N correct books"
 * to a build choice.
 */
export const ROUNDS = {
  r1: { id: 'r1', set: 'sort3', kind: 'sort', slots: ['footL', 'footR', 'base'], choices: {}, next: 'beat:reveal' },
  r2: { id: 'r2', set: 'fic5', kind: 'shelf', slots: ['legL', 'legR', 'torso', 'core', 'back'], choices: { 2: 'frame', 4: 'core' }, next: 'beat:blueprint' },
  r3: { id: 'r3', set: 'near7', kind: 'shelf', slots: ['armL', 'armR', 'handL', 'handR', 'neck', 'head', 'lamp'], choices: { 2: 'attack', 4: 'defense', 7: 'name' }, next: 'beat:wake' },
  r5: { id: 'r5', set: 'dewey5', kind: 'shelf', slots: ['padL', 'padR', 'chest', 'kneeL', 'kneeR'], choices: { 3: 'learn' }, next: 'round:r6' },
  r6: { id: 'r6', set: 'decimal7', kind: 'shelf', slots: ['wingL', 'wingR', 'crest', 'ribbonL', 'ribbonR', 'tail', 'halo'], choices: { 7: 'upgrade' }, next: 'beat:dawn' },
};
export const ROUND_ORDER = ['r1', 'r2', 'r3', 'r5', 'r6'];

export const PART_NAMES = {
  footL: 'Left foot', footR: 'Right foot', base: 'Hip plate', legL: 'Left leg', legR: 'Right leg',
  torso: 'Body', core: 'Core', back: 'Back plate', armL: 'Left arm', armR: 'Right arm',
  handL: 'Left hand', handR: 'Right hand', neck: 'Neck', head: 'Head', lamp: 'Lamp eyes',
  padL: 'Left shoulder armor', padR: 'Right shoulder armor', chest: 'Chest plate', kneeL: 'Left knee guard', kneeR: 'Right knee guard',
  wingL: 'Left page-wing', wingR: 'Right page-wing', crest: 'Crest', ribbonL: 'Left ribbon', ribbonR: 'Right ribbon', tail: 'Tail', halo: 'Lamp halo',
};

export const BASE_PARTS = [...ROUNDS.r1.slots, ...ROUNDS.r2.slots, ...ROUNDS.r3.slots];
export const ALL_PARTS = [...BASE_PARTS, ...ROUNDS.r5.slots, ...ROUNDS.r6.slots];

export function createBuild() {
  return { frame: null, core: null, attacks: [], defenses: [], upgrade: null, name: null, trim: 'brass', parts: {}, bookSlot: {} };
}

/** Give the next free slot of a round to a correctly placed book. One part per book, ever. */
export function assignPart(build, roundId, bookId) {
  const r = ROUNDS[roundId];
  if (!r || build.bookSlot[bookId]) return { build, slot: null };
  const slot = r.slots.find((s) => !build.parts[s]);
  if (!slot) return { build, slot: null };
  return {
    build: { ...build, parts: { ...build.parts, [slot]: bookId }, bookSlot: { ...build.bookSlot, [bookId]: slot } },
    slot,
  };
}

export function partsBuilt(build, roundId) {
  return ROUNDS[roundId].slots.filter((s) => build.parts[s]).length;
}

export function nextSlot(build, roundId) {
  const r = ROUNDS[roundId];
  return r ? r.slots.find((s) => !build.parts[s]) || null : null;
}

/** Which choice (if any) is due now that `count` parts of this round exist. */
export function choiceDue(build, roundId, count, made = {}) {
  const r = ROUNDS[roundId];
  for (const [n, kind] of Object.entries(r.choices)) {
    if (count >= Number(n) && !made[`${roundId}:${kind}`]) return kind;
  }
  return null;
}

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Each student sees 3 random options per pick (seeded, so reloads match). */
export function makeOffers(seed) {
  const rng = makeRng(seed);
  return {
    frame: shuffle(FRAMES.map((f) => f.id), rng).slice(0, 3),
    core: shuffle(CORES.map((c) => c.id), rng).slice(0, 3),
    attack: shuffle(ATTACKS.map((a) => a.id), rng).slice(0, 3),
    defense: shuffle(DEFENSES.map((d) => d.id), rng).slice(0, 3),
  };
}

/** Round 5: learn a second attack OR a second defense (3 options, both kinds). */
export function learnOffers(seed, build) {
  const rng = makeRng(seed + 101);
  const atk = shuffle(ATTACKS.map((a) => a.id).filter((id) => !build.attacks.includes(id)), rng);
  const def = shuffle(DEFENSES.map((d) => d.id).filter((id) => !build.defenses.includes(id)), rng);
  return [{ type: 'attack', id: atk[0] }, { type: 'defense', id: def[0] }, rng() < 0.5 ? { type: 'attack', id: atk[1] } : { type: 'defense', id: def[1] }];
}

/** Round 6: power up one move the bot already knows. */
export function upgradeOffers(build) {
  return [...build.attacks.map((id) => ({ type: 'attack', id })), ...build.defenses.map((id) => ({ type: 'defense', id }))].slice(0, 4);
}

export function nameOffers(seed, roll = 0) {
  const rng = makeRng(seed * 7 + roll * 13 + 5);
  const firsts = shuffle(NAME_FIRST, rng);
  const lasts = shuffle(NAME_LAST, rng);
  return [0, 1, 2].map((i) => `${firsts[i]} ${lasts[i]}`);
}

/** A short ID for the Bot Card, made only from build choices. */
export function botSerial(build) {
  const f = (build.frame || 'xx').split('-').map((w) => w[0]).join('').toUpperCase();
  const c = (build.core || 'x')[0].toUpperCase();
  const h = hashString([build.frame, build.core, ...build.attacks, ...build.defenses, build.upgrade, build.trim, build.name, ...Object.values(build.parts)].join('|')).toString(16).toUpperCase().padStart(8, '0').slice(-4);
  return `SS-${f}${c}-${h}`;
}

export function validBuild(build) {
  return Boolean(FRAME_BY_ID[build.frame] && CORE_BY_ID[build.core] && build.attacks.length && build.attacks.every((a) => ATTACK_BY_ID[a]) && build.defenses.length && build.defenses.every((d) => DEFENSE_BY_ID[d]) && TRIM_BY_ID[build.trim]);
}

/** Clean a saved build: unknown ids are dropped, never trusted. */
export function sanitizeBuild(raw, knownBooks) {
  const b = createBuild();
  if (!raw || typeof raw !== 'object') return b;
  if (FRAME_BY_ID[raw.frame]) b.frame = raw.frame;
  if (CORE_BY_ID[raw.core]) b.core = raw.core;
  b.attacks = (Array.isArray(raw.attacks) ? raw.attacks : []).filter((a) => ATTACK_BY_ID[a]).slice(0, 2);
  b.defenses = (Array.isArray(raw.defenses) ? raw.defenses : []).filter((d) => DEFENSE_BY_ID[d]).slice(0, 2);
  if ([...b.attacks, ...b.defenses].includes(raw.upgrade)) b.upgrade = raw.upgrade;
  if (typeof raw.name === 'string' && /^[A-Za-z ]{3,40}$/.test(raw.name)) b.name = raw.name;
  if (TRIM_BY_ID[raw.trim]) b.trim = raw.trim;
  for (const [slot, bookId] of Object.entries(raw.parts || {})) {
    if (ALL_PARTS.includes(slot) && knownBooks.has(bookId) && !b.bookSlot[bookId]) {
      b.parts[slot] = bookId;
      b.bookSlot[bookId] = slot;
    }
  }
  return b;
}
