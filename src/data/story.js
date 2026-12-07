// Story text for "One Night in the Library". All instructional text is live
// HTML, never baked into art. No student-facing use of the word "game".

/** Clock shown in the top bar, and the night tint for each step. */
export const NIGHT = {
  title: { time: '', tint: 'night' },
  'intro:0': { time: '10:04 PM', tint: 'night' },
  'intro:1': { time: '10:08 PM', tint: 'night' },
  'round:r1': { time: '10:12 PM', tint: 'night' },
  'beat:reveal': { time: '10:20 PM', tint: 'night' },
  'beat:blueprint': { time: '10:24 PM', tint: 'night' },
  'round:r2': { time: '11:02 PM', tint: 'night' },
  'round:r3': { time: '11:45 PM', tint: 'late' },
  'beat:wake': { time: '11:58 PM', tint: 'late' },
  'beat:warning': { time: '12:00 AM', tint: 'alarm' },
  'beat:note': { time: '12:02 AM', tint: 'alarm' },
  'ready:1': { time: '12:10 AM', tint: 'alarm' },
  'fight:1': { time: '12:15 AM', tint: 'alarm' },
  'beat:retreat': { time: '1:40 AM', tint: 'deep' },
  lookup: { time: '1:52 AM', tint: 'deep' },
  'round:r5': { time: '2:05 AM', tint: 'deep' },
  'round:r6': { time: '4:00 AM', tint: 'predawn' },
  'beat:dawn': { time: '5:20 AM', tint: 'predawn' },
  'ready:2': { time: '5:25 AM', tint: 'dawn' },
  'fight:2': { time: '5:30 AM', tint: 'dawn' },
  end: { time: '6:45 AM', tint: 'sunrise' },
  card: { time: '6:50 AM', tint: 'sunrise' },
  audit: { time: '7:05 AM', tint: 'sunrise' },
};

export const INTRO = [
  {
    id: 'door',
    art: 'library-door',
    title: 'Where is the librarian?',
    note: { heading: 'BACK IN 5 MINUTES', lines: ['\u2014 V.'] },
    body: 'You left your backpack in the library after school. It is ten o\u2019clock at night now, but the door is unlocked and a lamp is still on inside. A sign hangs on the handle.',
    action: 'Step inside',
  },
  {
    id: 'desk',
    art: 'library-room',
    photo: 'keeper-vale',
    title: 'The empty desk',
    body: 'Nobody is here. The librarian\u2019s chair is pushed back. Her tea is still warm. Next to it sits a framed photo of Ms. Vale\u2014just your everyday librarian in her green cardigan, a pencil tucked behind her ear. A return cart is parked by the desk with three books left on it, and behind the desk is a quiet reading alcove with a round woven rug.',
    thought: 'I guess I can clean up a bit while I wait.',
    action: 'Sort the cart',
  },
];

