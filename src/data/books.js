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

// ---- Set 1 return cart (Fiction Level 1): 10 books, titles start with misleading letters ----
[
  book('f-riv', 'Owls of Blackwater', 'Marisol Rivera', ['FIC', 'RIV'], C.forest, 2, 'The owls of Blackwater keep the town\u2019s secrets. One of them just told.'),
  book('f-pin', 'The Saltwater Clock', 'Theo Pinkney', ['FIC', 'PIN'], C.navy, 2, 'A clock that runs on tides, and a town that runs on the clock.'),
  book('f-san', 'Rook and Ribbon', 'Dara Santos', ['FIC', 'SAN'], C.mustard, 1, 'A chess piece goes missing. Then the chess club does.'),
  book('f-tan', 'A Map for Moths', 'Kenji Tanabe', ['FIC', 'TAN'], C.plum, 3, 'Moths fly toward light. These ones fly toward the truth.'),
  book('f-pac', 'The Last Lighthouse Cat', 'Odessa Pace', ['FIC', 'PAC'], C.slate, 1, 'The keeper retired. The cat did not.'),
  book('f-pek', 'The Glass Oar', 'Jonah Pekar', ['FIC', 'PEK'], C.teal, 2, 'Row out past the buoy and the water turns clear as glass.'),
  book('f-pow', 'Whistle Stop', 'Clara Powell', ['FIC', 'POW'], C.oxblood, 2, 'A train platform that only appears on rainy Tuesdays.'),
  book('f-ree', 'Foxglove Lane', 'Samira Reed', ['FIC', 'REE'], C.olive, 1, 'Every mailbox on Foxglove Lane holds a different riddle.'),
  book('f-she', 'Paper Lanterns', 'Maya Shepherd', ['FIC', 'SHE'], C.berry, 2, 'A parade of lanterns that float against the wind.'),
  book('f-tuc', 'The Tin Telescope', 'Eli Tucker', ['FIC', 'TUC'], C.rust, 2, 'Point it at the roof and you can see yesterday.'),
].forEach((b) => add({ ...b, shelfRange: FPT, availability: 'in_returns' }));

// ---- Fiction Level 2: Near-Matches (Fiction M-S, 11 anchors + 10 cart) ----
const FMS = 'Fiction M-S, Bay 1';
[
  book('n-mac', 'Kites Over Kestrel Street', 'Fiona MacLeod', ['FIC', 'MAC'], C.teal, 2, 'Every kite on Kestrel Street is tied to a wish.'),
  book('n-mae', 'The Paper Lanterns', 'Jun Maeda', ['FIC', 'MAE'], C.olive, 1, 'Every lantern floats to a different rooftop.'),
  book('n-mar', 'Harbor Bells', 'Rosa Martin', ['FIC', 'MAR'], C.mustard, 2, 'Three bells on the pier ring before every storm.'),
  book('n-mca', 'Harbor Fog', 'Cora McAllister', ['FIC', 'MCA'], C.navy, 2, 'The ferry horn sounds twice when the tide is wrong.'),
  book('n-mcc', 'The Brass Compass', 'Liam McCarthy', ['FIC', 'MCC'], C.oxblood, 3, 'It never points north. It points to whatever you lost.'),
  book('n-mcl', 'The Windmill Key', 'Asha McLean', ['FIC', 'MCL'], C.slate, 1, 'One key opens every gate in the valley.'),
  book('n-sal2', 'A Field Guide to Ghosts', 'Priya Salgado', ['FIC', 'SAL'], C.slate, 1, 'Rule one: ghosts hate being categorized.'),
  book('n-san2', 'Rook and Ribbon', 'Dara Santos', ['FIC', 'SAN'], C.mustard, 2, 'A chess piece goes missing. Then the chess club does.'),
  book('n-smi', 'Sparrow Code', 'Leo Smith', ['FIC', 'SMI'], C.berry, 2, 'The sparrows outside the window are spelling something.'),
  book('n-smo', 'The Chimney Fox', 'Vera Smolensk', ['FIC', 'SMO'], C.forest, 1, 'A fox that naps on warm brick roofs.'),
  book('n-sto2', 'Under the Ninth Bridge', 'June Stokes', ['FIC', 'STO'], C.plum, 2, 'Eight bridges cross the river. Nobody talks about the ninth.'),
].forEach((b) => add({ ...b, shelfRange: FMS }));

