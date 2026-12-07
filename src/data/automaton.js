// Stacksmith build options. Data only: the fight rules live in logic/fight.js.
// 10 frames x 5 cores = 50 bot types. 8 attacks x 8 defenses = 64 fighting
// styles. With core specials and frame traits: 3,200 fight builds, all
// fairness-tested in tests/fight.test.mjs. Looks never change strength.

/** Frames: overall body shape + one passive trait. `planDoes` avoids Chaos/fight spoilers before midnight. */
export const FRAMES = [
  { id: 'atlas-glider', name: 'Atlas Glider', blurb: 'Map-page wings and a light brass frame.', trait: 'Glide', does: 'The first Chaos hit when defending misses.', planDoes: 'Dodges the very first hit that comes its way.' },
  { id: 'dictionary-golem', name: 'Dictionary Golem', blurb: 'Huge tome feet and thick leather armor.', trait: 'Tome Feet', does: 'Shoves never knock it off balance or knock parts off.', planDoes: 'Shoves never knock it off balance or shake parts loose.' },
  { id: 'bookworm-runner', name: 'Bookworm Runner', blurb: 'A long, low body on quick little legs.', trait: 'Burrow', does: 'After every repair, its next strike deals 2 extra.', planDoes: 'After snapping loose parts back on, its next strike deals 2 extra.' },
  { id: 'folio-tortoise', name: 'Folio Tortoise', blurb: 'A domed shell of stacked folios.', trait: 'Hard Cover', does: 'Scatters knock off only 1 part, and the shell bounces 1 damage back.', planDoes: 'Scatters knock off only 1 part, and the shell bounces 1 impact back.' },
  { id: 'pocket-reader', name: 'Pocket Reader', blurb: 'Small, quick, and full of pockets.', trait: 'Pocket Pages', does: 'Starts ready to defend with its Power Move charged.', planDoes: 'Starts out charged with its Power Move ready right away.' },
  { id: 'index-spider', name: 'Index Spider', blurb: 'Eight bookmark legs and a card-file body.', trait: 'Spider Silk', does: 'Once while defending, snaps back the parts lost in a big hit, and its next strike deals 2 extra.', planDoes: 'Once when needed, snaps lost parts right back on and its next strike deals 2 extra.' },
  { id: 'accordion-serpent', name: 'Accordion Serpent', blurb: 'A coiling body of folded pages.', trait: 'Coil', does: 'Every third Chaos hit is absorbed by its coils.', planDoes: 'Its coils absorb every third hit without losing a part.' },
  { id: 'bookend-beetle', name: 'Bookend Beetle', blurb: 'Heavy bookend horns and a hard back.', trait: 'Beetle Shell', does: 'Tangles never let Chaos pull pages back.', planDoes: 'Heavy horns keep Tangles from pulling loose pages away.' },
  { id: 'popup-hopper', name: 'Pop-up Hopper', blurb: 'Spring legs made from pop-up pages.', trait: 'Pop-Up', does: 'Its first strike after defending deals 1 extra.', planDoes: 'Its first strike after defending deals 1 extra.' },
  { id: 'catalog-crane', name: 'Catalog Crane', blurb: 'A long neck and a catalog-drawer body.', trait: 'Long Reach', does: 'Its first strike while defending deals 2 extra.', planDoes: 'Its very first strike reaches far and deals 2 extra.' },
];

/** Cores: the glowing heart. Each gives one Power Move (charged by repairs). */
export const CORES = [
  { id: 'lamp', name: 'Lamp Core', color: '#ffd76a', special: 'Spotlight', does: 'Power Move: Chaos\u2019s next move misses, and your next strike deals 3 extra.', planDoes: 'Blocks the next incoming hit, and your next strike deals 3 extra.' },
  { id: 'clasp', name: 'Clasp Core', color: '#e4b64f', special: 'Counter-Clasp', does: 'Power Move: lock out Chaos\u2019s next move and strike back for 3.', planDoes: 'Locks out the next incoming hit and strikes back for 3.' },
  { id: 'quill', name: 'Quill Core', color: '#9fd7ff', special: 'Quick Ink', does: 'Power Move: deal 3 right away. Quill also charges after just 2 repair books.', planDoes: 'Deals 3 right away, and charges faster when putting scattered shelves back in order.' },
  { id: 'compass', name: 'Compass Core', color: '#9ff0c0', special: 'Redirect', does: 'Power Move: turn Chaos\u2019s next move back on itself for 3.', planDoes: 'Turns the next incoming hit right back where it came from for 3.' },
  { id: 'hourglass', name: 'Hourglass Core', color: '#ffb38a', special: 'Rewind', does: 'Power Move: deal 2, then take one more action before Chaos moves.', planDoes: 'Deals 2, then lets your Stacksmith take one more action right away.' },
];

