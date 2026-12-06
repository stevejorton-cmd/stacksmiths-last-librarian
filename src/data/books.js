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

// ---- Set 1 return cart (Fiction Level 1): 5 books, titles start with misleading letters ----
[
  book('f-riv', 'Owls of Blackwater', 'Marisol Rivera', ['FIC', 'RIV'], C.forest, 2, 'The owls of Blackwater keep the town\u2019s secrets. One of them just told.'),
  book('f-pin', 'The Saltwater Clock', 'Theo Pinkney', ['FIC', 'PIN'], C.navy, 2, 'A clock that runs on tides, and a town that runs on the clock.'),
  book('f-san', 'Rook and Ribbon', 'Dara Santos', ['FIC', 'SAN'], C.mustard, 1, 'A chess piece goes missing. Then the chess club does.'),
  book('f-tan', 'A Map for Moths', 'Kenji Tanabe', ['FIC', 'TAN'], C.plum, 3, 'Moths fly toward light. These ones fly toward the truth.'),
  book('f-pac', 'The Last Lighthouse Cat', 'Odessa Pace', ['FIC', 'PAC'], C.slate, 1, 'The keeper retired. The cat did not.'),
].forEach((b) => add({ ...b, shelfRange: FPT, availability: 'in_returns' }));

// ---- Fiction Level 2: Near-Matches (Fiction M-S) ----
const FMS = 'Fiction M-S, Bay 1';
[
  book('n-mac', 'Kites Over Kestrel Street', 'Fiona MacLeod', ['FIC', 'MAC'], C.teal, 2, 'Every kite on Kestrel Street is tied to a wish.'),
  book('n-mae', 'The Paper Lanterns', 'Jun Maeda', ['FIC', 'MAE'], C.olive, 1, 'Every lantern floats to a different rooftop.'),
  book('n-mca', 'Harbor Fog', 'Cora McAllister', ['FIC', 'MCA'], C.navy, 2, 'The ferry horn sounds twice when the tide is wrong.'),
  book('n-mcc', 'The Brass Compass', 'Liam McCarthy', ['FIC', 'MCC'], C.oxblood, 3, 'It never points north. It points to whatever you lost.'),
  book('n-sal2', 'A Field Guide to Ghosts', 'Priya Salgado', ['FIC', 'SAL'], C.slate, 1, 'Rule one: ghosts hate being categorized.'),
  book('n-smi', 'Sparrow Code', 'Leo Smith', ['FIC', 'SMI'], C.berry, 2, 'The sparrows outside the window are spelling something.'),
  book('n-sto2', 'Under the Ninth Bridge', 'June Stokes', ['FIC', 'STO'], C.plum, 2, 'Eight bridges cross the river. Nobody talks about the ninth.'),
].forEach((b) => add({ ...b, shelfRange: FMS }));

[
  book('n-mab', 'Silver Bells', 'Toby Mabry', ['FIC', 'MAB'], C.mustard, 2, 'A bell rings in the attic whenever a train is late.'),
  book('n-mad', 'The Glass Meadow', 'Nia Maddox', ['FIC', 'MAD'], C.forest, 1, 'Dewdrops freeze into tiny lenses at dawn.'),
  book('n-mcb', "Crow's Nest", 'Sam McBride', ['FIC', 'MCB'], C.rust, 2, 'A lookout tower with a drawer full of maps.'),
  book('n-sau', 'River of Paper', 'Elena Saucedo', ['FIC', 'SAU'], C.teal, 3, 'Folded boats carry notes down the canal.'),
  book('f-smy', 'Thunder Under Glass', 'Juniper Smythe', ['FIC', 'SMY'], C.rust, 2, 'Someone has bottled a thunderstorm, and the cork is loose.'),
].forEach((b) => add({ ...b, shelfRange: FMS, availability: 'in_returns' }));

// ---- Set 2: Fiction M-N anchors (used by catalog lookup) ----
[
  book('f2-mac', 'Kites Over Kestrel Street', 'Fiona MacLeod', ['FIC', 'MAC'], C.teal, 2, 'Every kite on Kestrel Street is tied to a wish.'),
  book('f2-mil', 'The Bell Diver', 'Gus Miller', ['FIC', 'MIL'], C.oxblood, 3, 'Under the lake, the old church bell still rings.'),
  book('f2-mur', 'Night Market Detectives', 'Ana Murillo', ['FIC', 'MUR'], C.mustard, 2, 'Two friends, one flashlight, and a market that opens at midnight.'),
  book('f2-nas', 'Fern and the Furnace', 'Tariq Nasser', ['FIC', 'NAS'], C.forest, 2, 'The school furnace has opinions. Fern is the only one who listens.'),
  book('f2-nor', 'The Thousand-Step Stair', 'Hana Norberg', ['FIC', 'NOR'], C.navy, 3, 'Count the steps wrong and you end up somewhere else.'),
].forEach((b) => add({ ...b, shelfRange: FMN }));

