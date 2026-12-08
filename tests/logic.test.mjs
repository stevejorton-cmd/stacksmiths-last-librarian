// Pure-logic tests: call numbers, shelving, hints, story sets, catalog CSV,
// schema-2 saves (with v1 migration) and resume mapping. Run with `npm test`.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  compareDewey, compareInSection, makeConfig, sectionOf, parseCallNumber, formatCallNumber, sortForShelf, isOrdered,
} from '../src/logic/callnumber.js';
import {
  createShelfState, orderWithout, placeBook, returnToCart, isPlacementCorrect, correctlyPlaced, checkShelf, hintFor, explainQuiz, makeAudit,
} from '../src/logic/shelf.js';
import { validateCatalogCSV, csvTemplate, parseCSV, searchCatalog } from '../src/logic/catalog.js';
import {
  loadSave, writeSave, exportSave, importSave, memoryStorage, SAVE_KEY, BACKUP_KEY, SCHEMA_VERSION, NEW_STORY_NOTICE,
} from '../src/logic/save.js';
import { BOOKS, SETS, STORY_SETS, DEWEY_AUDIT_IDS, REQUESTS, catalogRecords } from '../src/data/books.js';
import { resumable } from '../src/ui/resume.js';

const bk = (cn, title = 'T') => ({ id: cn, title, callNumber: parseCallNumber(cn) });

// ---------------------------------------------------------------- call numbers
test('fiction compares by author label, letter by letter', () => {
  assert.ok(compareInSection(bk('FIC / REY'), bk('FIC / RIV')) < 0);
  assert.ok(compareInSection(bk('FIC / RIV'), bk('FIC / ROB')) < 0);
  assert.ok(compareInSection(bk('FIC / SAL'), bk('FIC / SAN')) < 0);
  assert.equal(compareInSection(bk('FIC / LEE'), bk('FIC / LEE')), 0);
});

test('Dewey decimals compare digit by digit, never as whole numbers', () => {
  assert.ok(compareDewey('599.3', '599.34') < 0);
  assert.ok(compareDewey('599.34', '599.9') < 0);
  assert.ok(compareDewey('599', '599.1') < 0);
  assert.ok(compareDewey('100', '599') < 0);
  assert.equal(compareDewey('599.30', '599.3') >= 0, true);
  const sorted = sortForShelf([bk('599.9 / A'), bk('599.34 / A'), bk('599.3 / A'), bk('599 / A')]);
  assert.deepEqual(sorted.map((b) => b.callNumber[0]), ['599', '599.3', '599.34', '599.9']);
});

test('identical codes: either order unless the library chooses a title tie-break', () => {
  const a = bk('FIC / LEE', 'Zebra Days');
  const b = bk('FIC / LEE', 'The Apple Orchard');
  assert.ok(isOrdered([a, b]) && isOrdered([b, a]));
  const cfg = makeConfig({ tieBreak: 'title' });
  assert.ok(compareInSection(b, a, cfg) < 0, 'leading article ignored: Apple before Zebra');
  assert.ok(!isOrdered([a, b], cfg));
});

test('sections default to Fiction and Nonfiction only (no GN or BIO), and remain configurable', () => {
  assert.equal(sectionOf(['FIC', 'RIV']), 'fiction');
  assert.equal(sectionOf(['GN', 'OKA']), null, 'GN removed from defaults');
  assert.equal(sectionOf(['BIO', 'HAL']), null, 'BIO removed from defaults');
  assert.equal(sectionOf(['599.34', 'ALD']), 'nonfiction');
  assert.equal(sectionOf(['E', 'ABC']), null);
  assert.equal(sectionOf(['E', 'ABC'], makeConfig({ sections: { E: 'fiction' } })), 'fiction');
  assert.equal(formatCallNumber('FIC|RIV'), 'FIC / RIV');
  // No GN or BIO books in the default student catalog
  const recs = catalogRecords();
  assert.ok(recs.every((r) => !['GN', 'BIO'].includes(parseCallNumber(r.callNumber)[0])), 'catalog has no GN or BIO');
});

// ---------------------------------------------------------------- shelving
const fic5Shelf = () => createShelfState({ shelf: SETS.fic5.anchors, cart: SETS.fic5.cart });

