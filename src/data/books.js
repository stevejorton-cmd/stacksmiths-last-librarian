// Original sample catalog. All titles, authors and blurbs are fictional.
// Call numbers are stored exactly as printed, one spine line per entry.

const C = {
  forest: '#2f5d50', oxblood: '#7a2e2e', navy: '#2b3f63', mustard: '#a87a22', plum: '#5b3a5e',
  teal: '#2c6b6f', rust: '#9a4a24', slate: '#4a5560', olive: '#5f6b2f', berry: '#8a3557', ink: '#33302a',
};

function book(id, title, author, callNumber, color, thickness, blurb, extra = {}) {
  return { id, title, author, callNumber, color, thickness, blurb, availability: 'on_shelf', shelfRange: '', ...extra };
}

const FPT = 'Fiction P-T, Bay 2';
const FMN = 'Fiction M-N, Bay 1';
const FKL = 'Fiction K-L, Bay 1';

export const BOOKS = {};
const add = (b) => { BOOKS[b.id] = b; return b; };

// ---- Set 1: Fiction P-T (anchors already shelved) ----
[
  book('f-par', 'The Quiet Orchard', 'Hollis Parrish', ['FIC', 'PAR'], C.olive, 2, 'Every apple tree on the hill hums one note. One has stopped.'),
  book('f-pel', 'Glass Harbor', 'Mina Pelletier', ['FIC', 'PEL'], C.teal, 1, 'A girl who mends lighthouse lenses finds a message in the glass.'),
  book('f-pri', "Saturday's Dragon", 'Owen Pritchard', ['FIC', 'PRI'], C.rust, 3, 'The dragon only shows up on weekends, and it has homework.'),
  book('f-qui', 'Moth Lantern Summer', 'Ada Quill', ['FIC', 'QUI'], C.mustard, 2, 'Three cousins, one porch light, and a moth the size of a kite.'),
  book('f-rey', 'The Long Way to Nowhere Bay', 'Sofia Reyes', ['FIC', 'REY'], C.navy, 2, 'The bus map shows a stop that is not there. Yet.'),
  book('f-rob', 'Ironwood', 'Calvin Robles', ['FIC', 'ROB'], C.forest, 3, 'The oldest tree in town is growing iron leaves.'),
  book('f-sal', 'A Field Guide to Ghosts', 'Priya Salgado', ['FIC', 'SAL'], C.slate, 1, 'Rule one: ghosts hate being categorized.'),
  book('f-sim', 'Sparrow Code', 'Leo Simmons', ['FIC', 'SIM'], C.berry, 2, 'The sparrows outside the window are spelling something.'),
  book('f-sto', 'Under the Ninth Bridge', 'June Stokes', ['FIC', 'STO'], C.plum, 2, 'Eight bridges cross the river. Nobody talks about the ninth.'),
  book('f-tal', 'Comet Season', 'Rafi Talbot', ['FIC', 'TAL'], C.oxblood, 1, 'The comet comes back every 70 years. So does Grandpa.'),
  book('f-tor', 'The Paper Kingdom', 'Elsie Torres', ['FIC', 'TOR'], C.teal, 3, 'Fold a crown and you might have to rule something.'),
].forEach((b) => add({ ...b, shelfRange: FPT }));

// ---- Set 1 return cart: titles deliberately start with misleading letters ----
[
  book('f-riv', 'Owls of Blackwater', 'Marisol Rivera', ['FIC', 'RIV'], C.forest, 2, 'The owls of Blackwater keep the town\u2019s secrets. One of them just told.'),
  book('f-pin', 'The Saltwater Clock', 'Theo Pinkney', ['FIC', 'PIN'], C.navy, 2, 'A clock that runs on tides, and a town that runs on the clock.'),
  book('f-san', 'Rook and Ribbon', 'Dara Santos', ['FIC', 'SAN'], C.mustard, 1, 'A chess piece goes missing. Then the chess club does.'),
  book('f-tan', 'A Map for Moths', 'Kenji Tanabe', ['FIC', 'TAN'], C.plum, 3, 'Moths fly toward light. These ones fly toward the truth.'),
  book('f-smy', 'Thunder Under Glass', 'Juniper Smythe', ['FIC', 'SMY'], C.rust, 2, 'Someone has bottled a thunderstorm, and the cork is loose.'),
  book('f-pac', 'The Last Lighthouse Cat', 'Odessa Pace', ['FIC', 'PAC'], C.slate, 1, 'The keeper retired. The cat did not.'),
].forEach((b) => add({ ...b, shelfRange: FPT, availability: 'in_returns' }));