/**
 * Chaos attack kinds. Every fight script uses all three equally often, so no
 * attack or defense is favored by the script.
 */
export const CHAOS_KINDS = {
  scatter: { id: 'scatter', name: 'Scatter', does: 'knocks off 2 parts' },
  shove: { id: 'shove', name: 'Shove', does: 'knocks off 1 part and staggers you (your next strike deals 1 less)' },
  tangle: { id: 'tangle', name: 'Tangle', does: 'knocks off 1 part and pulls 1 page back into Chaos' },
};

/**
 * Attacks. Base 2 damage. `bonus` describes when it deals 1 extra.
 * `word` builds the fighting-style title with a defense `word`.
 */
export const ATTACKS = [
  { id: 'spine-slam', name: 'Spine Slam', up: 'Spine Crusher', word: 'Iron', does: 'Deal 2. Deal 1 extra if Chaos is about to Shove.', planDoes: 'Deal 2. Deal 1 extra against a Shove.', bonusKind: 'shove' },
  { id: 'page-storm', name: 'Page Storm', up: 'Page Hurricane', word: 'Storm', does: 'Deal 2. Deal 1 extra if Chaos is about to Scatter.', planDoes: 'Deal 2. Deal 1 extra against a Scatter.', bonusKind: 'scatter' },
  { id: 'bookmark-whip', name: 'Bookmark Whip', up: 'Ribbon Cyclone', word: 'Lash', does: 'Deal 2. Deal 1 extra if Chaos is about to Tangle.', planDoes: 'Deal 2. Deal 1 extra against a Tangle.', bonusKind: 'tangle' },
  { id: 'quill-volley', name: 'Quill Volley', up: 'Quill Tempest', word: 'Arrow', does: 'Deal 2. Deal 1 extra if you defended last turn.', planDoes: 'Deal 2. Deal 1 extra if you defended last turn.', rule: 'afterDefend' },
  { id: 'tome-drop', name: 'Tome Drop', up: 'Encyclopedia Drop', word: 'Thunder', does: 'Deal 3. Needs a turn to reload after each use.', planDoes: 'Deal 3. Needs a turn to reload after each use.', rule: 'reload' },
  { id: 'ribbon-lash', name: 'Ribbon Lash', up: 'Ribbon Snare', word: 'Snare', does: 'Deal 2 and snare Chaos: its next move knocks off 1 fewer part and cannot stagger you or pull pages back.', planDoes: 'Deal 2 and snare trouble so its next move knocks off 1 fewer part and loses its extra effect.', rule: 'snare' },
  { id: 'footnote-barrage', name: 'Footnote Barrage', up: 'Footnote Avalanche', word: 'Echo', does: 'Deal 2, then 3, then 4 if you keep using it turn after turn.', planDoes: 'Deal 2, then 3, then 4 if you keep using it turn after turn.', rule: 'ramp' },
  { id: 'index-strike', name: 'Index Strike', up: 'Master Index', word: 'Prism', does: 'Deal 2. Deal 1 extra while no parts are missing.', planDoes: 'Deal 2. Deal 1 extra while all parts are firmly in place.', rule: 'fullBuild' },
];

/**
 * Defenses. Each one fully blocks one Chaos kind (`blocks`) and softens
 * another (`softens`), or has its own rule.
 */
