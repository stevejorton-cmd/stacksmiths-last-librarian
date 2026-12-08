// The build-as-you-shelve plan: which round builds which parts, when build
// choices pop up, and the seeded "3 random options" offers. Pure.

import { makeRng, hashString } from './rng.js';
import { FRAMES, CORES, ATTACKS, DEFENSES, NAME_FIRST, NAME_LAST, FRAME_BY_ID, CORE_BY_ID, ATTACK_BY_ID, DEFENSE_BY_ID, TRIM_BY_ID } from '../data/automaton.js';

export const TRACKS = ['fiction', 'nonfiction'];

/**
 * 7 rounds per track (Fiction or Nonfiction), never more than 7 books each:
 * - Rounds 1-5: EMPTY sorting cart (3 -> 4 -> 5 -> 6 -> 7 books = 25 physical parts).
 * - Rounds 6-7: STOCKED library shelf with books already on it (5 -> 7 books),
 *   charging and snapping on the final Crown Crest & Lamp Halo (27 total SVG parts).
 */
export const ROUNDS = {
  r1: { id: 'r1', sets: { fiction: 'ficE1', nonfiction: 'dewE1' }, set: 'ficE1', kind: 'shelf', emptyStart: true, count: 3, slots: ['footL', 'footR', 'base'], choices: {}, next: 'beat:reveal' },
  r2: { id: 'r2', sets: { fiction: 'ficE2', nonfiction: 'dewE2' }, set: 'ficE2', kind: 'shelf', emptyStart: true, count: 4, slots: ['legL', 'legR', 'torso', 'core'], choices: { 2: 'frame', 4: 'core' }, next: 'round:r3' },
  r3: { id: 'r3', sets: { fiction: 'ficE3', nonfiction: 'dewE3' }, set: 'ficE3', kind: 'shelf', emptyStart: true, count: 5, slots: ['back', 'armL', 'armR', 'handL', 'handR'], choices: { 2: 'attack', 5: 'defense' }, next: 'round:r4' },
  r4: { id: 'r4', sets: { fiction: 'ficE4', nonfiction: 'dewE4' }, set: 'ficE4', kind: 'shelf', emptyStart: true, count: 6, slots: ['kneeL', 'kneeR', 'padL', 'padR', 'chest', 'neck'], choices: {}, next: 'round:r5' },
  r5: { id: 'r5', sets: { fiction: 'ficE5', nonfiction: 'dewE5' }, set: 'ficE5', kind: 'shelf', emptyStart: true, count: 7, slots: ['ribbonL', 'ribbonR', 'tail', 'wingL', 'wingR', 'head', 'lamp'], choices: { 7: 'name' }, next: 'beat:wake' },
  r6: { id: 'r6', sets: { fiction: 'fic5', nonfiction: 'dewey5' }, set: 'fic5', kind: 'shelf', emptyStart: false, count: 5, slots: ['crest'], chargeLabel: 'Crown Crest', choices: { 3: 'learn' }, next: 'round:r7' },
  r7: { id: 'r7', sets: { fiction: 'near7', nonfiction: 'decimal7' }, set: 'near7', kind: 'shelf', emptyStart: false, count: 7, slots: ['halo'], chargeLabel: 'Lamp Halo', choices: { 7: 'upgrade' }, next: 'beat:dawn' },
};
export const ROUND_ORDER = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'];

export function roundSetId(roundId, track = 'fiction') {
  const r = ROUNDS[roundId];
  if (!r) return null;
  return r.sets?.[track === 'nonfiction' ? 'nonfiction' : 'fiction'] || r.set;
}

export const PART_NAMES = {
  footL: 'Left foot', footR: 'Right foot', base: 'Hip plate', legL: 'Left leg', legR: 'Right leg',
  torso: 'Body', core: 'Core', back: 'Back plate', armL: 'Left arm', armR: 'Right arm',
  handL: 'Left hand', handR: 'Right hand', neck: 'Neck', head: 'Head', lamp: 'Lamp eyes',
  padL: 'Left shoulder armor', padR: 'Right shoulder armor', chest: 'Chest plate', kneeL: 'Left knee guard', kneeR: 'Right knee guard',
  wingL: 'Left page-wing', wingR: 'Right page-wing', crest: 'Crown crest', ribbonL: 'Left ribbon', ribbonR: 'Right ribbon', tail: 'Tail', halo: 'Lamp halo',
};

