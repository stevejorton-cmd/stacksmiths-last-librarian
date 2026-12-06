// Reward ledger. The hard rule: one echo per book, one ability choice per
// completed set, forever. Undo, reload and restart cannot mint duplicates.

export function createLedger() {
  return { echoes: {}, sets: {}, choices: {} };
}

/** Award the single echo for a book. Returns { ledger, awarded }. */
export function awardEcho(ledger, setId, bookId) {
  if (ledger.echoes[bookId]) return { ledger, awarded: false };
  if (ledger.sets[setId]) return { ledger, awarded: false };
  return {
    ledger: { ...ledger, echoes: { ...ledger.echoes, [bookId]: { setId } } },
    awarded: true,
  };
}

export function echoCount(ledger, setId) {
  return Object.values(ledger.echoes).filter((e) => !setId || e.setId === setId).length;
}

/** Lock a completed set exactly once. */
export function lockSet(ledger, setId) {
  if (ledger.sets[setId]) return { ledger, locked: false };
  return { ledger: { ...ledger, sets: { ...ledger.sets, [setId]: true } }, locked: true };
}

export function isSetLocked(ledger, setId) {
  return Boolean(ledger.sets[setId]);
}

/** Record the reward choice for a locked set. Only one choice per set, ever. */
export function chooseReward(ledger, setId, optionId, allowed) {
  if (!ledger.sets[setId]) return { ledger, chosen: false, reason: 'Set not complete' };
  if (ledger.choices[setId]) return { ledger, chosen: false, reason: 'Already chosen' };
  if (allowed && !allowed.includes(optionId)) return { ledger, chosen: false, reason: 'Not an option' };
  return { ledger: { ...ledger, choices: { ...ledger.choices, [setId]: optionId } }, chosen: true };
}

/** Repair a ledger loaded from storage: drop anything malformed. */
export function sanitizeLedger(raw, knownBooks, knownSets) {
  const out = createLedger();
  if (!raw || typeof raw !== 'object') return out;
  for (const [bookId, v] of Object.entries(raw.echoes || {})) {
    if (knownBooks.has(bookId) && v && knownSets.has(v.setId)) out.echoes[bookId] = { setId: v.setId };
  }
  for (const [setId, v] of Object.entries(raw.sets || {})) if (knownSets.has(setId) && v === true) out.sets[setId] = true;
  for (const [setId, v] of Object.entries(raw.choices || {})) {
    if (out.sets[setId] && typeof v === 'string') out.choices[setId] = v;
  }
  return out;
}
