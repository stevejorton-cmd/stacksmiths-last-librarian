// Pure-logic tests: call numbers, shelving, hints, rewards, workshop, catalog
// CSV and saves. Run with `npm test` (Node's built-in test runner).
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  compareDewey, compareInSection, makeConfig, sectionOf, parseCallNumber, formatCallNumber, sortForShelf, isOrdered,
} from '../src/logic/callnumber.js';
import {
  createShelfState, placeBook, returnToCart, isPlacementCorrect, correctlyPlaced, checkShelf, hintFor, explainQuiz, makeAudit,
} from '../src/logic/shelf.js';
import { createLedger, awardEcho, lockSet, chooseReward, sanitizeLedger, echoCount } from '../src/logic/rewards.js';
import * as WS from '../src/logic/workshop.js';
import { validateCatalogCSV, csvTemplate, parseCSV, searchCatalog } from '../src/logic/catalog.js';
import { loadSave, writeSave, exportSave, importSave, memoryStorage, SAVE_KEY, BACKUP_KEY } from '../src/logic/save.js';
import { BOOKS, SETS, DEWEY_AUDIT_IDS, REQUESTS, catalogRecords } from '../src/data/books.js';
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

test('sections map from the first spine line and are configurable', () => {
  assert.equal(sectionOf(['FIC', 'RIV']), 'fiction');
  assert.equal(sectionOf(['GN', 'OKA']), 'graphic');
  assert.equal(sectionOf(['BIO', 'HAL']), 'biography');
  assert.equal(sectionOf(['599.34', 'ALD']), 'nonfiction');
  assert.equal(sectionOf(['E', 'ABC']), null);
  assert.equal(sectionOf(['E', 'ABC'], makeConfig({ sections: { E: 'fiction' } })), 'fiction');
  assert.equal(formatCallNumber('FIC|RIV'), 'FIC / RIV');
});

// ---------------------------------------------------------------- shelving
const fictionShelf = () => createShelfState({ shelf: SETS.fiction.anchors, cart: SETS.fiction.cart });
// First gap where the book is correct against the anchors AND in order with
// any other placed book sharing that gap.
const gapFor = (state, id) => {
  for (let g = 0; g <= state.order.length; g++) {
    const s = placeBook(state, id, g);
    const i = s.order.indexOf(id);
    const L = s.order[i - 1];
    const R = s.order[i + 1];
    const okL = !L || compareInSection(BOOKS[L], BOOKS[id]) <= 0;
    const okR = !R || compareInSection(BOOKS[id], BOOKS[R]) <= 0;
    if (isPlacementCorrect(s, id, BOOKS) && okL && okR) return g;
  }
  return -1;
};

test('Owls of Blackwater (FIC / RIV) belongs between REY and ROB', () => {
  let s = fictionShelf();
  const g = gapFor(s, 'f-riv');
  s = placeBook(s, 'f-riv', g);
  const i = s.order.indexOf('f-riv');
  assert.equal(s.order[i - 1], 'f-rey');
  assert.equal(s.order[i + 1], 'f-rob');
});

test('placement is judged against fixed anchors, and a full correct shelf passes', () => {
  let s = fictionShelf();
  assert.equal(checkShelf(s, BOOKS).problem.type, 'unplaced');
  for (const id of SETS.fiction.cart) s = placeBook(s, id, gapFor(s, id));
  assert.deepEqual(correctlyPlaced(s, BOOKS).sort(), [...SETS.fiction.cart].sort());
  assert.equal(checkShelf(s, BOOKS).ok, true);
});

test('two books sharing an anchor gap must be in order with each other, while misplaced outsiders are ignored', () => {
  let s = fictionShelf();
  // Both PIN and POW belong between PEL (idx 1) and PRI (idx 2).
  s = placeBook(s, 'f-pin', 2); // PEL, PIN, PRI
  assert.equal(isPlacementCorrect(s, 'f-pin', BOOKS), true);
  // Put POW BEFORE PIN (wrong peer order!) -> neither is in valid relative order.
  s = placeBook(s, 'f-pow', 2); // PEL, POW, PIN, PRI
  assert.equal(isPlacementCorrect(s, 'f-pow', BOOKS), false);
  // Put POW AFTER PIN -> both correct!
  s = placeBook(s, 'f-pow', 3); // PEL, PIN, POW, PRI
  assert.equal(isPlacementCorrect(s, 'f-pin', BOOKS), true);
  assert.equal(isPlacementCorrect(s, 'f-pow', BOOKS), true);
  // Drop an unrelated misplaced book (TUC) between PEL and PIN -> PIN stays correct!
  s = placeBook(s, 'f-tuc', 2); // PEL, TUC, PIN, POW, PRI
  assert.equal(isPlacementCorrect(s, 'f-tuc', BOOKS), false);
  assert.equal(isPlacementCorrect(s, 'f-pin', BOOKS), true);
  assert.equal(isPlacementCorrect(s, 'f-pow', BOOKS), true);
});

