// Story text. All instructional text is live HTML, never baked into art.

export const COLD_OPEN = [
  {
    id: 'door',
    art: 'library-door',
    title: 'After School',
    note: {
      heading: 'LIBRARY CLOSED TODAY',
      lines: ['Mrs. Vale is out sick.', 'No need to shelve the returns today.', 'Whatever you do, don\u2019t open the bottom catalog drawer.'],
    },
    body: 'You are the librarian\u2019s helper. You came to drop off your pass. From inside the dark library, a book slams shut by itself.',
    action: 'Step inside',
  },
  {
    id: 'inside',
    art: 'library-room',
    title: 'The Empty Library',
    body: 'The return cart is stacked with books you never checked in. On the desk, the catalog screen flickers. One ordinary record changes in front of you.',
    record: { title: 'Owls of Blackwater', author: 'Marisol Rivera', call: 'FIC / RIV', from: 'ON SHELF', to: 'UNFINDABLE' },
    action: 'Look closer',
  },
  {
    id: 'drawer',
    art: 'library-room',
    portrait: 'keeper-vale',
    title: 'The Bottom Drawer',
    body: 'The bottom catalog drawer rattles open on its own. Inside: old catalog cards, a blueprint for a machine made of books, and a recording.',
    recording: [
      '\u201cThe thing that makes a book disappear isn\u2019t always a thief. Put it on the wrong shelf and it may as well be gone.',
      'That is what the Misbinder is doing, and not just to our library. If the catalog can no longer lead anyone to what they need, it doesn\u2019t matter how many books we\u2019ve saved.',
      'If you\u2019re hearing this, I need my helper. Start with the return cart.\u201d',
    ],
    speaker: 'Mrs. Vale (recording)',
    action: 'Start with the return cart',
  },
];

// Mrs. Vale's tagged catalog cards: dry, warm, short.
export const VALE_CARDS = {
  firstBook: 'Card 1, tagged \u201cfor my helper\u201d: Read the spine top to bottom. FIC means fiction. The second line is the author\u2019s surname. Ignore the title. Titles lie.',
  firstEcho: 'Card 2: A book on the right shelf sends an echo to the workshop. A book on the wrong shelf sends nothing. The machine knows the difference even when we don\u2019t.',
  blueprint: 'Card 3: Two frames in the blueprint. The Glider crosses gaps. The Golem doesn\u2019t get pushed around. Neither is better. Pick the one that fits how you think.',
  walk: 'Card 4: Legs first. Everything wants to walk before it wants to be pretty.',
  request: 'Card 5: The catalog tells you three things: what it is, where it lives, and whether it\u2019s actually there.',
  mastered: 'Card 6: A full, correct shelf gives the Stacksmith a coordinated move. Choose one. You can\u2019t carry everything. Neither can I.',
  duel: 'Card 7: Scrambles throw a lot of weight around, but their parts don\u2019t cooperate. Watch what it plans to do. Then don\u2019t be there.',
  mixed: 'Card 8: Mixed carts are worse. Sort by section first. A graphic novel on the fiction shelf is just as lost as a missing one.',
  audit: 'Card 9: No hints on this one. Read the shelf like a sentence. When a word is out of place, you\u2019ll feel it.',
  loadout: 'Card 10: Three kits, one slot. Leaving one behind is not a mistake. It is a plan.',
  nearMatch: 'Card 11: When the first two letters match, keep reading left to right. MAC comes before MAE, and SMI comes before SMY.',
  deweyWhole: 'Card 12: Nonfiction files by Dewey number first, then author. Read 100s, 300s, 500s left to right.',
  deweyDecimal: 'Card 13: Dewey decimals are not whole numbers. Compare one digit at a time after the point: 599.3 comes before 599.34.',
};

export const DUEL_INTRO = {
  1: {
    title: 'The Scramble at the Stamp',
    body: 'A Scramble called Dog-Ear has jammed itself together from mismatched books. It is guarding the catalog\u2019s return stamp. Take the stamp or push Dog-Ear off the rug.',
    scenario: 'gap',
    script: 'v1',
  },
  2: {
    title: 'Dog-Ear, Rebound',
    body: 'Dog-Ear is back, rebound with a few misfiled pages. Every third turn the Misbinder makes it reshelve the stamp. The forecast will always tell you where.',
    scenario: 'choke',
    script: 'v2',
  },
};

export const ENDINGS = {
  chapter1: {
    title: 'The Floor Plan',
    body: 'The return stamp thunks down on the desk. In the catalog, Owls of Blackwater flips back to ON SHELF. The bottom drawer clicks and slides out a folded floor plan. Two wings are marked in Mrs. Vale\u2019s handwriting: deeper into the Fiction Wing, and the Dewey Decimal Wing.',
    action: 'Continue: Fiction near-matches',
  },
  chapter2: {
    title: 'Open Again',
    body: 'Morning. The doors open. A seventh grader walks straight to Fiction P\u2013T, runs a finger along the spines, and stops.',
    patron: '\u201cRivera. Owls of Blackwater. It\u2019s right where the catalog said. Can I check it out?\u201d',
    after: 'Your Stacksmith settles onto the workshop bench, its echo pages humming. The floor plan still shows the Reading Room and the Archive. They can wait for the next shift.',
  },
};