const validGapsFor = (state, id) => {
  const gaps = [];
  const max = orderWithout(state, id).length;
  for (let g = 0; g <= max; g++) {
    const s = placeBook(state, id, g);
    const i = s.order.indexOf(id);
    const L = s.order[i - 1];
    const R = s.order[i + 1];
    const okL = !L || compareInSection(BOOKS[L], BOOKS[id]) <= 0;
    const okR = !R || compareInSection(BOOKS[id], BOOKS[R]) <= 0;
    if (isPlacementCorrect(s, id, BOOKS) && okL && okR) gaps.push(g);
  }
  return gaps;
};
const gapFor = (state, id) => {
  const g = validGapsFor(state, id);
  return g.length ? g[0] : -1;
};

test('Owls of Blackwater (FIC / RIV) belongs between REY and ROB', () => {
  let s = fic5Shelf();
  const g = gapFor(s, 'f-riv');
  s = placeBook(s, 'f-riv', g);
  const i = s.order.indexOf('f-riv');
  assert.equal(s.order[i - 1], 'f-rey');
  assert.equal(s.order[i + 1], 'f-rob');
});

test('placement is judged against fixed anchors, and a full correct shelf passes', () => {
  let s = fic5Shelf();
  assert.equal(checkShelf(s, BOOKS).problem.type, 'unplaced');
  for (const id of SETS.fic5.cart) s = placeBook(s, id, gapFor(s, id));
  assert.deepEqual(correctlyPlaced(s, BOOKS).sort(), [...SETS.fic5.cart].sort());
  assert.equal(checkShelf(s, BOOKS).ok, true);
});

test('empty-cart rounds (zero anchors) validate ordering, detect swaps, and give neighbor hints', () => {
  let s = createShelfState({ shelf: SETS.ficE1.anchors, cart: SETS.ficE1.cart });
  assert.equal(s.order.length, 0);
  // Hint on completely empty cart guides the student to place the first book
  const hEmpty = hintFor(s, 'fe1-tor', 2, BOOKS);
  assert.match(hEmpty.text, /empty/i);
  // Place TOR first, then BAR *after* TOR (wrong order!), then LEE at end
  s = placeBook(s, 'fe1-tor', 0);
  assert.equal(isPlacementCorrect(s, 'fe1-tor', BOOKS), true);
  s = placeBook(s, 'fe1-bar', 1); // [TOR, BAR] -> wrong!
  assert.equal(isPlacementCorrect(s, 'fe1-bar', BOOKS), false);
  s = placeBook(s, 'fe1-lee', 2); // [TOR, BAR, LEE]
  const chk = checkShelf(s, BOOKS);
  assert.equal(chk.ok, false);
  assert.equal(chk.problem.type, 'order');
  assert.match(chk.problem.message, /swapped/i);
  // Hint level 3 on empty cart highlights placed peers
  const hPeer = hintFor(s, 'fe1-lee', 3, BOOKS);
  assert.deepEqual(hPeer.highlight.sort(), ['fe1-bar', 'fe1-tor']);
  // Fix order -> BAR, LEE, TOR -> passes!
  s = placeBook(s, 'fe1-bar', 0); // [BAR, TOR, LEE]
  s = placeBook(s, 'fe1-lee', 1); // [BAR, LEE, TOR]
  assert.equal(checkShelf(s, BOOKS).ok, true);
});

test('every story & repair set across Fiction and Nonfiction tracks has <= 7 cart books, 1 exact gap per book, and passes checkShelf', () => {
  assert.equal(STORY_SETS.length, 22);
  for (const setId of STORY_SETS) {
    const set = SETS[setId];
    assert.ok(set, `set ${setId} exists`);
    assert.ok(set.cart.length <= 7, `${setId} has ${set.cart.length} cart books`);
    assert.ok(isOrdered(set.anchors.map((id) => BOOKS[id])), `${setId} anchors start ordered`);
    let s = createShelfState({ shelf: set.anchors, cart: set.cart });
    for (const id of set.cart) {
      const gaps = validGapsFor(s, id);
      assert.equal(gaps.length, 1, `${setId}/${id} should have 1 valid gap, got ${gaps.length}`);
      s = placeBook(s, id, gaps[0]);
    }
    assert.equal(checkShelf(s, BOOKS).ok, true, `${setId} passes checkShelf`);
  }
});