export const BASE_PARTS = [...ROUNDS.r1.slots, ...ROUNDS.r2.slots, ...ROUNDS.r3.slots, ...ROUNDS.r4.slots, ...ROUNDS.r5.slots];
export const ALL_PARTS = [...BASE_PARTS, ...ROUNDS.r6.slots, ...ROUNDS.r7.slots];

export function createBuild() {
  return { frame: null, core: null, attacks: [], defenses: [], upgrade: null, name: null, trim: 'brass', parts: {}, bookSlot: {}, gilded: {} };
}

export function isBookCredited(build, bookId) {
  return Boolean(build?.bookSlot?.[bookId] || build?.gilded?.[bookId]);
}

export function totalBooksBuilt(build) {
  return Object.keys(build?.bookSlot || {}).length + Object.keys(build?.gilded || {}).length;
}

/**
 * Credit the next step of a round to a correctly placed book. One credit per book, ever.
 * On rounds where `count > slots.length` (stocked-shelf upgrade rounds), early books
 * gild/charge the final crest or halo, and the final book snaps the physical slot on.
 */
export function assignPart(build, roundId, bookId) {
  const r = ROUNDS[roundId];
  if (!r || isBookCredited(build, bookId)) return { build, slot: null, chargeSlot: null, charged: false };
  const builtCount = partsBuilt(build, roundId);
  if (builtCount >= r.count) return { build, slot: null, chargeSlot: null, charged: false };
  const freeSlots = r.slots.filter((s) => !build.parts[s]);
  const booksLeftAfterThis = r.count - builtCount - 1;
  if (booksLeftAfterThis >= freeSlots.length) {
    return {
      build: { ...build, gilded: { ...(build.gilded || {}), [bookId]: roundId } },
      slot: null,
      chargeSlot: freeSlots[0] || r.slots[0] || 'core',
      charged: true,
    };
  }
  const slot = freeSlots[0];
  if (!slot) return { build, slot: null, chargeSlot: null, charged: false };
  return {
    build: { ...build, parts: { ...build.parts, [slot]: bookId }, bookSlot: { ...build.bookSlot, [bookId]: slot } },
    slot,
    chargeSlot: null,
    charged: false,
  };
}

export function partsBuilt(build, roundId) {
  const r = ROUNDS[roundId];
  if (!r) return 0;
  const phys = r.slots.filter((s) => build.parts?.[s]).length;
  const gild = Object.values(build.gilded || {}).filter((rid) => rid === roundId).length;
  return phys + gild;
}

export function nextSlot(build, roundId) {
  const r = ROUNDS[roundId];
  return r ? r.slots.find((s) => !build.parts[s]) || null : null;
}

/** Which choice (if any) is due now that `count` books of this round are built. */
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

/** Round 6: learn a second strike OR a second defense (3 options, both kinds). */
export function learnOffers(seed, build) {
  const rng = makeRng(seed + 101);
  const atk = shuffle(ATTACKS.map((a) => a.id).filter((id) => !build.attacks.includes(id)), rng);
  const def = shuffle(DEFENSES.map((d) => d.id).filter((id) => !build.defenses.includes(id)), rng);
  return [{ type: 'attack', id: atk[0] }, { type: 'defense', id: def[0] }, rng() < 0.5 ? { type: 'attack', id: atk[1] } : { type: 'defense', id: def[1] }];
}

/** Round 7: power up one move the bot already knows. */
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
  const h = hashString([build.frame, build.core, ...build.attacks, ...build.defenses, build.upgrade, build.trim, build.name, ...Object.values(build.parts), ...Object.keys(build.gilded || {})].join('|')).toString(16).toUpperCase().padStart(8, '0').slice(-4);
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
  for (const [bookId, rid] of Object.entries(raw.gilded || {})) {
    if (ROUNDS[rid] && knownBooks.has(bookId) && !b.bookSlot[bookId] && !b.gilded[bookId]) {
      b.gilded[bookId] = rid;
    }
  }
  return b;
}
