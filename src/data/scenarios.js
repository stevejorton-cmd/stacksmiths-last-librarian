// Duel boards. Rows are top (rival side) to bottom (player side).
// '.' floor  '#' shelf  '_' gap  'n' narrow shortcut  'L' marked ledge
// 'b' low barrier  'm' marked shelf (closed shortcut)
// The same three boards are used for the 60-build validation suite.

export const SCENARIOS = {
  gap: {
    id: 'gap',
    name: 'The Spilled Aisle',
    kind: 'Route with a gap',
    about: 'A row of floorboards is missing. One plank bridge crosses it.',
    rows: ['.....', '.....', '___._', '.....', '.....'],
    player: [1, 4],
    rival: [1, 1],
    stamp: [1, 0],
  },
  choke: {
    id: 'choke',
    name: 'The Narrow Stacks',
    kind: 'Shove at a choke point',
    about: 'Shelves pinch the way to the stamp down to one square. A marked shelf and a narrow slot offer other ways.',
    rows: ['.....', '.#.#.', 'm#.#n', '.....', '.....'],
    player: [2, 4],
    rival: [2, 1],
    stamp: [2, 0],
  },
  contested: {
    id: 'contested',
    name: 'The Reading Rug',
    kind: 'Contested stamp',
    about: 'The rival is sitting right on the stamp. Low book barriers and a ledge break up the rug.',
    rows: ['.L...', '.....', '.b.b.', '.....', '.....'],
    player: [2, 4],
    rival: [2, 1],
    stamp: [2, 1],
  },
};

export const SCENARIO_IDS = Object.keys(SCENARIOS);
