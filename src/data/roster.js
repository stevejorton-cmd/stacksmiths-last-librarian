// Data-driven roster: 10 automaton bodies x 6 two-move power kits = 60 builds.
// Each body changes one movement, positioning, or defensive rule (read by the
// duel engine through `rules`). Each kit is two moves that change a duel
// decision. Snap points drive the workshop silhouette.
//
// Tiles referenced by rules: '_' gap, 'n' narrow shortcut, 'L' marked ledge,
// 'b' low barrier, 'm' marked (closed) shortcut, '#' shelf.

const P = (id, label, x, y, rot = 0) => ({ id, label, x, y, rot });

export const BODIES = [
  {
    id: 'atlas-glider',
    name: 'Atlas Glider',
    tier: 'starter',
    rule: 'Crosses a gap: Step can glide over one gap square in a straight line.',
    short: 'Glides over one gap square.',
    rules: { crossGap: true },
    snaps: [P('head', 'Head', 100, 40), P('wingL', 'Left wing', 38, 92, 90), P('wingR', 'Right wing', 162, 92, 90), P('legL', 'Left leg', 78, 196), P('legR', 'Right leg', 122, 196), P('tail', 'Tail', 100, 228, 90)],
  },
  {
    id: 'dictionary-golem',
    name: 'Dictionary Golem',
    tier: 'starter',
    rule: 'Resists shoves: an ordinary shove cannot move it. Only a wound-up Slam pushes it, and only 1 square.',
    short: 'Ordinary shoves do not move it.',
    rules: { shoveResist: 1 },
    snaps: [P('head', 'Head', 100, 34), P('armL', 'Left arm', 42, 112), P('armR', 'Right arm', 158, 112), P('shell', 'Back plate', 100, 150, 90), P('legL', 'Left leg', 76, 200), P('legR', 'Right leg', 124, 200)],
  },
  {
    id: 'bookworm-runner',
    name: 'Bookworm Runner',
    tier: 'expansion',
    rule: 'Turns corners efficiently: Step can go 2 squares if it turns exactly one corner.',
    short: 'L-shaped 2-square steps.',
    rules: { cornerStep: true },
    snaps: [P('head', 'Head', 40, 120), P('seg1', 'Segment 1', 76, 130, 90), P('seg2', 'Segment 2', 112, 140, 90), P('seg3', 'Segment 3', 148, 130, 90), P('legL', 'Front feet', 70, 196), P('legR', 'Back feet', 140, 196)],
  },
  {
    id: 'folio-tortoise',
    name: 'Folio Tortoise',
    tier: 'campaign',
    rule: 'Brace and pivot: after it Waits it cannot be shoved, and its Shove can push sideways.',
    short: 'Braced after waiting; sideways shoves.',
    rules: { braceIfStill: true, pivotShove: true },
    snaps: [P('head', 'Head', 34, 140), P('shell', 'Shell', 100, 110, 90), P('armL', 'Front flipper', 52, 190), P('armR', 'Back flipper', 150, 190), P('legL', 'Left foot', 80, 210), P('legR', 'Right foot', 122, 210)],
  },
  {
    id: 'pocket-reader',
    name: 'Pocket Reader',
    tier: 'campaign',
    rule: 'Fits a narrow shortcut: can enter narrow squares nobody else can.',
    short: 'Enters narrow shortcuts.',
    rules: { enterNarrow: true },
    snaps: [P('head', 'Head', 100, 70), P('armL', 'Left arm', 64, 130), P('armR', 'Right arm', 136, 130), P('pack', 'Satchel', 100, 150, 90), P('legL', 'Left leg', 86, 196), P('legR', 'Right leg', 114, 196)],
  },
  {
    id: 'index-spider',
    name: 'Index Spider',
    tier: 'campaign',
    rule: 'Climbs marked ledges: can stand on ledge squares, and cannot be shoved while on one.',
    short: 'Climbs ledges; safe on them.',
    rules: { climbLedge: true, ledgeImmune: true },
    snaps: [P('head', 'Head', 100, 80), P('legL', 'Left legs', 40, 150, 90), P('legR', 'Right legs', 160, 150, 90), P('armL', 'Left feeler', 62, 52), P('armR', 'Right feeler', 138, 52), P('tail', 'Spinneret', 100, 200)],
  },
  {
    id: 'accordion-serpent',
    name: 'Accordion Serpent',
    tier: 'campaign',
    rule: 'Extends over adjacent squares: its Shove reaches a rival 2 squares away in a straight line.',
    short: 'Shove reaches 2 squares.',
    rules: { shoveReach: 2 },
    snaps: [P('head', 'Head', 160, 60), P('seg1', 'Fold 1', 130, 100, 90), P('seg2', 'Fold 2', 100, 140, 90), P('seg3', 'Fold 3', 70, 180, 90), P('legL', 'Base', 50, 212, 90), P('tail', 'Tail', 26, 224)],
  },
  {
    id: 'bookend-beetle',
    name: 'Bookend Beetle',
    tier: 'campaign',
    rule: 'Anchors a lane: the rival cannot step into the column the Beetle is standing in.',
    short: 'Locks its column against rival steps.',
    rules: { laneLock: true },
    snaps: [P('head', 'Head', 100, 54), P('shellL', 'Left wing case', 68, 128, 90), P('shellR', 'Right wing case', 132, 128, 90), P('legL', 'Left legs', 52, 196), P('legR', 'Right legs', 148, 196), P('horn', 'Horn', 100, 18)],
  },
  {
    id: 'popup-hopper',
    name: 'Pop-up Hopper',
    tier: 'campaign',
    rule: 'Jumps a low barrier: Step can hop over one low barrier in a straight line.',
    short: 'Hops low barriers.',
    rules: { hopBarrier: true },
    snaps: [P('head', 'Head', 100, 44), P('armL', 'Left arm', 56, 110), P('armR', 'Right arm', 144, 110), P('spring', 'Spring', 100, 170, 90), P('legL', 'Left leg', 70, 210), P('legR', 'Right leg', 130, 210)],
  },
  {
    id: 'catalog-crane',
    name: 'Catalog Crane',
    tier: 'campaign',
    rule: 'Reaches a stamp from one square away, including diagonally, without stepping onto it.',
    short: 'Grabs the stamp from 1 square away.',
    rules: { reachStamp: true },
    snaps: [P('head', 'Head', 150, 30), P('neck', 'Neck', 128, 74, 90), P('armL', 'Wing', 70, 110, 90), P('shell', 'Body', 100, 140, 90), P('legL', 'Left leg', 86, 206), P('legR', 'Right leg', 116, 206)],
  },
];

