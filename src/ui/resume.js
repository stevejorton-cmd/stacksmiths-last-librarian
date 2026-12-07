// Which step a saved session reopens at. Pure, so it is unit-tested in Node.

/** Steps that cannot be restored mid-way (live fights, tools) resume at a safe point. */
export function resumable(step) {
  if (!step) return 'title';
  const m = /^fight:(\d)$/.exec(step);
  if (m) return `ready:${m[1]}`;
  if (step === 'audit') return 'end';
  if (step === 'lab' || step === 'print') return 'title';
  return step;
}