[
  book('n-mab', 'Silver Bells', 'Toby Mabry', ['FIC', 'MAB'], C.mustard, 2, 'A bell rings in the attic whenever a train is late.'),
  book('n-mad', 'The Glass Meadow', 'Nia Maddox', ['FIC', 'MAD'], C.forest, 1, 'Dewdrops freeze into tiny lenses at dawn.'),
  book('n-maf', 'Clockwork Sparrow', 'Pia Mafra', ['FIC', 'MAF'], C.teal, 2, 'A tiny brass bird that delivers postcards.'),
  book('n-mcb', "Crow's Nest", 'Sam McBride', ['FIC', 'MCB'], C.rust, 2, 'A lookout tower with a drawer full of maps.'),
  book('n-mcd', 'The Quiet Pier', 'Owen McDonald', ['FIC', 'MCD'], C.navy, 2, 'No boats dock here, yet the rope is always tied.'),
  book('n-mcn', 'Oak & Ember', 'Tess McNeal', ['FIC', 'MCN'], C.oxblood, 1, 'An acorn that glows in the dark.'),
  book('n-sam', 'Saltwater Letters', 'Leo Samuels', ['FIC', 'SAM'], C.plum, 2, 'Bottles wash ashore every Friday.'),
  book('n-sau', 'River of Paper', 'Elena Saucedo', ['FIC', 'SAU'], C.teal, 3, 'Folded boats carry notes down the canal.'),
  book('n-smu', 'The Amber Key', 'Sam Smullen', ['FIC', 'SMU'], C.olive, 2, 'Found inside a block of pine resin.'),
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

// ---- Mixed Fiction & Nonfiction return books (Fiction & Dewey only; no GN or BIO) ----
[
  book('m-mon', 'The Fox Who Kept Time', 'Aaron Monk', ['FIC', 'MON'], C.rust, 2, 'A fox steals the town clock and refuses to give it back.', { shelfRange: FMN }),
  book('m-mor', 'Clockwork Tide', 'Ines Moreno', ['FIC', 'MOR'], C.slate, 2, 'The tide machine is broken. The ocean has noticed.', { shelfRange: FMN }),
  book('m-nak', 'Echo Hollow', 'Ren Nakamura', ['FIC', 'NAK'], C.plum, 1, 'Shout into Echo Hollow and it answers with someone else\u2019s voice.', { shelfRange: FMN }),
  book('m-rey2', 'Lanterns Over Low Tide', 'Tomas Reyes', ['FIC', 'REY'], C.navy, 2, 'A boatman lights a trail across the foggy bay.', { shelfRange: FPT }),
  book('m-ald', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, 'Who is out there after dark? A field guide with flashlight tips.', { shelfRange: 'Nonfiction 500s' }),
  book('m-ben', 'Owls and Their Calls', 'Eli Bennett', ['598.2', 'BEN'], C.slate, 2, 'How to tell a barn owl from a barred owl after dusk.', { shelfRange: 'Nonfiction 500s' }),
  book('m-cho', 'Folktales of the Harbor', 'Min Cho', ['398', 'CHO'], C.plum, 2, 'Stories told around harbor fires across five continents.', { shelfRange: 'Nonfiction 300s' }),
  book('m-dia', 'Maps of the Night Sky', 'Mateo Diaz', ['520', 'DIA'], C.teal, 2, 'Spot constellations and planets without a telescope.', { shelfRange: 'Nonfiction 500s' }),
].forEach((b) => add({ ...b, availability: 'in_returns' }));

// ---- Fiction Level 3: misplaced-book audit, Fiction K-L (10 culprits + 11 anchors; two LEE books) ----
[
  book('a-kae', 'The Copper Kettle', 'Nadia Kaehler', ['FIC', 'KAE'], C.teal, 2, 'A kettle that whistles songs from faraway towns.'),
  book('a-kan', 'The Salt Road', 'Ravi Kandel', ['FIC', 'KAN'], C.mustard, 2, 'A caravan crosses a desert made of salt and stories.'),
  book('a-kea', 'Marsh Lights', 'Owen Kearney', ['FIC', 'KEA'], C.olive, 1, 'Lanterns bobbing over the reeds at dusk.'),
  book('a-kel', 'Hollow Pines', 'Maeve Kelly', ['FIC', 'KEL'], C.forest, 2, 'The pines are hollow. Something lives inside.'),
  book('a-ken', 'The Chalk Bridge', 'Tessa Kent', ['FIC', 'KEN'], C.slate, 2, 'Draw a bridge on the sidewalk and it holds.'),
  book('a-kim', 'Stars in the Sink', 'Joon Kim', ['FIC', 'KIM'], C.navy, 1, 'Wash the dishes at midnight and the sink fills with stars.'),
  book('a-kno', 'Bells of North Bay', 'Iris Knowles', ['FIC', 'KNO'], C.plum, 2, 'Every buoy in the harbor plays a different note.'),
  book('a-kow', "The Clockmaker's Cat", 'Anya Kowalski', ['FIC', 'KOW'], C.slate, 2, 'The cat knows exactly what time it is. Always.'),
  book('a-kra', 'Glass Boats', 'Leo Kramer', ['FIC', 'KRA'], C.rust, 1, 'Boats spun from beach glass.'),
  book('a-lan', 'Bright Water', 'Nell Landry', ['FIC', 'LAN'], C.teal, 3, 'The creek glows on the one night it shouldn\u2019t.'),
  book('a-lee1', 'Summer of the Comet Dog', 'Grace Lee', ['FIC', 'LEE'], C.rust, 2, 'A dog falls out of the sky and wants to go home.'),
  book('a-lee2', 'Inkwell', 'Marcus Lee', ['FIC', 'LEE'], C.plum, 1, 'Every drawing in the inkwell comes to life for one hour.'),
  book('a-lev', 'Paper Boats', 'Dov Levin', ['FIC', 'LEV'], C.berry, 1, 'Fold a boat, write a name, and send it downstream.'),
  book('a-lim', 'The Moss Garden', 'Hana Lim', ['FIC', 'LIM'], C.olive, 2, 'Tiny paths winding between river stones.'),
  book('a-lin', 'The Weather Thief', 'Mei Lin', ['FIC', 'LIN'], C.olive, 2, 'Someone is stealing Tuesdays. Only the rain is left.'),
  book('a-liu', 'Skyline Kites', 'Bo Liu', ['FIC', 'LIU'], C.navy, 2, 'A kite string that reaches the clouds.'),
  book('a-lop', 'Lantern Hill', 'Rosa Lopez', ['FIC', 'LOP'], C.oxblood, 3, 'The lanterns on the hill light themselves. Mostly.'),
  book('a-low', 'The Pinewood Box', 'Ada Lowell', ['FIC', 'LOW'], C.mustard, 1, 'A box that rattles only when you ask a question.'),
  book('a-luc', 'Fog Harbor', 'Tom Lucas', ['FIC', 'LUC'], C.navy, 2, 'When the fog comes in, the harbor rearranges itself.'),
  book('a-lun', 'Night Ferry', 'Soren Lund', ['FIC', 'LUN'], C.teal, 2, 'The last boat across the sound.'),
  book('a-lyn', 'Cinder & Sage', 'Jo Lynch', ['FIC', 'LYN'], C.forest, 2, 'Two rival bakers, one magic oven.'),
].forEach((b) => add({ ...b, shelfRange: FKL }));

// ---- Dewey Level 1: Hundreds & Tens (Nonfiction 000-999, 10 anchors + 10 cart) ----
const NF_ALL = 'Nonfiction 000-999';
[
  book('dw1-004', 'How Computers Count', 'Ada Park', ['004', 'PAR'], C.slate, 2, 'Ones, zeros, and logic gates.'),
  book('dw1-150', 'How We Notice Things', 'Clara Baxter', ['150', 'BAX'], C.navy, 2, 'Everyday puzzles about memory and attention.'),
  book('dw1-292', 'Myths of the Aegean', 'Zoe Petros', ['292', 'PET'], C.olive, 2, 'Sea voyages and winged sandals.'),
  book('dw1-398', 'Folktales of the Coast', 'Min Cho', ['398', 'CHO'], C.plum, 2, 'Stories told around harbor fires.'),
  book('dw1-423', 'Word Origins', 'Eli Vance', ['423', 'VAN'], C.berry, 1, 'Where everyday words came from.'),
  book('dw1-520', 'Maps of the Night Sky', 'Mateo Diaz', ['520', 'DIA'], C.teal, 3, 'How to spot planets without a telescope.'),
  book('dw1-629', 'Gliders & Kites', 'Sora Eme', ['629', 'EME'], C.rust, 2, 'Paper wings that actually stay up.'),
  book('dw1-796', 'Backyard Relay Races', 'Jude Fox', ['796', 'FOX'], C.olive, 1, 'Field relays you can mark with chalk.'),
  book('dw1-811', 'Poems for Rainy Days', 'Nia Cole', ['811', 'COL'], C.oxblood, 2, 'Short verses for quiet afternoons.'),
  book('dw1-932', 'Pyramids & River Boats', 'Lin Gao', ['932', 'GAO'], C.mustard, 2, 'Builders along the Nile.'),
].forEach((b) => add({ ...b, shelfRange: NF_ALL }));

[
  book('dw1-031', 'Book of Everyday Facts', 'Max Ortiz', ['031', 'ORT'], C.teal, 2, 'Questions you never thought to ask.'),
  book('dw1-133', 'Legends of the Lighthouse', 'Tess Hart', ['133', 'HAR'], C.slate, 2, 'Strange sightings and how people explained them.'),
  book('dw1-220', 'Ancient Scrolls', 'Samira Haddad', ['220', 'HAD'], C.mustard, 1, 'Clay jars and desert libraries.'),
  book('dw1-310', 'By the Numbers', 'Kofi Ike', ['310', 'IKE'], C.forest, 1, 'Town counts, weather logs, and charts.'),
  book('dw1-495', 'Scripts of East Asia', 'Ren Sato', ['495', 'SAT'], C.plum, 2, 'Brushstrokes and character families.'),
  book('dw1-551', 'Volcanoes & Faults', 'Mei Jin', ['551', 'JIN'], C.oxblood, 2, 'Why mountains rumble and islands rise.'),
  book('dw1-641', 'Kitchen Chemistry', 'Leo Cruz', ['641', 'CRU'], C.olive, 2, 'Bread yeast, caramel, and emulsions.'),
  book('dw1-741', 'Drawing Comics', 'Bea Koa', ['741', 'KOA'], C.berry, 1, 'Panel layouts, ink brushes, and pacing.'),
  book('dw1-822', 'Stagecraft for Schools', 'Ida Shaw', ['822', 'SHA'], C.rust, 2, 'Cardboard castles and stage lighting.'),
  book('dw1-973', 'Letters from a Harbor', 'Otis Lum', ['973', 'LUM'], C.navy, 2, 'Postcards from a century of coastal towns.'),
].forEach((b) => add({ ...b, shelfRange: NF_ALL, availability: 'in_returns' }));

// ---- Dewey Level 2: Decimal Traps (Nonfiction 599s, 10 anchors + 10 cart) ----
const NF_599 = 'Nonfiction 599s';
[
  book('dw2-599', 'Mammals Near Home', 'Zoe Ada', ['599', 'ADA'], C.olive, 2, 'Tracks you can find after a rain.'),
  book('dw2-59912', 'River Otters', 'Kai Lim', ['599.12', 'LIM'], C.teal, 1, 'Mud slides and pebble juggling.'),
  book('dw2-5992', 'Pouched Animals', 'Eli Ben', ['599.2', 'BEN'], C.teal, 2, 'From opossums to tree kangaroos.'),
  book('dw2-59932', 'Squirrels & Chipmunks', 'Hana Chu', ['599.32', 'CHU'], C.mustard, 1, 'Acorn stashes and winter naps.'),
  book('dw2-5994', 'Bats at Dusk', 'Ola Finn', ['599.4', 'FIN'], C.navy, 1, 'Echoes in the evening sky.'),
  book('dw2-5995', 'Dolphins & Porpoises', 'Leo Del', ['599.5', 'DEL'], C.navy, 2, 'Clicks, whistles, and pods.'),
  book('dw2-59965', 'Deer of the Meadow', 'Nia Park', ['599.65', 'PAR'], C.forest, 2, 'Antlers and quiet trails.'),
  book('dw2-5998', 'Monkeys of the Cloud Forest', 'Nora Eck', ['599.8', 'ECK'], C.plum, 2, 'Life high in the mossy canopy.'),
  book('dw2-59991', 'Great Apes', 'Ben Sato', ['599.91', 'SAT'], C.rust, 2, 'Toolmakers in the forest.'),
  book('dw2-59995', 'Fossil Footprints', 'Sam Far', ['599.95', 'FAR'], C.slate, 3, 'Clues pressed into ancient mud.'),
].forEach((b) => add({ ...b, shelfRange: NF_599 }));

[
  book('dw2-5991', 'Otters of the Coast', 'Tessa Gib', ['599.1', 'GIB'], C.forest, 2, 'Seaweed beds and shell cracking.'),
  book('dw2-59915', 'Platypus & Echidna', 'Omar Ali', ['599.15', 'ALI'], C.berry, 1, 'Egg-laying mammals.'),
  book('dw2-59928', 'Koalas in the Gum Trees', 'Mia Wu', ['599.28', 'WU'], C.olive, 2, 'Eucalyptus leaves and long naps.'),
  book('dw2-5993', 'Mice, Voles, and More', 'Sam Davies', ['599.3', 'DAV'], C.plum, 1, 'Tiny tunnels under the meadow.'),
  book('dw2-59934', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, 'Who is out there after dark?'),
  book('dw2-59945', 'Flying Foxes', 'Leo Tan', ['599.45', 'TAN'], C.slate, 2, 'Fruit bats of the islands.'),
  book('dw2-5996', 'Hoofed Mammals', 'Eva Rye', ['599.6', 'RYE'], C.mustard, 2, 'Runners of the open plains.'),
  book('dw2-59975', 'Big Cats', 'Max Hull', ['599.75', 'HUL'], C.oxblood, 2, 'Stealth, sprints, and territories.'),
  book('dw2-5999', 'Primates of the Canopy', 'Noor Ives', ['599.9', 'IVE'], C.olive, 2, 'Hands built for high branches.'),
  book('dw2-59992', 'Chimpanzee Communities', 'Tess Oak', ['599.92', 'OAK'], C.teal, 2, 'Calls, gestures, and nests.'),
].forEach((b) => add({ ...b, shelfRange: NF_599, availability: 'in_returns' }));

// ---- Dewey Level 3: Dewey 500s audit (10 culprits + 11 anchors; decimals digit by digit) ----
[
  book('d-arn', 'Life in a Tide Pool', 'Ezra Arnaud', ['591.5', 'ARN'], C.teal, 2, ''),
  book('d-nur', 'Snails, Slugs, and Shells', 'Ida Nurmi', ['594', 'NUR'], C.olive, 1, ''),
  book('d-bel', 'Beetles Up Close', 'Tess Bell', ['595.7', 'BEL'], C.rust, 2, ''),
  book('d-cos', 'Frogs After Rain', 'Luis Costa', ['597.8', 'COS'], C.forest, 1, ''),
  book('d-kir', 'Backyard Birds', 'Amy Kirby', ['598', 'KIR'], C.mustard, 2, ''),
  book('d-lam', 'Owls and Their Calls', 'Pia Lamb', ['598.2', 'LAM'], C.slate, 2, ''),
  book('d-mor', 'Songbirds of Dawn', 'Owen Mora', ['598.9', 'MOR'], C.berry, 1, ''),
  book('d-ada', 'Mammals Near Home', 'Zoe Ada', ['599', 'ADA'], C.olive, 2, ''),
  book('d-gib', 'Otters of the Coast', 'Tessa Gib', ['599.1', 'GIB'], C.forest, 2, ''),
  book('d-dav', 'Mice, Voles, and More', 'Sam Davies', ['599.3', 'DAV'], C.plum, 1, ''),
  book('d-chu', 'Squirrels & Chipmunks', 'Hana Chu', ['599.32', 'CHU'], C.mustard, 1, ''),
  book('d-ald', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, ''),
  book('d-fin', 'Bats at Dusk', 'Ola Finn', ['599.4', 'FIN'], C.navy, 1, ''),
  book('d-del', 'Dolphins & Porpoises', 'Leo Del', ['599.5', 'DEL'], C.navy, 2, ''),
  book('d-gra', 'Whales of the Cold Sea', 'Ruth Grady', ['599.53', 'GRA'], C.teal, 3, ''),
  book('d-rye', 'Hoofed Mammals', 'Eva Rye', ['599.6', 'RYE'], C.mustard, 2, ''),
  book('d-hul', 'Big Cats', 'Max Hull', ['599.75', 'HUL'], C.oxblood, 2, ''),
  book('d-eck', 'Monkeys of the Cloud Forest', 'Nora Eck', ['599.8', 'ECK'], C.plum, 2, ''),
  book('d-ive', 'Primates of the Canopy', 'Noor Ives', ['599.9', 'IVE'], C.olive, 2, ''),
  book('d-oak', 'Chimpanzee Communities', 'Tess Oak', ['599.92', 'OAK'], C.teal, 2, ''),
  book('d-far', 'Fossil Footprints', 'Sam Far', ['599.95', 'FAR'], C.slate, 3, ''),
].forEach((b) => add({ ...b, shelfRange: 'Nonfiction 500s' }));

// ---- Empty-Cart Practice Books: Fiction (Rounds 1-5: 3, 4, 5, 6, 7 books; no anchors) ----
[
  // Round 1 (3 books): wide-spread first letters, misleading title initials
  book('fe1-tor', 'The Paper Kingdom', 'Elsie Torres', ['FIC', 'TOR'], C.teal, 3, 'Fold a crown and you might have to rule something.'),
  book('fe1-bar', 'Zebra Express', 'Mia Barlow', ['FIC', 'BAR'], C.rust, 2, 'A midnight train painted in black and white stripes.'),
  book('fe1-lee', 'Apple Orchard Magic', 'Grace Lee', ['FIC', 'LEE'], C.olive, 1, 'Every blossom on the hill hides a tiny riddle.'),
  // Round 2 (4 books): distinct first letters
  book('fe2-qui', 'Bear Creek Bridge', 'Ada Quill', ['FIC', 'QUI'], C.mustard, 2, 'A footbridge that hums whenever bears cross at dusk.'),
  book('fe2-dia', 'Umbrella Island', 'Mateo Diaz', ['FIC', 'DIA'], C.navy, 2, 'Rain falls upward on the far side of the cove.'),
  book('fe2-wul', 'Cathedral of Kites', 'Nora Wulff', ['FIC', 'WUL'], C.plum, 3, 'Paper sails strung between three hilltop windmills.'),
  book('fe2-kim', 'Starlight Soup', 'Joon Kim', ['FIC', 'KIM'], C.forest, 1, 'A soup pot that catches constellations in its broth.'),
  // Round 3 (5 books): introduces one shared first-letter pair (PAR / PRI)
  book('fe3-sal', 'A Field Guide to Ghosts', 'Priya Salgado', ['FIC', 'SAL'], C.slate, 1, 'Rule one: ghosts hate being categorized.'),
  book('fe3-cho', 'Whistle in the Pines', 'Min Cho', ['FIC', 'CHO'], C.teal, 2, 'The tallest pine tree whistles old train songs.'),
  book('fe3-pri', "Saturday's Dragon", 'Owen Pritchard', ['FIC', 'PRI'], C.rust, 3, 'The dragon only shows up on weekends, and it has homework.'),
  book('fe3-mon', 'The Fox Who Kept Time', 'Aaron Monk', ['FIC', 'MON'], C.oxblood, 2, 'A fox steals the town clock and refuses to give it back.'),
  book('fe3-par', 'The Quiet Orchard', 'Hollis Parrish', ['FIC', 'PAR'], C.olive, 2, 'Every apple tree on the hill hums one note. One has stopped.'),
  // Round 4 (6 books): second-letter pairs (PEL/PIN, REE/ROB, SHE/STO)
  book('fe4-rob', 'Ironwood', 'Calvin Robles', ['FIC', 'ROB'], C.forest, 3, 'The oldest tree in town is growing iron leaves.'),
  book('fe4-pin', 'The Saltwater Clock', 'Theo Pinkney', ['FIC', 'PIN'], C.navy, 2, 'A clock that runs on tides, and a town that runs on the clock.'),
  book('fe4-sto', 'Under the Ninth Bridge', 'June Stokes', ['FIC', 'STO'], C.plum, 2, 'Eight bridges cross the river. Nobody talks about the ninth.'),
  book('fe4-ree', 'Foxglove Lane', 'Samira Reed', ['FIC', 'REE'], C.olive, 1, 'Every mailbox on Foxglove Lane holds a different riddle.'),
  book('fe4-pel', 'Glass Harbor', 'Mina Pelletier', ['FIC', 'PEL'], C.teal, 1, 'A girl who mends lighthouse lenses finds a message in the glass.'),
  book('fe4-she', 'Paper Lanterns', 'Maya Shepherd', ['FIC', 'SHE'], C.berry, 2, 'A parade of lanterns that float against the wind.'),
  // Round 5 (7 books): close 2nd & 3rd letter near-matches on an empty cart
  book('fe5-mca', 'Harbor Fog', 'Cora McAllister', ['FIC', 'MCA'], C.navy, 2, 'The ferry horn sounds twice when the tide is wrong.'),
  book('fe5-mab', 'Silver Bells', 'Toby Mabry', ['FIC', 'MAB'], C.mustard, 2, 'A bell rings in the attic whenever a train is late.'),
  book('fe5-smi', 'Sparrow Code', 'Leo Smith', ['FIC', 'SMI'], C.berry, 2, 'The sparrows outside the window are spelling something.'),
  book('fe5-mae', 'Lantern Rooftops', 'Jun Maeda', ['FIC', 'MAE'], C.olive, 1, 'Every lantern floats to a different rooftop.'),
  book('fe5-smu', 'The Amber Key', 'Sam Smullen', ['FIC', 'SMU'], C.forest, 2, 'Found inside a block of pine resin.'),
  book('fe5-mac', 'Kites Over Kestrel Street', 'Fiona MacLeod', ['FIC', 'MAC'], C.teal, 2, 'Every kite on Kestrel Street is tied to a wish.'),
  book('fe5-smy', 'Thunder Under Glass', 'Juniper Smythe', ['FIC', 'SMY'], C.rust, 2, 'Someone has bottled a thunderstorm, and the cork is loose.'),
].forEach((b) => add({ ...b, shelfRange: 'Sorting Cart · Fiction', availability: 'in_returns' }));

// ---- Empty-Cart Practice Books: Nonfiction / Dewey (Rounds 1-5: 3, 4, 5, 6, 7 books; no anchors) ----
[
  // Round 1 (3 books): distinct hundreds
  book('ne1-811', 'Poems for Rainy Days', 'Nia Cole', ['811', 'COL'], C.oxblood, 2, 'Short verses for quiet afternoons.'),
  book('ne1-220', 'Ancient Scrolls', 'Samira Haddad', ['220', 'HAD'], C.mustard, 1, 'Clay jars and desert libraries.'),
  book('ne1-520', 'Maps of the Night Sky', 'Mateo Diaz', ['520', 'DIA'], C.teal, 3, 'How to spot planets without a telescope.'),
  // Round 2 (4 books): distinct hundreds including 000s
  book('ne2-629', 'Gliders & Kites', 'Sora Eme', ['629', 'EME'], C.rust, 2, 'Paper wings that actually stay up.'),
  book('ne2-004', 'How Computers Count', 'Ada Park', ['004', 'PAR'], C.slate, 2, 'Ones, zeros, and logic gates.'),
  book('ne2-932', 'Pyramids & River Boats', 'Lin Gao', ['932', 'GAO'], C.mustard, 2, 'Builders along the Nile.'),
  book('ne2-398', 'Folktales of the Coast', 'Min Cho', ['398', 'CHO'], C.plum, 2, 'Stories told around harbor fires.'),
  // Round 3 (5 books): hundreds & tens (shared 500s and 700s)
  book('ne3-796', 'Backyard Relay Races', 'Jude Fox', ['796', 'FOX'], C.olive, 1, 'Field relays you can mark with chalk.'),
  book('ne3-150', 'How We Notice Things', 'Clara Baxter', ['150', 'BAX'], C.navy, 2, 'Everyday puzzles about memory and attention.'),
  book('ne3-551', 'Volcanoes & Faults', 'Mei Jin', ['551', 'JIN'], C.oxblood, 2, 'Why mountains rumble and islands rise.'),
  book('ne3-741', 'Drawing Comics', 'Bea Koa', ['741', 'KOA'], C.berry, 1, 'Panel layouts, ink brushes, and pacing.'),
  book('ne3-520', 'Stargazer Atlas', 'Mateo Diaz', ['520', 'DIA'], C.teal, 3, 'Spot constellations without a telescope.'),
  // Round 4 (6 books): first decimals in the 590s
  book('ne4-5982', 'Owls and Their Calls', 'Pia Lamb', ['598.2', 'LAM'], C.slate, 2, 'How to tell a barn owl from a barred owl after dusk.'),
  book('ne4-594', 'Snails, Slugs, and Shells', 'Ida Nurmi', ['594', 'NUR'], C.olive, 1, 'Spiral houses on garden leaves.'),
  book('ne4-599', 'Mammals Near Home', 'Zoe Ada', ['599', 'ADA'], C.forest, 2, 'Tracks you can find after a rain.'),
  book('ne4-598', 'Backyard Birds', 'Amy Kirby', ['598', 'KIR'], C.mustard, 2, 'Feathers, nests, and morning songs.'),
  book('ne4-5994', 'Bats at Dusk', 'Ola Finn', ['599.4', 'FIN'], C.navy, 1, 'Echoes in the evening sky.'),
  book('ne4-5957', 'Beetles Up Close', 'Tess Bell', ['595.7', 'BEL'], C.rust, 2, 'Shiny wing cases under the magnifying glass.'),
  // Round 5 (7 books): digit-by-digit decimal traps on an empty cart
  book('ne5-59934', 'Small Mammals of the Night Meadow', 'Nora Aldane', ['599.34', 'ALD'], C.forest, 2, 'Who is out there after dark?'),
  book('ne5-5991', 'Otters of the Coast', 'Tessa Gib', ['599.1', 'GIB'], C.teal, 2, 'Seaweed beds and shell cracking.'),
  book('ne5-5999', 'Primates of the Canopy', 'Noor Ives', ['599.9', 'IVE'], C.olive, 2, 'Hands built for high branches.'),
  book('ne5-59912', 'River Otters', 'Kai Lim', ['599.12', 'LIM'], C.navy, 1, 'Mud slides and pebble juggling.'),
  book('ne5-599', 'Meadow Mammals', 'Zoe Ada', ['599', 'ADA'], C.mustard, 2, 'Footprints beside the creek.'),
  book('ne5-5993', 'Mice, Voles, and More', 'Sam Davies', ['599.3', 'DAV'], C.plum, 1, 'Tiny tunnels under the meadow.'),
  book('ne5-5992', 'Pouched Animals', 'Eli Ben', ['599.2', 'BEN'], C.rust, 2, 'From opossums to tree kangaroos.'),
].forEach((b) => add({ ...b, shelfRange: 'Sorting Cart · Nonfiction', availability: 'in_returns' }));

// ---- Catalog-only records used by lookup requests ----
add(book('c-whi', 'The Lantern Thief', 'Bea Whitlock', ['FIC', 'WHI'], C.ink, 2, 'Someone is stealing the lanterns. Every one leaves a riddle.', { shelfRange: 'Fiction U-Z, Bay 3', availability: 'checked_out' }));
add(book('c-nas2', 'Fern and the Furnace', 'Tariq Nasser', ['FIC', 'NAS'], C.forest, 2, 'The school furnace has opinions. Fern is the only one who listens.', { shelfRange: FMN, availability: 'checked_out', copy: 2 }));
BOOKS['f2-nas'].copy = 1;

export const DEWEY_AUDIT_IDS = ['d-arn', 'd-nur', 'd-bel', 'd-cos', 'd-kir', 'd-lam', 'd-dav', 'd-ald', 'd-fin', 'd-gra', 'd-hul', 'd-ive'];

export const SETS = {
  // ---- Fiction Track: 5 Empty-Cart Practice Rounds (3, 4, 5, 6, 7 books) ----
  ficE1: {
    id: 'ficE1',
    track: 'fiction',
    emptyStart: true,
    title: 'The Left-Behind Cart',
    skill: 'Fiction A\u2013Z (3 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Fiction',
    anchors: [],
    cart: ['fe1-tor', 'fe1-bar', 'fe1-lee'],
  },
  ficE2: {
    id: 'ficE2',
    track: 'fiction',
    emptyStart: true,
    title: 'First-Letter Cart',
    skill: 'Fiction A\u2013Z (4 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Fiction',
    anchors: [],
    cart: ['fe2-qui', 'fe2-dia', 'fe2-wul', 'fe2-kim'],
  },
  ficE3: {
    id: 'ficE3',
    track: 'fiction',
    emptyStart: true,
    title: 'Author Lineup',
    skill: 'Fiction A\u2013Z (5 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Fiction',
    anchors: [],
    cart: ['fe3-sal', 'fe3-cho', 'fe3-pri', 'fe3-mon', 'fe3-par'],
  },
  ficE4: {
    id: 'ficE4',
    track: 'fiction',
    emptyStart: true,
    title: 'Second-Letter Cart',
    skill: 'Fiction A\u2013Z (6 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Fiction',
    anchors: [],
    cart: ['fe4-rob', 'fe4-pin', 'fe4-sto', 'fe4-ree', 'fe4-pel', 'fe4-she'],
  },
  ficE5: {
    id: 'ficE5',
    track: 'fiction',
    emptyStart: true,
    title: 'Close-Match Cart',
    skill: 'Fiction A\u2013Z (7 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Fiction',
    anchors: [],
    cart: ['fe5-mca', 'fe5-mab', 'fe5-smi', 'fe5-mae', 'fe5-smu', 'fe5-mac', 'fe5-smy'],
  },
  // ---- Fiction Track: Stocked Library Shelves (Rounds 6 & 7: books already on shelf) ----
  fic5: {
    id: 'fic5',
    track: 'fiction',
    emptyStart: false,
    title: 'Stocked Shelf: Fiction P\u2013T',
    skill: 'Fiction order (books already on shelf)',
    shelfName: 'Fiction P\u2013T',
    anchors: ['f-pel', 'f-pri', 'f-qui', 'f-rey', 'f-rob', 'f-sal', 'f-sto', 'f-tal'],
    cart: ['f-riv', 'f-pin', 'f-san', 'f-tan', 'f-pac'],
    tutorialBook: 'f-riv',
  },
  near7: {
    id: 'near7',
    track: 'fiction',
    emptyStart: false,
    title: 'Stocked Shelf: Near-Matches',
    skill: 'Fiction near-matches (books already on shelf)',
    shelfName: 'Fiction M\u2013S',
    anchors: ['n-mac', 'n-mae', 'n-mar', 'n-mca', 'n-mcc', 'n-mcl', 'n-smi', 'n-smo'],
    cart: ['n-mad', 'n-mcb', 'n-maf', 'n-mab', 'n-smu', 'n-mcd', 'f-smy'],
  },
  // ---- Fiction Track: Fight Repairs (Defend 1 = empty cart, Defend 2 = stocked shelves) ----
  repairFE1: {
    id: 'repairFE1',
    track: 'fiction',
    emptyStart: true,
    title: 'Repair Cart',
    skill: 'Fiction order (empty cart repair)',
    shelfName: 'Sorting Cart \u00b7 Fiction K',
    anchors: [],
    cart: ['a-kow', 'a-kel', 'a-kim'],
  },
  repairFE2: {
    id: 'repairFE2',
    track: 'fiction',
    emptyStart: true,
    title: 'Repair Cart',
    skill: 'Fiction order (empty cart repair)',
    shelfName: 'Sorting Cart \u00b7 Fiction L',
    anchors: [],
    cart: ['a-luc', 'a-lin', 'a-lop'],
  },
  repairF1: {
    id: 'repairF1',
    track: 'fiction',
    emptyStart: false,
    title: 'Repair Shelf',
    skill: 'Fiction order (stocked shelf repair)',
    shelfName: 'Fiction K',
    anchors: ['a-kae', 'a-kea', 'a-ken', 'a-kno', 'a-kra', 'a-lee1'],
    cart: ['a-kim', 'a-kel', 'a-kow'],
  },
  repairF2: {
    id: 'repairF2',
    track: 'fiction',
    emptyStart: false,
    title: 'Repair Shelf',
    skill: 'Fiction order (stocked shelf repair)',
    shelfName: 'Fiction L',
    anchors: ['a-lan', 'a-lev', 'a-lim', 'a-liu', 'a-low', 'a-lun'],
    cart: ['a-lop', 'a-lin', 'a-luc'],
  },
  repairF3: {
    id: 'repairF3',
    track: 'fiction',
    emptyStart: false,
    title: 'Repair Shelf',
    skill: 'Fiction order (stocked shelf repair)',
    shelfName: 'Fiction L',
    anchors: ['a-lan', 'a-lev', 'a-lim', 'a-liu', 'a-low', 'a-lun'],
    cart: ['a-lop', 'a-lee1', 'a-luc', 'a-lin', 'a-lyn'],
  },

  // ---- Nonfiction Track: 5 Empty-Cart Practice Rounds (3, 4, 5, 6, 7 books) ----
  dewE1: {
    id: 'dewE1',
    track: 'nonfiction',
    emptyStart: true,
    title: 'The Left-Behind Cart',
    skill: 'Dewey order (3 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction',
    anchors: [],
    cart: ['ne1-811', 'ne1-220', 'ne1-520'],
  },
  dewE2: {
    id: 'dewE2',
    track: 'nonfiction',
    emptyStart: true,
    title: 'Hundreds Cart',
    skill: 'Dewey order (4 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction',
    anchors: [],
    cart: ['ne2-629', 'ne2-004', 'ne2-932', 'ne2-398'],
  },
  dewE3: {
    id: 'dewE3',
    track: 'nonfiction',
    emptyStart: true,
    title: 'Hundreds & Tens Cart',
    skill: 'Dewey order (5 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction',
    anchors: [],
    cart: ['ne3-796', 'ne3-150', 'ne3-551', 'ne3-741', 'ne3-520'],
  },
  dewE4: {
    id: 'dewE4',
    track: 'nonfiction',
    emptyStart: true,
    title: 'First Decimals Cart',
    skill: 'Dewey decimals (6 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction',
    anchors: [],
    cart: ['ne4-5982', 'ne4-594', 'ne4-599', 'ne4-598', 'ne4-5994', 'ne4-5957'],
  },
  dewE5: {
    id: 'dewE5',
    track: 'nonfiction',
    emptyStart: true,
    title: 'Decimal-Trap Cart',
    skill: 'Dewey decimals (7 books, empty cart)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction',
    anchors: [],
    cart: ['ne5-59934', 'ne5-5991', 'ne5-5999', 'ne5-59912', 'ne5-599', 'ne5-5993', 'ne5-5992'],
  },
  // ---- Nonfiction Track: Stocked Library Shelves (Rounds 6 & 7: books already on shelf) ----
  dewey5: {
    id: 'dewey5',
    track: 'nonfiction',
    emptyStart: false,
    title: 'Stocked Shelf: Hundreds & Tens',
    skill: 'Dewey order (books already on shelf)',
    shelfName: 'Nonfiction 000\u2013999',
    anchors: ['dw1-004', 'dw1-150', 'dw1-292', 'dw1-423', 'dw1-520', 'dw1-629', 'dw1-811', 'dw1-932'],
    cart: ['dw1-551', 'dw1-133', 'dw1-973', 'dw1-310', 'dw1-741'],
    tutorialBook: 'dw1-551',
  },
  decimal7: {
    id: 'decimal7',
    track: 'nonfiction',
    emptyStart: false,
    title: 'Stocked Shelf: Decimal Traps',
    skill: 'Dewey decimals (books already on shelf)',
    shelfName: 'Nonfiction 599s',
    anchors: ['dw2-599', 'dw2-59912', 'dw2-5992', 'dw2-59932', 'dw2-5994', 'dw2-5995', 'dw2-59965', 'dw2-5998'],
    cart: ['dw2-59934', 'dw2-5991', 'dw2-5993', 'dw2-59915', 'dw2-5999', 'dw2-59945', 'dw2-59975'],
  },
  // ---- Nonfiction Track: Fight Repairs (Defend 1 = empty cart, Defend 2 = stocked shelves) ----
  repairNE1: {
    id: 'repairNE1',
    track: 'nonfiction',
    emptyStart: true,
    title: 'Repair Cart',
    skill: 'Dewey order (empty cart repair)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction',
    anchors: [],
    cart: ['dw1-641', 'dw1-031', 'dw1-220'],
  },
  repairNE2: {
    id: 'repairNE2',
    track: 'nonfiction',
    emptyStart: true,
    title: 'Repair Cart',
    skill: 'Dewey decimals (empty cart repair)',
    shelfName: 'Sorting Cart \u00b7 Nonfiction 599s',
    anchors: [],
    cart: ['dw2-5999', 'dw2-5993', 'dw2-59934'],
  },
  repairD1: {
    id: 'repairD1',
    track: 'nonfiction',
    emptyStart: false,
    title: 'Repair Shelf',
    skill: 'Dewey order (stocked shelf repair)',
    shelfName: 'Nonfiction 000\u2013999',
    anchors: ['dw1-004', 'dw1-150', 'dw1-398', 'dw1-520', 'dw1-796', 'dw1-932'],
    cart: ['dw1-220', 'dw1-031', 'dw1-641'],
  },
  repairD2: {
    id: 'repairD2',
    track: 'nonfiction',
    emptyStart: false,
    title: 'Repair Shelf',
    skill: 'Dewey decimals (stocked shelf repair)',
    shelfName: 'Nonfiction 599s',
    anchors: ['dw2-599', 'dw2-5992', 'dw2-5994', 'dw2-5995', 'dw2-59965', 'dw2-59991'],
    cart: ['dw2-59945', 'dw2-59928', 'dw2-59992', 'dw2-5996', 'dw2-59975'],
  },
  // ---- Deferred audit sets (kept for teacher use and tests) ----
  audit: {
    id: 'audit',
    wing: 'Fiction Wing \u00b7 Shelf Audit',
    title: 'Fiction Shelf Audit',
    skill: 'Near-match audit (no hints)',
    shelfName: 'Fiction K\u2013L',
    order: ['a-kae', 'a-lyn', 'a-kea', 'a-luc', 'a-ken', 'a-lop', 'a-kno', 'a-lin', 'a-kra', 'a-lev', 'a-lee1', 'a-lee2', 'a-lan', 'a-lim', 'a-kow', 'a-liu', 'a-kim', 'a-low', 'a-kel', 'a-lun', 'a-kan'],
    culprits: ['a-kan', 'a-kel', 'a-kim', 'a-kow', 'a-lan', 'a-lev', 'a-lin', 'a-lop', 'a-luc', 'a-lyn'],
    explainBook: 'a-kim',
    rewardChoices: ['route', 'index'],
  },
  dewey3: {
    id: 'dewey3',
    wing: 'Nonfiction Wing \u00b7 Shelf Audit',
    title: 'Dewey Shelf Audit',
    skill: 'Dewey decimal audit (no hints)',
    shelfName: 'Nonfiction 500s',
    order: ['d-arn', 'd-oak', 'd-bel', 'd-eck', 'd-kir', 'd-ada', 'd-mor', 'd-rye', 'd-gib', 'd-del', 'd-chu', 'd-lam', 'd-fin', 'd-dav', 'd-gra', 'd-ald', 'd-hul', 'd-cos', 'd-ive', 'd-nur', 'd-far'],
    culprits: ['d-nur', 'd-cos', 'd-lam', 'd-ada', 'd-dav', 'd-ald', 'd-del', 'd-rye', 'd-eck', 'd-oak'],
    explainBook: 'd-dav',
    rewardChoices: ['rescue', 'repair'],
  },
};

export const SET_IDS = Object.keys(SETS);
/** All story & repair shelf sets across both Fiction and Nonfiction tracks. */
export const STORY_SETS = [
  'ficE1', 'ficE2', 'ficE3', 'ficE4', 'ficE5', 'repairFE1', 'repairFE2', 'fic5', 'near7', 'repairF1', 'repairF3',
  'dewE1', 'dewE2', 'dewE3', 'dewE4', 'dewE5', 'repairNE1', 'repairNE2', 'dewey5', 'decimal7', 'repairD1', 'repairD2',
];

/** Catalog records visible in the lookup tool (Fiction & Nonfiction only, no duplicates). */
export function catalogRecords(overrides = {}) {
  return Object.values(BOOKS)
    .filter((b) => !/^(d-|fe\d-|ne\d-)/.test(b.id))
    .map((b) => ({ ...b, availability: overrides[b.id] ?? b.availability }));
}

export const REQUESTS = {
  chaosHidFiction: {
    id: 'chaosHidFiction',
    from: 'A torn page from Ms. Vale\u2019s notebook',
    ask: 'Chaos ripped the spine label off \u201cThe Clockmaker\u2019s Cat\u201d and buried it in the Fiction stacks. Look it up so you know exactly where it belongs.',
    hint: 'Search the catalog by title. Read the call number and the shelf range.',
    answerRecord: 'a-kow',
    bookTitle: 'The Clockmaker\u2019s Cat',
    placeholder: 'Try: clockmaker, or Kowalski',
    options: [
      { id: 'right', text: 'FIC / KOW, in Fiction K\u2013L. Author: Kowalski.' },
      { id: 'title', text: 'FIC / CLO, in Fiction A\u2013D. First word: Clockmaker.' },
      { id: 'first', text: 'FIC / ANY, in Fiction A\u2013D. First name: Anya.' },
    ],
    correct: 'right',
    why: 'The record says FIC / KOW. Fiction files by the author\u2019s last name (Kowalski), not the title or first name.',
  },
  chaosHid: {
    id: 'chaosHid',
    from: 'A torn page from Ms. Vale\u2019s notebook',
    ask: 'Chaos ripped the spine label off \u201cBats at Dusk\u201d and buried it in the Nonfiction stacks. Look it up so you know exactly where it belongs.',
    hint: 'Search the catalog by title. Read the call number and the shelf range.',
    answerRecord: 'dw2-5994',
    bookTitle: 'Bats at Dusk',
    placeholder: 'Try: bats, or Finn',
    options: [
      { id: 'right', text: '599.4 / FIN, in Nonfiction 599s.' },
      { id: 'fic', text: 'FIC / FIN, in Fiction. The author is Finn.' },
      { id: 'whole', text: '594 / FIN, in Nonfiction 500s.' },
    ],
    correct: 'right',
    why: 'The record says 599.4 / FIN. Nonfiction files by Dewey number, not author, and the decimal matters: 599.4 is not 594.',
  },
};

export function requestForTrack(track = 'fiction') {
  return track === 'nonfiction' ? REQUESTS.chaosHid : REQUESTS.chaosHidFiction;
}