export const KITS = [
  {
    id: 'plot',
    name: 'Plot',
    theme: 'Swap or delay',
    assignment: 'Fiction order',
    moves: [
      { id: 'plot-twist', name: 'Plot Twist', target: 'Adjacent rival', range: 1, limit: { recharge: 1 }, effect: 'swap', does: 'Trade places with an adjacent rival.', counters: 'A rival sitting on the stamp, or a shove aimed at you.', counteredBy: 'Keeping 2 squares away; you must be adjacent.' },
      { id: 'cliffhanger', name: 'Cliffhanger', target: 'Rival within 2', range: 2, limit: { uses: 1 }, effect: 'delay', does: "Cancel the rival's next action. It plans again afterward.", counters: 'Any forecast shove or Slam.', counteredBy: 'Distance: it only reaches 2 squares, once per duel.' },
    ],
  },
  {
    id: 'guard',
    name: 'Guard',
    theme: 'Brace or shield',
    assignment: 'Section sorting',
    moves: [
      { id: 'bookend-brace', name: 'Bookend Brace', target: 'Self', range: 0, limit: { noRepeat: true }, effect: 'brace', does: 'You cannot be moved until your next turn.', counters: 'Shoves and Slams.', counteredBy: 'The rival stepping to block the stamp instead; not two turns in a row.' },
      { id: 'book-shield', name: 'Book Shield', target: 'Adjacent floor', range: 1, limit: { recharge: 2 }, effect: 'shield', does: 'Stand a book up on an adjacent square for 2 rival turns. The rival cannot enter it and pushes stop at it.', counters: 'A rival walking to block you; a push toward an edge.', counteredBy: 'A rival that walks around it.' },
    ],
  },
  {
    id: 'route',
    name: 'Route',
    theme: 'Reposition or open a shortcut',
    assignment: 'Shelf-range reading',
    moves: [
      { id: 'quick-turn', name: 'Quick Turn', target: 'Square within 2 steps', range: 2, limit: { recharge: 2 }, effect: 'dash', does: 'Move up to 2 squares along open floor, any path.', counters: 'A forecast shove: you leave the square.', counteredBy: 'Walls and gaps still block the path.' },
      { id: 'open-shortcut', name: 'Open Shortcut', target: 'Adjacent marked shelf', range: 1, limit: { uses: 1 }, effect: 'open', does: 'Swing open an adjacent marked shelf so it becomes floor.', counters: 'A rival guarding the only way through.', counteredBy: 'Boards with no marked shelf near you.' },
    ],
  },
  {
    id: 'index',
    name: 'Index',
    theme: 'Redirect intent or reserve a square',
    assignment: 'Catalog lookup',
    moves: [
      { id: 'call-slip', name: 'Call Slip', target: 'Floor within 2 of rival', range: 2, limit: { uses: 1 }, effect: 'redirect', does: "Replace the rival's next action with a step toward a square you choose.", counters: 'Any forecast; pull the rival off its post.', counteredBy: 'It still takes only one step; once per duel.' },
      { id: 'catalog-hold', name: 'Catalog Hold', target: 'Floor within 2', range: 2, limit: { recharge: 2 }, effect: 'reserve', does: 'Reserve a square for 2 rival turns: the rival cannot enter it and the stamp cannot be moved there.', counters: 'A rival heading back to guard.', counteredBy: 'You cannot reserve the square you or the rival stand on.' },
    ],
  },
  {
    id: 'rescue',
    name: 'Rescue',
    theme: 'Pull or recover',
    assignment: 'Misplaced-book audit',
    moves: [
      { id: 'bookmark-pull', name: 'Bookmark Pull', target: 'Rival in a straight line within 3', range: 3, limit: { recharge: 1 }, effect: 'pull', does: 'Pull the rival 1 square toward you, onto open floor.', counters: 'A rival sitting on the stamp.', counteredBy: 'Anything between you blocks the ribbon; it will not drag a rival into a gap.' },
      { id: 'recall', name: 'Recall', target: 'Stamp in a straight line within 3', range: 3, limit: { uses: 1 }, effect: 'recall', does: 'Pull a loose stamp 1 square toward you.', counters: 'A stamp moved out of reach.', counteredBy: 'A rival standing on the stamp.' },
    ],
  },
  {
    id: 'repair',
    name: 'Repair',
    theme: 'Restore a square or reclaim a move',
    assignment: 'Unfamiliar transfer set',
    moves: [
      { id: 'mend', name: 'Mend', target: 'Adjacent gap or barrier', range: 1, limit: { uses: 1 }, effect: 'mend', does: 'Turn an adjacent gap or low barrier into floor for the rest of the duel.', counters: 'A board that forces the long way around.', counteredBy: 'Boards with no gap or barrier near you.' },
      { id: 'second-draft', name: 'Second Draft', target: 'Self', range: 0, limit: { uses: 1 }, effect: 'reclaim', does: 'Recharge Mend (or your other spent move) and take one Step.', counters: 'Running out of a key move.', counteredBy: 'Nothing spent yet means nothing to reclaim.' },
    ],
  },
];

export const BODY_BY_ID = Object.fromEntries(BODIES.map((b) => [b.id, b]));
export const KIT_BY_ID = Object.fromEntries(KITS.map((k) => [k.id, k]));
export const MOVE_BY_ID = Object.fromEntries(KITS.flatMap((k) => k.moves.map((m) => [m.id, { ...m, kit: k.id }])));

/** Every body-kit pairing. */
export function allBuilds() {
  return BODIES.flatMap((b) => KITS.map((k) => ({ body: b.id, kit: k.id })));
}

// Starter offers in the first playable mission.
export const STARTER_BODIES = ['atlas-glider', 'dictionary-golem'];
