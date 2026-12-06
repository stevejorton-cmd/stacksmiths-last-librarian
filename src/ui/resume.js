// Which step a saved session reopens at. Pure, so it is unit-tested in Node.

/** Steps that cannot be restored mid-way (live duels, tools) resume at a safe point. */
export function resumable(step) {
  if (!step) return 'title';
  const m = /^duel:(\d)$/.exec(step);
  if (m) return `duel-intro:${m[1]}`;
  if (step === 'lab' || step === 'print') return 'title';
  return step;
}