export const DEFENSES = [
  { id: 'book-shield', name: 'Book Shield', up: 'Atlas Shield', word: 'Bulwark', does: 'Blocks a Scatter completely. Softens a Shove (no stagger).', blocks: 'scatter', softens: 'shove' },
  { id: 'bookend-brace', name: 'Bookend Brace', up: 'Granite Bookends', word: 'Anchor', does: 'Blocks a Shove completely. Softens a Scatter (only 1 part).', blocks: 'shove', softens: 'scatter' },
  { id: 'dust-jacket-cloak', name: 'Dust-Jacket Cloak', up: 'Shadow Jacket', word: 'Shadow', does: 'Blocks a Tangle completely. Your next strike deals 1 extra.', blocks: 'tangle', rider: 'nextPlus' },
  { id: 'page-flutter-dodge', name: 'Page-Flutter Dodge', up: 'Whirlwind Dodge', word: 'Dancer', does: 'Dodges a Scatter completely. Your next strike deals 1 extra.', blocks: 'scatter', rider: 'nextPlus' },
  { id: 'clasp-lock', name: 'Clasp Lock', up: 'Vault Clasp', word: 'Lockdown', does: 'Blocks a Tangle completely. Softens a Shove (no stagger).', blocks: 'tangle', softens: 'shove' },
  { id: 'glue-mend', name: 'Glue Mend', up: 'Bookbinder\u2019s Glue', word: 'Mender', does: 'Take the hit, then glue 2 lost parts back on.', rule: 'mend' },
  { id: 'shelf-wall', name: 'Shelf Wall', up: 'Fortress Shelf', word: 'Fortress', does: 'Blocks a Shove completely. Softens a Tangle (no pages pulled back).', blocks: 'shove', softens: 'tangle' },
  { id: 'laminate-coat', name: 'Laminate Coat', up: 'Diamond Laminate', word: 'Gleam', does: 'Softens every incoming move: Scatter takes 1 part, Shove and Tangle take none.', rule: 'laminate' },
];

export const TRIMS = [
  { id: 'brass', name: 'Brass', color: '#E4B64F' },
  { id: 'copper', name: 'Copper', color: '#C8743A' },
  { id: 'silver', name: 'Silver', color: '#C9CFD6' },
  { id: 'emerald', name: 'Emerald', color: '#3FAF7A' },
  { id: 'sapphire', name: 'Sapphire', color: '#4C86D9' },
  { id: 'ruby', name: 'Ruby', color: '#D2475A' },
  { id: 'amethyst', name: 'Amethyst', color: '#9C6BD3' },
  { id: 'ink', name: 'Midnight Ink', color: '#5B6B8C' },
  { id: 'starlight', name: 'Starlight Gold', color: '#FFD966', bonus: true },
  { id: 'velvet', name: 'Moonlit Plum', color: '#8A488C', bonus: true },
];

/** Bot names are picked, never typed: no student text is ever stored. */
export const NAME_FIRST = ['Captain', 'Sir', 'Professor', 'Lady', 'Little', 'Old', 'Major', 'Doctor', 'Agent', 'Scout', 'Baron', 'Madam'];
export const NAME_LAST = ['Sprocket', 'Quillfeather', 'Dogear', 'Bindwell', 'Inkwell', 'Folio', 'Bookend', 'Spineworth', 'Gilt', 'Margin', 'Paperclip', 'Brassbuckle', 'Footnote', 'Hardcover', 'Glossary', 'Ribbon'];

export const FRAME_BY_ID = Object.fromEntries(FRAMES.map((f) => [f.id, f]));
export const CORE_BY_ID = Object.fromEntries(CORES.map((c) => [c.id, c]));
export const ATTACK_BY_ID = Object.fromEntries(ATTACKS.map((a) => [a.id, a]));
export const DEFENSE_BY_ID = Object.fromEntries(DEFENSES.map((d) => [d.id, d]));
export const TRIM_BY_ID = Object.fromEntries(TRIMS.map((t) => [t.id, t]));

/** "Quill-Core Index Spider": one of 50 bot types. */
export function typeName(frameId, coreId) {
  const f = FRAME_BY_ID[frameId];
  const c = CORE_BY_ID[coreId];
  if (!f) return 'Unfinished Stacksmith';
  if (!c) return f.name;
  return `${c.name.replace(' Core', '')}-Core ${f.name}`;
}

/** "Storm Dancer": one of 64 fighting styles (first attack + first defense). */
export function styleName(attackId, defenseId) {
  const a = ATTACK_BY_ID[attackId];
  const d = DEFENSE_BY_ID[defenseId];
  if (!a || !d) return null;
  return `${a.word} ${d.word}`;
}

export function allTypes() {
  return FRAMES.flatMap((f) => CORES.map((c) => typeName(f.id, c.id)));
}

export function allStyles() {
  return ATTACKS.flatMap((a) => DEFENSES.map((d) => styleName(a.id, d.id)));
}

/** Every base fight build: frame x core x attack x defense = 3,200. */
export function allFightBuilds() {
  const out = [];
  for (const f of FRAMES) for (const c of CORES) for (const a of ATTACKS) for (const d of DEFENSES) {
    out.push({ frame: f.id, core: c.id, attacks: [a.id], defenses: [d.id] });
  }
  return out;
}