// ---- Section sorting cart (bridges Fiction Wing and Dewey Wing) ----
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

// ---- Fiction Level 3: misplaced-book audit, Fiction K-L (5 culprits; two LEE books) ----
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

// ---- Dewey Level 1: Hundreds & Tens (Nonfiction 100-900) ----
const NF_ALL = 'Nonfiction 100-900';
[
  book('dw1-150', 'How We Notice Things', 'Clara Baxter', ['150', 'BAX'], C.navy, 2, 'Everyday puzzles about memory and attention.'),
  book('dw1-398', 'Folktales of the Coast', 'Min Cho', ['398', 'CHO'], C.plum, 2, 'Stories told around harbor fires.'),
  book('dw1-520', 'Maps of the Night Sky', 'Mateo Diaz', ['520', 'DIA'], C.teal, 3, 'How to spot planets without a telescope.'),
  book('dw1-629', 'Gliders & Kites', 'Sora Eme', ['629', 'EME'], C.rust, 2, 'Paper wings that actually stay up.'),
  book('dw1-796', 'Backyard Relay Games', 'Jude Fox', ['796', 'FOX'], C.olive, 1, 'Field games you can mark with chalk.'),
  book('dw1-932', 'Pyramids & River Boats', 'Lin Gao', ['932', 'GAO'], C.mustard, 2, 'Builders along the Nile.'),
].forEach((b) => add({ ...b, shelfRange: NF_ALL }));

[
  book('dw1-133', 'Legends of the Lighthouse', 'Tess Hart', ['133', 'HAR'], C.slate, 2, 'Strange sightings and how people explained them.'),
  book('dw1-310', 'By the Numbers', 'Kofi Ike', ['310', 'IKE'], C.forest, 1, 'Town counts, weather logs, and charts.'),
  book('dw1-551', 'Volcanoes & Faults', 'Mei Jin', ['551', 'JIN'], C.oxblood, 2, 'Why mountains rumble and islands rise.'),
  book('dw1-741', 'Drawing Comics', 'Bea Koa', ['741', 'KOA'], C.berry, 1, 'Panel layouts, ink brushes, and pacing.'),
  book('dw1-973', 'Letters from a Harbor', 'Otis Lum', ['973', 'LUM'], C.navy, 2, 'Postcards from a century of coastal towns.'),
].forEach((b) => add({ ...b, shelfRange: NF_ALL, availability: 'in_returns' }));

// ---- Dewey Level 2: Decimal Traps (Nonfiction 599s) ----
const NF_599 = 'Nonfiction 599s';
[
  book('dw2-599', 'Mammals Near Home', 'Zoe Ada', ['599', 'ADA'], C.olive, 2, 'Tracks you can find after a rain.'),
  book('dw2-5992', 'Pouched Animals', 'Eli Ben', ['599.2', 'BEN'], C.teal, 2, 'From opossums to tree kangaroos.'),
  book('dw2-59932', 'Squirrels & Chipmunks', 'Hana Chu', ['599.32', 'CHU'], C.mustard, 1, 'Acorn stashes and winter naps.'),
  book('dw2-5995', 'Dolphins & Porpoises', 'Leo Del', ['599.5', 'DEL'], C.navy, 2, 'Clicks, whistles, and pods.'),
  book('dw2-5998', 'Monkeys of the Cloud Forest', 'Nora Eck', ['599.8', 'ECK'], C.plum, 2, 'Life high in the mossy canopy.'),
  book('dw2-59995', 'Fossil Footprints', 'Sam Far', ['599.95', 'FAR'], C.slate, 3, 'Clues pressed into ancient mud.'),
].forEach((b) => add({ ...b, shelfRange: NF_599 }));