test('a wrong placement gets one explained problem naming the deciding letter', () => {
  let s = fictionShelf();
  for (const id of SETS.fiction.cart) s = placeBook(s, id, gapFor(s, id));
  s = placeBook(s, 'f-riv', 0); // move RIV to the very start
  const r = checkShelf(s, BOOKS);
  assert.equal(r.ok, false);
  assert.equal(r.problem.bookId, 'f-riv');
  assert.match(r.problem.message, /RIV/);
  assert.match(r.problem.message, /letter/i);
});

test('hints never move books and never mark anything correct', () => {
  const s = placeBook(fictionShelf(), 'f-riv', 0);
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
  let s = placeBook(fictionShelf(), 'f-riv', 3);
  s = returnToCart(s, 'f-riv');
  assert.ok(s.cart.includes('f-riv'));
  assert.ok(!s.order.includes('f-riv'));
});

test('explanation quiz has exactly one correct answer and offers title/color distractors', () => {
  let s = fictionShelf();
  s = placeBook(s, 'f-riv', gapFor(s, 'f-riv'));
  const q = explainQuiz(s, 'f-riv', BOOKS);
  assert.equal(q.options.filter((o) => o.correct).length, 1);
  assert.ok(q.options.some((o) => o.id === 'title'));
  assert.ok(q.options.some((o) => o.id === 'color'));
});