test('two books sharing an anchor gap must be in order with each other, while misplaced outsiders are ignored', () => {
  let s = createShelfState({ shelf: ['f-pel', 'f-pri', 'f-rey', 'f-rob'], cart: ['f-pin', 'f-pow', 'f-tuc'] });
  // Both PIN and POW belong between PEL (idx 0) and PRI (idx 1).
  s = placeBook(s, 'f-pin', 1); // PEL, PIN, PRI, ...
  assert.equal(isPlacementCorrect(s, 'f-pin', BOOKS), true);
  // Put POW BEFORE PIN (wrong peer order!) -> POW is not in valid relative order.
  s = placeBook(s, 'f-pow', 1); // PEL, POW, PIN, PRI, ...
  assert.equal(isPlacementCorrect(s, 'f-pow', BOOKS), false);
  // Put POW AFTER PIN -> both correct!
  s = placeBook(s, 'f-pow', 2); // PEL, PIN, POW, PRI, ...
  assert.equal(isPlacementCorrect(s, 'f-pin', BOOKS), true);
  assert.equal(isPlacementCorrect(s, 'f-pow', BOOKS), true);
  // Drop an unrelated misplaced book (TUC) between PEL and PIN -> PIN & POW stay correct!
  s = placeBook(s, 'f-tuc', 1); // PEL, TUC, PIN, POW, PRI, ...
  assert.equal(isPlacementCorrect(s, 'f-tuc', BOOKS), false);
  assert.equal(isPlacementCorrect(s, 'f-pin', BOOKS), true);
  assert.equal(isPlacementCorrect(s, 'f-pow', BOOKS), true);
});

test('a wrong placement gets one explained problem naming the deciding letter', () => {
  let s = fic5Shelf();
  for (const id of SETS.fic5.cart) s = placeBook(s, id, gapFor(s, id));
  s = placeBook(s, 'f-riv', 0); // move RIV to the very start
  const r = checkShelf(s, BOOKS);
  assert.equal(r.ok, false);
  assert.equal(r.problem.bookId, 'f-riv');
  assert.match(r.problem.message, /RIV/);
  assert.match(r.problem.message, /letter/i);
});

test('hints never move books and never mark anything correct', () => {
  const s = placeBook(fic5Shelf(), 'f-riv', 0);
  const before = JSON.stringify(s);
  for (const level of [1, 2, 3]) {
    const h = hintFor(s, 'f-pin', level, BOOKS);
    assert.equal(h.level, level);
    assert.ok(h.text.length > 10);
  }
  assert.equal(JSON.stringify(s), before);
  const h3 = hintFor(s, 'f-riv', 3, BOOKS);
  assert.deepEqual(h3.highlight.sort(), ['f-rey', 'f-rob']);
  assert.match(hintFor(s, 'f-riv', 1, BOOKS).text, /not the title/);
});

test('return to cart and re-place keeps state consistent', () => {
  let s = placeBook(fic5Shelf(), 'f-riv', 3);
  s = returnToCart(s, 'f-riv');
  assert.ok(s.cart.includes('f-riv'));
  assert.ok(!s.order.includes('f-riv'));
});

test('explanation quiz has exactly one correct answer and offers title/color distractors', () => {
  let s = fic5Shelf();
  s = placeBook(s, 'f-riv', gapFor(s, 'f-riv'));
  const q = explainQuiz(s, 'f-riv', BOOKS);
  assert.equal(q.options.filter((o) => o.correct).length, 1);
  assert.ok(q.options.some((o) => o.id === 'title'));
  assert.ok(q.options.some((o) => o.id === 'color'));
});

test('deferred audit set: culprits start misplaced; fixing them passes the check', () => {
  const A = SETS.audit;
  let s = createShelfState({ shelf: A.order, cart: [], anchors: A.order.filter((id) => !A.culprits.includes(id)), eligible: A.culprits });
  for (const c of A.culprits) assert.equal(isPlacementCorrect(s, c, BOOKS), false, c);
  assert.equal(checkShelf(s, BOOKS).ok, false);
  for (const c of A.culprits) s = placeBook(s, c, gapFor(s, c));
  assert.equal(checkShelf(s, BOOKS).ok, true);
});

test('generated audits are deterministic for a seed and use real misplacements', () => {
  const a = makeAudit(DEWEY_AUDIT_IDS, BOOKS, undefined, 11, 3);
  const b = makeAudit(DEWEY_AUDIT_IDS, BOOKS, undefined, 11, 3);
  assert.deepEqual(a, b);
  assert.equal(a.culprits.length, 3);
  const s = createShelfState({ shelf: a.order, cart: [], anchors: a.order.filter((id) => !a.culprits.includes(id)), eligible: a.culprits });
  for (const c of a.culprits) assert.equal(isPlacementCorrect(s, c, BOOKS), false);
});