/** Overlays shown over the library pane while the reading alcove stays visible. */
export const BEATS = {
  reveal: {
    title: '\u2026Wait, what?',
    body: [
      'The three books glow with golden light. They lift off the cart, drift into the reading alcove, and hover above the round rug.',
      'A faint star pattern wakes up in the weave beneath them. Two books settle as feet, and the third clicks into place above them as a base\u2014with their call numbers still showing.',
    ],
    thought: 'Wait\u2026 did Ms. Vale leave magic in here? What is gathering on that rug?',
    action: 'Look closer',
  },
  blueprint: {
    title: 'A hidden folio',
    body: [
      'A leather folio tucked beside the reading chair slides open on its own\u2014pages of shimmering gold ink covered in Ms. Vale\u2019s neat librarian handwriting.',
    ],
    blueprint: 'STACKSMITH. Conjured by order. Awakened to guard the library if anything ever tries to scatter, shove, or tangle the shelves. Every book returned to its true place binds another part.',
    thought: 'Ms. Vale isn\u2019t just a plain librarian\u2026 she has a secret. What happens if I shelve more?',
    action: 'Shelve the fiction returns',
  },
  wake: {
    title: 'It\u2019s awake!',
    body: [
      'The lamp eyes flicker on. Your Stacksmith straightens up on the rug, looks around the library, and waves at you.',
      'Move your pointer around. It is watching you.',
    ],
    action: 'Wave back',
  },
  warning: {
    title: 'WARNING. WARNING.',
    body: [
      'Every lamp in the library turns red. The Stacksmith\u2019s eyes flash. Books on the shelves start to shake.',
    ],
    action: 'What is happening?',
  },
  note: {
    title: 'A note from the chest clasp',
    body: ['A folded slip of library paper drifts out from the Stacksmith\u2019s glowing heart.'],
    note: 'If you\u2019re reading this, the books chose you. Chaos has gotten into the stacks: every book out of place makes it stronger. Librarians have conjured Stacksmiths to hold it back for generations, and I\u2019ve gone deeper into the Archive to find where it\u2019s coming from. Keep the shelves in order. Keep your Stacksmith bound together. I\u2019ll be back by sunrise. \u2014 V.',
    action: 'Get ready',
  },
  retreat: {
    title: 'A rumble from Nonfiction',
    body: [
      'Dog-Ear falls apart into loose pages. For a moment the library is quiet.',
      'Then a low rumble rolls out of the Nonfiction stacks. Chaos itself is in there, and it is getting stronger.',
    ],
    action: 'Follow the rumble',
  },
  dawn: {
    title: 'Something rises',
    body: [
      'The windows turn gray-pink. Morning is close.',
      'Then every loose page in the library swirls into one place. Chaos spins up out of the Nonfiction stacks: a swirling whirlwind of flying sheets and bookmark ribbons, with two fierce eyes glaring out.',
    ],
    action: 'Protect the library',
  },
};

/** Vale's notebook tips (reframed from the old cards). */
export const NOTEBOOK = {
  sort: 'Read the first line of the spine. FIC means fiction. GN means graphic novel. A number means nonfiction.',
  firstBook: 'Read the spine top to bottom. FIC means fiction. The second line is the author\u2019s last name. Ignore the title.',
  nearMatch: 'When the first letters match, keep reading left to right. MAC comes before MAE, and SMI comes before SMY.',
  deweyWhole: 'Nonfiction files by Dewey number first. Read 100s, 300s, 500s left to right, lowest to highest.',
  deweyDecimal: 'Dewey decimals are not whole numbers. Compare one digit at a time after the point: 599.3 comes before 599.34.',
  repair: 'Repair shelves are scrambled by Chaos. Every correct book snaps a part back on.',
  lookup: 'The catalog tells you three things: what it is, where it lives, and whether it is actually there.',
};

export const FIGHT_TEXT = {
  1: {
    name: 'Dog-Ear',
    art: 'scramble-dog-ear',
    alt: 'Dog-Ear, a lopsided creature of mismatched books with one big eye and loose paper ribbons.',
    intro: 'Dog-Ear tumbles out of the Fiction stacks: a lopsided pile of mismatched books with one big eye. It is a piece of Chaos, and it wants your Stacksmith\u2019s parts.',
    won: 'Dog-Ear breaks apart into harmless loose pages.',
  },
  2: {
    name: 'Chaos',
    art: 'chaos',
    alt: 'Chaos, a fierce whirlwind of swirling paper sheets, bookmark ribbons, and tumbling open books with glowing scowling eyes.',
    intro: 'Chaos spins above the Nonfiction stacks, a whirlwind of flying sheets, ribbons, and tumbling books. This is what has been scrambling the shelves all night.',
    won: 'Chaos unravels. The loose sheets drift down and settle, one by one, back into order.',
  },
};

export const ENDING = {
  title: 'Sunrise',
  body: [
    'Golden light pours through the windows. The scattered pages are gone. Every shelf reads in order.',
    'The door opens. Ms. Vale walks in cradling a small stack of old books from the Archive, wearing the same green cardigan from her desk photo. She looks at the neat shelves. Then she looks at your Stacksmith, and gives you a knowing smile.',
  ],
  quote: '\u201cI see the books chose well. You kept them in order all night.\u201d',
  after: 'She points under the desk. Your backpack has been there the whole time.',
  quote2: '\u201cSame time tomorrow night?\u201d',
};