// ---- Set 2: Fiction M-N anchors ----
[
  book('f2-mac', 'Kites Over Kestrel Street', 'Fiona MacLeod', ['FIC', 'MAC'], C.teal, 2, 'Every kite on Kestrel Street is tied to a wish.'),
  book('f2-mil', 'The Bell Diver', 'Gus Miller', ['FIC', 'MIL'], C.oxblood, 3, 'Under the lake, the old church bell still rings.'),
  book('f2-mur', 'Night Market Detectives', 'Ana Murillo', ['FIC', 'MUR'], C.mustard, 2, 'Two friends, one flashlight, and a market that opens at midnight.'),
  book('f2-nas', 'Fern and the Furnace', 'Tariq Nasser', ['FIC', 'NAS'], C.forest, 2, 'The school furnace has opinions. Fern is the only one who listens.'),
  book('f2-nor', 'The Thousand-Step Stair', 'Hana Norberg', ['FIC', 'NOR'], C.navy, 3, 'Count the steps wrong and you end up somewhere else.'),
].forEach((b) => add({ ...b, shelfRange: FMN }));

// ---- Set 2 mixed cart ----
[
  book('m-mon', 'The Fox Who Kept Time', 'Aaron Monk', ['FIC', 'MON'], C.rust, 2, 'A fox steals the town clock and refuses to give it back.', { shelfRange: FMN }),
  book('m-mor', 'Clockwork Tide', 'Ines Moreno', ['FIC', 'MOR'], C.slate, 2, 'The tide machine is broken. The ocean has noticed.', { shelfRange: FMN }),
  book('m-nak', 'Echo Hollow', 'Ren Nakamura', ['FIC', 'NAK'], C.plum, 1, 'Shout into Echo Hollow and it answers with someone else\u2019s voice.', { shelfRange: FMN }),
  book('m-oka', 'Skyline Sprinters', 'Mei Okada', ['GN', 'OKA'], C.teal, 1, 'A rooftop relay team races the city at sunrise. Graphic novel.', { shelfRange: 'Graphic Novels' }),
  book('m-fie', 'The Moonlit Brigade', 'Sam Fields', ['GN', 'FIE'], C.navy, 1, 'Five kids and one very brave lamp patrol the night. Graphic novel.', { shelfRange: 'Graphic Novels' }),
  book('m-hal', 'Wren Halloway: Keeper of the Light', 'Pat Dunn', ['BIO', 'HAL'], C.mustard, 2, 'The life of a lighthouse keeper who never missed a night.', { shelfRange: 'Biography' }),
  book('m-och', 'Tide Machines: The Story of Ada Ochoa', 'Lou Brandt', ['BIO', 'OCH'], C.olive, 2, 'How a girl who loved puddles grew up to build tide machines.', { shelfRange: 'Biography' }),
  book('m-ald', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, 'Who is out there after dark? A field guide with flashlight tips.', { shelfRange: 'Nonfiction 500s' }),
].forEach((b) => add({ ...b, availability: 'in_returns' }));