// ---------------------------------------------------------------- catalog
test('catalog search finds both Bats at Dusk (Nonfiction) and The Clockmaker\'s Cat (Fiction) lookup records', () => {
  const recs = catalogRecords({ 'dw2-5994': 'on_shelf' });
  const hit = searchCatalog(recs, 'bats at dusk', 'title');
  assert.equal(hit.length, 1);
  assert.equal(hit[0].id, REQUESTS.chaosHid.answerRecord);
  assert.equal(formatCallNumber(hit[0].callNumber), '599.4 / FIN');
  assert.equal(hit[0].availability, 'on_shelf');
  const byAuthor = searchCatalog(recs, 'finn', 'author');
  assert.ok(byAuthor.some((r) => r.id === 'dw2-5994'));

  const ficHit = searchCatalog(recs, 'clockmaker', 'title');
  assert.equal(ficHit.length, 1);
  assert.equal(ficHit[0].id, REQUESTS.chaosHidFiction.answerRecord);
  assert.equal(formatCallNumber(ficHit[0].callNumber), 'FIC / KOW');
  const byKow = searchCatalog(recs, 'kowalski', 'author');
  assert.ok(byKow.some((r) => r.id === 'a-kow'));
});

test('CSV template round-trips and validates', () => {
  const v = validateCatalogCSV(csvTemplate());
  assert.equal(v.errors.length, 0, JSON.stringify(v.errors));
  assert.ok(v.records.length >= 1);
  assert.ok(Array.isArray(v.records[0].callNumber));
});

test('CSV rejects student or patron columns, missing headers, and bad rows', () => {
  const withStudent = 'title,author,call_number,section,shelf_range,availability,student_name\nA,B,FIC / ABC,fiction,Fiction A,on_shelf,Jo';
  const ws = validateCatalogCSV(withStudent);
  assert.ok(ws.errors.some((e) => /student|patron/i.test(e.message)));
  assert.equal(ws.records.length, 0, 'nothing is imported from a file with student columns');
  assert.ok(validateCatalogCSV('title,author\nA,B').errors.length > 0);
  const bad = 'title,author,call_number,section,shelf_range,availability\n,B,,fiction,Fiction A,maybe';
  const r = validateCatalogCSV(bad);
  assert.equal(r.records.length, 0);
  assert.ok(r.errors.length > 0);
  assert.deepEqual(parseCSV('a,"b, c",d\n1,"say ""hi""",3')[1], ['1', 'say "hi"', '3']);
});

// ---------------------------------------------------------------- saves (schema 2)
test('saves round-trip at schema 2, drop unknown keys, and recover from corruption', () => {
  assert.equal(SCHEMA_VERSION, 2);
  const st = memoryStorage();
  assert.equal(writeSave(st, { step: 'round:r2', seed: 42, studentName: 'Jo', sort: { placed: { 'm-mon': 'fiction' } } }), true);
  const { data, notice } = loadSave(st);
  assert.equal(notice, null);
  assert.equal(data.schema, 2);
  assert.equal(data.step, 'round:r2');
  assert.equal(data.seed, 42);
  assert.equal(data.studentName, undefined);
  assert.deepEqual(data.sort.placed, { 'm-mon': 'fiction' });
  st.setItem(SAVE_KEY, '{not json');
  const r = loadSave(st);
  assert.equal(r.data, null);
  assert.match(r.notice, /fresh start/);
  assert.equal(st.getItem(BACKUP_KEY), '{not json');
  assert.equal(st.getItem(SAVE_KEY), null);
});

test('v1 saves migrate cleanly to schema 2 with settings kept and a notice', () => {
  const st = memoryStorage();
  st.setItem(SAVE_KEY, JSON.stringify({
    schema: 1,
    step: 'fiction',
    settings: { sound: false, reduceMotion: true, magnifier: true },
    teacher: { tieBreak: 'title', auditSource: 'custom', extraPrefixes: { E: 'fiction' } },
  }));
  const { data, notice } = loadSave(st);
  assert.equal(notice, NEW_STORY_NOTICE);
  assert.equal(data.schema, 2);
  assert.equal(data.step, 'title');
  assert.equal(data.flags.fromV1, true);
  assert.equal(data.settings.reduceMotion, true);
  assert.equal(data.teacher.tieBreak, 'title');
  assert.equal(data.teacher.auditSource, undefined);
  assert.deepEqual(data.teacher.extraPrefixes, { E: 'fiction' });
});