[
  book('dw2-5991', 'Otters of the Coast', 'Tessa Gib', ['599.1', 'GIB'], C.forest, 2, 'Seaweed beds and shell cracking.'),
  book('dw2-5993', 'Mice, Voles, and More', 'Sam Davies', ['599.3', 'DAV'], C.plum, 1, 'Tiny tunnels under the meadow.'),
  book('dw2-59934', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, 'Who is out there after dark?'),
  book('dw2-59975', 'Big Cats', 'Max Hull', ['599.75', 'HUL'], C.oxblood, 2, 'Stealth, sprints, and territories.'),
  book('dw2-5999', 'Primates of the Canopy', 'Noor Ives', ['599.9', 'IVE'], C.olive, 2, 'Hands built for high branches.'),
].forEach((b) => add({ ...b, shelfRange: NF_599, availability: 'in_returns' }));

// ---- Dewey Level 3: Dewey 500s audit (decimals compared digit by digit) ----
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
    wing: 'Fiction Wing \u00b7 Level 1 of 3',
    title: 'The Return Cart',
    skill: 'Fiction order (first letters)',
    shelfName: 'Fiction P\u2013T',
    anchors: ['f-par', 'f-pel', 'f-pri', 'f-qui', 'f-rey', 'f-rob', 'f-sal', 'f-sim', 'f-sto', 'f-tal', 'f-tor'],
    cart: ['f-riv', 'f-pin', 'f-san', 'f-tan', 'f-pac'],
    tutorialBook: 'f-riv',
    rewardChoices: ['plot', 'guard'],
  },
  fiction2: {
    id: 'fiction2',
    wing: 'Fiction Wing \u00b7 Level 2 of 3',
    title: 'Near-Match Shelves',
    skill: 'Fiction order (tricky near-matches)',
    shelfName: 'Fiction M\u2013S',
    anchors: ['n-mac', 'n-mae', 'n-mca', 'n-mcc', 'n-sal2', 'n-smi', 'n-sto2'],
    cart: ['n-mcb', 'n-mab', 'f-smy', 'n-mad', 'n-sau'],
  },
  audit: {
    id: 'audit',
    wing: 'Fiction Wing \u00b7 Level 3 of 3',
    title: 'Fiction Shelf Audit',
    skill: 'Near-match audit (no hints)',
    shelfName: 'Fiction K\u2013L',
    order: ['a-lyn', 'a-kel', 'a-lev', 'a-kow', 'a-kan', 'a-lan', 'a-lee1', 'a-lee2', 'a-lop', 'a-lin', 'a-kim', 'a-luc'],
    culprits: ['a-kan', 'a-kim', 'a-lev', 'a-lop', 'a-lyn'],
    explainBook: 'a-kim',
    rewardChoices: ['route', 'index'],
  },
  mixed: {
    id: 'mixed',
    wing: 'Dewey Wing \u00b7 Entrance',
    title: 'The Mixed Cart',
    skill: 'Section sorting',
    shelfName: 'Sections',
    sortCart: ['m-oka', 'm-mon', 'm-hal', 'm-mor', 'm-ald', 'm-fie', 'm-nak', 'm-och'],
    bins: ['fiction', 'graphic', 'biography', 'nonfiction'],
  },
  dewey1: {
    id: 'dewey1',
    wing: 'Dewey Wing \u00b7 Level 1 of 3',
    title: 'Hundreds & Tens',
    skill: 'Dewey decimal order (whole numbers)',
    shelfName: 'Nonfiction 100\u2013900',
    anchors: ['dw1-150', 'dw1-398', 'dw1-520', 'dw1-629', 'dw1-796', 'dw1-932'],
    cart: ['dw1-551', 'dw1-133', 'dw1-973', 'dw1-310', 'dw1-741'],
  },
  dewey2: {
    id: 'dewey2',
    wing: 'Dewey Wing \u00b7 Level 2 of 3',
    title: 'Decimal Traps',
    skill: 'Dewey decimal order (digit by digit)',
    shelfName: 'Nonfiction 599s',
    anchors: ['dw2-599', 'dw2-5992', 'dw2-59932', 'dw2-5995', 'dw2-5998', 'dw2-59995'],
    cart: ['dw2-59934', 'dw2-5991', 'dw2-5999', 'dw2-5993', 'dw2-59975'],
  },
  dewey3: {
    id: 'dewey3',
    wing: 'Dewey Wing \u00b7 Level 3 of 3',
    title: 'Dewey Shelf Audit',
    skill: 'Dewey decimal audit (no hints)',
    shelfName: 'Nonfiction 500s',
    order: ['d-ive', 'd-arn', 'd-bel', 'd-dav', 'd-kir', 'd-lam', 'd-nur', 'd-ald', 'd-gra', 'd-hul', 'd-cos', 'd-fin'],
    culprits: ['d-nur', 'd-cos', 'd-dav', 'd-fin', 'd-ive'],
    explainBook: 'd-dav',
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