// ---- Set 3: misplaced-book audit, Fiction K-L (two LEE books: identical codes) ----
[
  book('a-kan', 'The Salt Road', 'Ravi Kandel', ['FIC', 'KAN'], C.mustard, 2, 'A caravan crosses a desert made of salt and stories.'),
  book('a-kel', 'Hollow Pines', 'Maeve Kelly', ['FIC', 'KEL'], C.forest, 2, 'The pines are hollow. Something lives inside.'),
  book('a-kim', 'Stars in the Sink', 'Joon Kim', ['FIC', 'KIM'], C.navy, 1, 'Wash the dishes at midnight and the sink fills with stars.'),
  book('a-kow', "The Clockmaker's Cat", 'Anya Kowalski', ['FIC', 'KOW'], C.slate, 2, 'The cat knows exactly what time it is. Always.'),
  book('a-lan', 'Bright Water', 'Nell Landry', ['FIC', 'LAN'], C.teal, 3, 'The creek glows on the one night it shouldn\u2019t.'),
  book('a-lee1', 'Summer of the Comet Dog', 'Grace Lee', ['FIC', 'LEE'], C.rust, 2, 'A dog falls out of the sky and wants to go home.'),
  book('a-lee2', 'Inkwell', 'Marcus Lee', ['FIC', 'LEE'], C.plum, 1, 'Every drawing in the inkwell comes to life for one hour.'),
  book('a-lev', 'Paper Boats', 'Dov Levin', ['FIC', 'LEV'], C.berry, 1, 'Fold a boat, write a name, and send it downstream.'),
  book('a-lin', 'The Weather Thief', 'Mei Lin', ['FIC', 'LIN'], C.olive, 2, 'Someone is stealing Tuesdays. Only the rain is left.'),
  book('a-lop', 'Lantern Hill', 'Rosa Lopez', ['FIC', 'LOP'], C.oxblood, 3, 'The lanterns on the hill light themselves. Mostly.'),
  book('a-luc', 'Fog Harbor', 'Tom Lucas', ['FIC', 'LUC'], C.navy, 2, 'When the fog comes in, the harbor rearranges itself.'),
  book('a-lyn', 'Cinder & Sage', 'Jo Lynch', ['FIC', 'LYN'], C.forest, 2, 'Two rival bakers, one magic oven.'),
].forEach((b) => add({ ...b, shelfRange: FKL }));

// ---- Optional advanced audit: Dewey 500s (decimals compared digit by digit) ----
[
  book('d-arn', 'Life in a Tide Pool', 'Ezra Arnaud', ['591.5', 'ARN'], C.teal, 2, ''),
  book('d-nur', 'Snails, Slugs, and Shells', 'Ida Nurmi', ['594', 'NUR'], C.olive, 1, ''),
  book('d-bel', 'Beetles Up Close', 'Tess Bell', ['595.7', 'BEL'], C.rust, 2, ''),
  book('d-cos', 'Frogs After Rain', 'Luis Costa', ['597.8', 'COS'], C.forest, 1, ''),
  book('d-kir', 'Backyard Birds', 'Amy Kirby', ['598', 'KIR'], C.mustard, 2, ''),
  book('d-lam', 'Owls and Their Calls', 'Pia Lamb', ['598.2', 'LAM'], C.slate, 2, ''),
  book('d-dav', 'Mice, Voles, and More', 'Sam Davies', ['599.3', 'DAV'], C.plum, 1, ''),
  book('d-ald', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, ''),
  book('d-fin', 'Bats at Dusk', 'Ola Finn', ['599.4', 'FIN'], C.navy, 1, ''),
  book('d-gra', 'Whales of the Cold Sea', 'Ruth Grady', ['599.53', 'GRA'], C.teal, 3, ''),
  book('d-hul', 'Big Cats', 'Max Hull', ['599.75', 'HUL'], C.oxblood, 2, ''),
  book('d-ive', 'Primates of the Canopy', 'Noor Ives', ['599.9', 'IVE'], C.olive, 2, ''),
].forEach((b) => add({ ...b, shelfRange: 'Nonfiction 500s' }));

// ---- Catalog-only records used by lookup requests ----
add(book('c-whi', 'The Lantern Thief', 'Bea Whitlock', ['FIC', 'WHI'], C.ink, 2, 'Someone is stealing the lanterns. Every one leaves a riddle.', { shelfRange: 'Fiction U-Z, Bay 3', availability: 'checked_out' }));
add(book('c-nas2', 'Fern and the Furnace', 'Tariq Nasser', ['FIC', 'NAS'], C.forest, 2, 'The school furnace has opinions. Fern is the only one who listens.', { shelfRange: FMN, availability: 'checked_out', copy: 2 }));
add(book('c-oka2', 'Skyline Sprinters: Second Wind', 'Mei Okada', ['GN', 'OKA'], C.teal, 1, 'The relay team is back. Graphic novel.', { shelfRange: 'Graphic Novels', availability: 'checked_out' }));
BOOKS['f2-nas'].copy = 1;