test('export/import checks the file type and schema', () => {
  const text = exportSave({ step: 'round:r5', seed: 99 });
  const got = importSave(text);
  assert.equal(got.step, 'round:r5');
  assert.equal(got.schema, 2);
  assert.throws(() => importSave('{"step":"x"}'), /not a Stacksmiths/);
  assert.throws(() => importSave('{"app":"stacksmiths","schema":99}'), /newer/);
});

test('resume maps live fights and tools to safe restart points', () => {
  assert.equal(resumable('fight:1'), 'ready:1');
  assert.equal(resumable('fight:2'), 'ready:2');
  assert.equal(resumable('audit'), 'end');
  assert.equal(resumable('lab'), 'title');
  assert.equal(resumable('print'), 'title');
  assert.equal(resumable('round:r3'), 'round:r3');
  assert.equal(resumable(undefined), 'title');
});

test('deciding-mark helper highlights exact deciding letter and Dewey decimal digit', async () => {
  const { highlightCallNumberHTML, compareStripHTML } = await import('../src/ui/html.js');
  const riv = highlightCallNumberHTML(BOOKS['f-riv'], BOOKS['f-rey']);
  assert.ok(riv.includes('R<mark class="decide-char">I</mark>V'), `expected highlighted I in RIV, got ${riv}`);
  const dec = highlightCallNumberHTML(BOOKS['dw2-59934'], BOOKS['dw2-59932']);
  assert.ok(dec.includes('599.3<mark class="decide-char">4</mark>'), `expected highlighted 4 in 599.34, got ${dec}`);
  const strip = compareStripHTML(BOOKS['f-rey'], BOOKS['f-riv'], BOOKS['f-rob']);
  assert.ok(strip.includes('Deciding mark:') && strip.includes('cmp-held'), 'renders neutral deciding-mark strip');
});

test('per-form combat kinetic profiles differentiate heavy, agile, and precision guardians', async () => {
  const { combatKineticProfile } = await import('../src/ui/fx.js');
  const heavy = combatKineticProfile('dictionary-golem');
  const agile = combatKineticProfile('atlas-glider');
  const prec = combatKineticProfile('catalog-crane');
  assert.equal(heavy.archetype, 'heavy');
  assert.equal(agile.archetype, 'agile');
  assert.equal(prec.archetype, 'precision');
  assert.ok(heavy.hopCount >= 2 && heavy.hitstopMs > agile.hitstopMs, 'heavy form stomps with deeper hitstop');
  assert.ok(Math.abs(agile.arcY) > Math.abs(heavy.arcY) && agile.ghostTimes.length >= 4, 'agile form soars higher with faster ghosts');
  assert.ok(agile.idleTempoMs < prec.idleTempoMs && prec.idleTempoMs < heavy.idleTempoMs, 'idle tempos scale by weight class');
});

test('shuffle-bag starting stances cycle all 5 poses before repeating and never repeat across refill', async () => {
  const { STANCE_POOL, pickBattleStartingPose, resetStanceBags } = await import('../src/ui/fx.js');
  resetStanceBags();
  assert.equal(STANCE_POOL.length, 5);
  let prev = null;
  for (let cycle = 0; cycle < 6; cycle++) {
    const seen = new Set();
    for (let i = 0; i < STANCE_POOL.length; i++) {
      const s = pickBattleStartingPose('unit-test-hero');
      assert.ok(STANCE_POOL.includes(s), `valid stance ${s}`);
      assert.notEqual(s, prev, 'never repeats back-to-back across refill boundaries');
      assert.ok(!seen.has(s), `no duplicate ${s} inside a single shuffle bag`);
      seen.add(s);
      prev = s;
    }
    assert.equal(seen.size, 5, 'all 5 stances visited per bag');
  }
});

test('universal facing registry aligns left-side hero facing right and right-side foes facing left', async () => {
  const { fighterNaturalFacing, duelFaceScaleFor } = await import('../src/ui/fx.js');
  assert.equal(fighterNaturalFacing('atlas-glider'), 'right');
  assert.equal(fighterNaturalFacing('dogear'), 'left');
  assert.equal(fighterNaturalFacing('chaos'), 'left');
  assert.equal(duelFaceScaleFor('atlas-glider', 'bot'), 1);
  assert.equal(duelFaceScaleFor('dogear', 'foe'), 1);
  assert.equal(duelFaceScaleFor('chaos', 'foe'), 1);
  assert.equal(duelFaceScaleFor('dogear', 'bot'), -1);
  assert.equal(duelFaceScaleFor('atlas-glider', 'foe'), -1);
});