test('audit set: culprits start misplaced; fixing them passes the check', () => {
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

test('mixed cart progresses 3 -> 5 -> 7 books and every book matches an available bin', () => {
  const stages = SETS.mixed.sortStages;
  assert.deepEqual(stages.map((s) => s.cart.length), [3, 5, 7]);
  for (const st of stages) {
    for (const id of st.cart) {
      const sec = sectionOf(BOOKS[id].callNumber);
      assert.ok(st.bins.includes(sec), `${id} (${sec}) must be in stage bins ${st.bins}`);
    }
  }
  const secs = new Set(SETS.mixed.sortCart.map((id) => sectionOf(BOOKS[id].callNumber)));
  assert.deepEqual([...secs].sort(), ['biography', 'fiction', 'graphic', 'nonfiction']);
});

test('two-wing progression has 30 book placements per wing: 30 Fiction + 30 Dewey', () => {
  const fictionCount = SETS.fiction.cart.length + SETS.fiction2.cart.length + SETS.audit.culprits.length;
  const deweyCount = SETS.dewey1.cart.length + SETS.dewey2.cart.length + SETS.dewey3.culprits.length;
  assert.equal(fictionCount, 30);
  assert.equal(deweyCount, 30);
  assert.equal(fictionCount + deweyCount, 60);

  for (const id of ['fiction', 'fiction2', 'dewey1', 'dewey2']) {
    let s = createShelfState({ shelf: SETS[id].anchors, cart: SETS[id].cart });
    for (const b of SETS[id].cart) { const g = gapFor(s, b); assert.ok(g >= 0, `${id}/${b}`); s = placeBook(s, b, g); }
    assert.equal(checkShelf(s, BOOKS).ok, true, id);
  }
  const D3 = SETS.dewey3;
  let d3 = createShelfState({ shelf: D3.order, cart: [], anchors: D3.order.filter((x) => !D3.culprits.includes(x)), eligible: D3.culprits });
  for (const c of D3.culprits) assert.equal(isPlacementCorrect(d3, c, BOOKS), false, c);
  for (const c of D3.culprits) d3 = placeBook(d3, c, gapFor(d3, c));
  assert.equal(checkShelf(d3, BOOKS).ok, true);
});

// ---------------------------------------------------------------- rewards
test('one echo per book, ever, across re-placement, undo and reload', () => {
  let L = createLedger();
  let r = awardEcho(L, 'fiction', 'f-riv');
  assert.equal(r.awarded, true);
  L = r.ledger;
  assert.equal(awardEcho(L, 'fiction', 'f-riv').awarded, false);
  // Simulate reload through JSON + sanitize.
  const reloaded = sanitizeLedger(JSON.parse(JSON.stringify(L)), new Set(Object.keys(BOOKS)), new Set(Object.keys(SETS)));
  assert.equal(awardEcho(reloaded, 'fiction', 'f-riv').awarded, false);
  assert.equal(echoCount(reloaded), 1);
});

test('one reward choice per completed set, only from its options', () => {
  let L = createLedger();
  assert.equal(chooseReward(L, 'fiction', 'plot', SETS.fiction.rewardChoices).chosen, false, 'not complete yet');
  L = lockSet(L, 'fiction').ledger;
  assert.equal(lockSet(L, 'fiction').locked, false);
  assert.equal(chooseReward(L, 'fiction', 'route', SETS.fiction.rewardChoices).chosen, false, 'wrong set option');
  L = chooseReward(L, 'fiction', 'plot', SETS.fiction.rewardChoices).ledger;
  assert.equal(chooseReward(L, 'fiction', 'guard', SETS.fiction.rewardChoices).chosen, false);
  assert.equal(awardEcho(L, 'fiction', 'f-pin').awarded, false, 'locked set mints nothing');
});

test('sanitizeLedger drops forged or malformed entries', () => {
  const raw = { echoes: { 'f-riv': { setId: 'fiction' }, fake: { setId: 'fiction' }, 'f-pin': { setId: 'nope' } }, sets: { fiction: true, bogus: true, mixed: 'yes' }, choices: { fiction: 'plot', mixed: 'route' } };
  const L = sanitizeLedger(raw, new Set(Object.keys(BOOKS)), new Set(Object.keys(SETS)));
  assert.deepEqual(Object.keys(L.echoes), ['f-riv']);
  assert.deepEqual(L.sets, { fiction: true });
  assert.deepEqual(L.choices, { fiction: 'plot' });
});

test('reward-bearing sets offer two different kits each and cover all six', () => {
  const all = Object.values(SETS).flatMap((s) => s.rewardChoices || []);
  assert.equal(all.length, 6);
  assert.equal(new Set(all).size, 6);
});

// ---------------------------------------------------------------- workshop
test('workshop: snap, stack limit, rotate, undo, body swap, walk check', () => {
  let ws = WS.createWorkshop('atlas-glider');
  const legs = WS.snapIds('atlas-glider').filter((x) => x.startsWith('leg'));
  assert.ok(legs.length >= 1);
  assert.equal(WS.canWalk(ws), false);
  ws = WS.placePart(ws, 'a', legs[0]);
  ws = WS.placePart(ws, 'b', legs[0]);
  assert.equal(WS.canPlace(ws, 'c', legs[0]), false, `max ${WS.MAX_STACK} per snap`);
  for (const l of legs.slice(1)) ws = WS.placePart(ws, `x-${l}`, l);
  assert.equal(WS.canWalk(ws), true);
  ws = WS.rotatePart(ws, 'a');
  ws = WS.undo(ws);
  ws = WS.setBody(ws, 'dictionary-golem');
  assert.equal(ws.body, 'dictionary-golem');
  assert.ok(WS.whereIs(ws, 'a'), 'parts survive a body swap');
  assert.deepEqual(WS.trayIds(ws, ['a', 'b', 'zz']), ['zz']);
});

// ---------------------------------------------------------------- catalog
test('catalog search and the RIV story record', () => {
  const recs = catalogRecords({ 'f-riv': 'unfindable' });
  const hit = searchCatalog(recs, 'blackwater', 'title');
  assert.equal(hit[0].id, 'f-riv');
  assert.equal(hit[0].availability, 'unfindable');
  const lantern = searchCatalog(recs, 'lantern thief', 'title')[0];
  assert.equal(lantern.id, REQUESTS.lantern.answerRecord);
  assert.equal(lantern.availability, 'checked_out');
  const nasser = searchCatalog(recs, 'nasser', 'author');
  assert.equal(nasser.length, 2, 'two copies of the Fern book');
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

// ---------------------------------------------------------------- saves
test('saves round-trip, drop unknown keys, and recover from corruption', () => {
  const st = memoryStorage();
  assert.equal(writeSave(st, { step: 'fiction', ledger: createLedger(), studentName: 'Jo', sort: { placed: { x: 'fiction' } } }), true);
  const { data } = loadSave(st);
  assert.equal(data.step, 'fiction');
  assert.equal(data.studentName, undefined);
  assert.deepEqual(data.sort.placed, { x: 'fiction' });
  st.setItem(SAVE_KEY, '{not json');
  const r = loadSave(st);
  assert.equal(r.data, null);
  assert.match(r.notice, /fresh start/);
  assert.equal(st.getItem(BACKUP_KEY), '{not json');
  assert.equal(st.getItem(SAVE_KEY), null);
});

test('export/import checks the file type and schema', () => {
  const text = exportSave({ step: 'audit', ledger: createLedger() });
  assert.equal(importSave(text).step, 'audit');
  assert.throws(() => importSave('{"step":"x"}'), /not a Stacksmiths/);
  assert.throws(() => importSave('{"app":"stacksmiths","schema":99}'), /newer/);
});

test('resume maps live duels and tools to safe restart points', () => {
  assert.equal(resumable('duel:2'), 'duel-intro:2');
  assert.equal(resumable('lab'), 'title');
  assert.equal(resumable('mixed:sort'), 'mixed:sort');
  assert.equal(resumable(undefined), 'title');
});