export const DEWEY_AUDIT_IDS = ['d-arn', 'd-nur', 'd-bel', 'd-cos', 'd-kir', 'd-lam', 'd-dav', 'd-ald', 'd-fin', 'd-gra', 'd-hul', 'd-ive'];

export const SETS = {
  fiction: {
    id: 'fiction',
    title: 'The Return Cart',
    skill: 'Fiction order',
    shelfName: 'Fiction P\u2013T',
    anchors: ['f-par', 'f-pel', 'f-pri', 'f-qui', 'f-rey', 'f-rob', 'f-sal', 'f-sim', 'f-sto', 'f-tal', 'f-tor'],
    cart: ['f-riv', 'f-pin', 'f-san', 'f-tan', 'f-smy', 'f-pac'],
    tutorialBook: 'f-riv',
    rewardChoices: ['plot', 'guard'],
  },
  mixed: {
    id: 'mixed',
    title: 'The Mixed Cart',
    skill: 'Section sorting, then fiction order',
    shelfName: 'Fiction M\u2013N',
    sortCart: ['m-oka', 'm-mon', 'm-hal', 'm-mor', 'm-ald', 'm-fie', 'm-nak', 'm-och'],
    bins: ['fiction', 'graphic', 'biography', 'nonfiction'],
    anchors: ['f2-mac', 'f2-mil', 'f2-mur', 'f2-nas', 'f2-nor'],
    rewardChoices: ['route', 'index'],
  },
  audit: {
    id: 'audit',
    title: 'The Shelf Audit',
    skill: 'Misplaced-book audit (no hints)',
    shelfName: 'Fiction K\u2013L',
    order: ['a-lyn', 'a-kan', 'a-lev', 'a-kel', 'a-kow', 'a-lan', 'a-lee1', 'a-lee2', 'a-lin', 'a-lop', 'a-kim', 'a-luc'],
    culprits: ['a-lyn', 'a-lev', 'a-kim'],
    explainBook: 'a-kim',
    rewardChoices: ['rescue', 'repair'],
  },
};

export const SET_IDS = Object.keys(SETS);

/** Catalog records visible in the lookup tool. */
export function catalogRecords(overrides = {}) {
  return Object.values(BOOKS)
    .filter((b) => !b.id.startsWith('d-'))
    .map((b) => ({ ...b, availability: overrides[b.id] ?? b.availability }));
}

export const REQUESTS = {
  lantern: {
    id: 'lantern',
    from: 'A note slid under the door',
    ask: 'Is "The Lantern Thief" here? I need it for book club tomorrow.',
    hint: 'Search the catalog by title.',
    answerRecord: 'c-whi',
    options: [
      { id: 'shelf', text: 'Go to Fiction U\u2013Z and look for FIC / WHI.' },
      { id: 'returns', text: 'Check the return cart.' },
      { id: 'hold', text: 'It is checked out. Place a hold instead of searching the shelf.' },
    ],
    correct: 'hold',
    why: 'The record says Checked out: someone else has it right now. Searching the shelf would waste time.',
  },
  fern: {
    id: 'fern',
    from: 'A sixth grader at the desk',
    ask: 'I forget the title. The author is Nasser? I need any copy that is actually here.',
    hint: 'Search the catalog by author. Read every copy\u2019s availability.',
    answerRecord: 'f2-nas',
    options: [
      { id: 'copy2', text: 'Copy 2: FIC / NAS. Go to Fiction M\u2013N.' },
      { id: 'copy1', text: 'Copy 1: FIC / NAS. Go to Fiction M\u2013N.' },
      { id: 'title', text: 'Look under F for "Fern" in Fiction.' },
    ],
    correct: 'copy1',
    why: 'Both copies share the call number FIC / NAS, but only copy 1 is On shelf. Copy 2 is Checked out. Fiction files by author, so "Fern" is not where it lives.',
  },
};
