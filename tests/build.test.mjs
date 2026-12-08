// Build-as-you-shelve plan: one part per correct book, never more than 7 books
// per round, choices at the right moments, seeded 3-option offers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUNDS, ROUND_ORDER, TRACKS, ALL_PARTS, BASE_PARTS, roundSetId, createBuild, assignPart, partsBuilt, nextSlot, choiceDue, totalBooksBuilt, makeOffers, learnOffers, upgradeOffers, nameOffers, botSerial, sanitizeBuild, validBuild } from '../src/logic/build.js';
import { NAME_FIRST, NAME_LAST, FRAMES, CORES, ATTACKS, DEFENSES } from '../src/data/automaton.js';
import { BOOKS, SETS } from '../src/data/books.js';

test('every round on both Fiction and Nonfiction tracks has <= 7 books and builds all 27 SVG parts', () => {
  for (const track of TRACKS) {
    for (const r of ROUND_ORDER) {
      const set = SETS[roundSetId(r, track)];
      assert.ok(set, `set for ${track}/${r}`);
      assert.ok(set.cart.length <= 7, `${track}/${r} has ${set.cart.length} books`);
      assert.equal(ROUNDS[r].count, set.cart.length, `${track}/${r} count vs cart`);
      if (['r1', 'r2', 'r3', 'r4', 'r5'].includes(r)) {
        assert.equal(set.anchors.length, 0, `${track}/${r} starts with an empty cart`);
        assert.equal(set.emptyStart, true, `${track}/${r} marked emptyStart`);
        assert.equal(ROUNDS[r].slots.length, set.cart.length, `${track}/${r} 1-to-1 slots`);
      } else {
        assert.ok(set.anchors.length >= 6, `${track}/${r} has stocked anchor books`);
        assert.equal(set.emptyStart, false, `${track}/${r} marked stocked`);
      }
    }
  }
  assert.equal(BASE_PARTS.length, 25);
  assert.equal(new Set(ALL_PARTS).size, ALL_PARTS.length);
  assert.equal(ALL_PARTS.length, 27);
});

test('round sizes ramp 3, 4, 5, 6, 7 (empty cart) then 5, 7 (stocked shelves) on both tracks', () => {
  for (const track of TRACKS) {
    assert.deepEqual(ROUND_ORDER.map((r) => SETS[roundSetId(r, track)].cart.length), [3, 4, 5, 6, 7, 5, 7]);
  }
});

test('one part per book, ever; parts fill in order and Round 6/7 charge crest & halo cleanly', () => {
  let b = createBuild();
  const set = SETS.ficE2.cart;
  let res = assignPart(b, 'r2', set[0]);
  assert.equal(res.slot, 'legL');
  b = res.build;
  res = assignPart(b, 'r2', set[0]);
  assert.equal(res.slot, null, 'same book twice gives nothing');
  res = assignPart(b, 'r2', set[1]);
  assert.equal(res.slot, 'legR');
  b = res.build;
  assert.equal(partsBuilt(b, 'r2'), 2);
  assert.equal(nextSlot(b, 'r2'), 'torso');
  for (const id of set.slice(2)) b = assignPart(b, 'r2', id).build;
  assert.equal(nextSlot(b, 'r2'), null);
  assert.equal(assignPart(b, 'r2', 'f-extra-not-real').slot, null, 'no slots left');

  // Stocked-shelf Round 6: first 4 books charge Crown Crest, 5th snaps physical crest slot
  const r6Cart = SETS.fic5.cart;
  for (let i = 0; i < 4; i++) {
    res = assignPart(b, 'r6', r6Cart[i]);
    assert.equal(res.charged, true, `book ${i + 1} charges crest`);
    assert.equal(res.slot, null);
    b = res.build;
  }
  assert.equal(partsBuilt(b, 'r6'), 4);
  res = assignPart(b, 'r6', r6Cart[4]);
  assert.equal(res.slot, 'crest', '5th book snaps physical crest');
  b = res.build;
  assert.equal(partsBuilt(b, 'r6'), 5);
  assert.equal(totalBooksBuilt(b), 9);
});

test('choices pop up at the planned book counts across all 7 rounds', () => {
  const b = createBuild();
  assert.equal(choiceDue(b, 'r1', 3), null);
  assert.equal(choiceDue(b, 'r2', 1), null);
  assert.equal(choiceDue(b, 'r2', 2), 'frame');
  assert.equal(choiceDue(b, 'r2', 4, { 'r2:frame': true }), 'core');
  assert.equal(choiceDue(b, 'r3', 2), 'attack');
  assert.equal(choiceDue(b, 'r3', 5, { 'r3:attack': true }), 'defense');
  assert.equal(choiceDue(b, 'r4', 6), null);
  assert.equal(choiceDue(b, 'r5', 6), null);
  assert.equal(choiceDue(b, 'r5', 7), 'name');
  assert.equal(choiceDue(b, 'r6', 2), null);
  assert.equal(choiceDue(b, 'r6', 3), 'learn');
  assert.equal(choiceDue(b, 'r7', 6), null);
  assert.equal(choiceDue(b, 'r7', 7), 'upgrade');
});

test('seeded offers are repeatable, 3 distinct options each', () => {
  for (const seed of [1, 42, 99999, 2147482999]) {
    const a = makeOffers(seed);
    assert.deepEqual(a, makeOffers(seed));
    for (const k of ['frame', 'core', 'attack', 'defense']) {
      assert.equal(a[k].length, 3);
      assert.equal(new Set(a[k]).size, 3);
    }
    assert.ok(a.frame.every((id) => FRAMES.some((f) => f.id === id)));
    assert.ok(a.core.every((id) => CORES.some((c) => c.id === id)));
  }
});

test('a class of 25 sees varied offers', () => {
  const sets = new Set();
  for (let s = 1; s <= 25; s++) { const o = makeOffers(s * 7919); sets.add(`${o.frame}|${o.core}`); }
  assert.ok(sets.size >= 20, `only ${sets.size} distinct offer sets`);
});

test('learn offers never repeat a known move; upgrade offers only known moves', () => {
  for (let seed = 1; seed < 200; seed++) {
    const o = makeOffers(seed);
    const b = { ...createBuild(), attacks: [o.attack[0]], defenses: [o.defense[0]] };
    const l = learnOffers(seed, b);
    assert.equal(l.length, 3);
    assert.equal(new Set(l.map((x) => `${x.type}:${x.id}`)).size, 3);
    for (const x of l) {
      assert.ok(x.id, 'has id');
      if (x.type === 'attack') assert.ok(!b.attacks.includes(x.id));
      else assert.ok(!b.defenses.includes(x.id));
    }
    const b2 = { ...b, attacks: [...b.attacks, ATTACKS.find((a) => !b.attacks.includes(a.id)).id] };
    const u = upgradeOffers(b2);
    assert.equal(u.length, 3);
    for (const x of u) assert.ok([...b2.attacks, ...b2.defenses].includes(x.id));
  }
});

test('names come only from the picker lists, 3 at a time, reroll changes them', () => {
  const first = new Set(NAME_FIRST);
  const last = new Set(NAME_LAST);
  for (let seed = 1; seed < 100; seed++) {
    const n = nameOffers(seed, 0);
    assert.equal(n.length, 3);
    for (const name of n) {
      const [f, l] = name.split(' ');
      assert.ok(first.has(f) && last.has(l), name);
      assert.match(name, /^[A-Za-z ]{3,40}$/);
    }
    assert.notDeepEqual(nameOffers(seed, 1), n);
  }
});

test('sanitizeBuild keeps good data and drops junk', () => {
  const ids = new Set(Object.keys(BOOKS));
  const good = SETS.fic5.cart[0];
  const b = sanitizeBuild({
    frame: FRAMES[0].id, core: 'nope', attacks: [ATTACKS[0].id, 'evil', ATTACKS[1].id, ATTACKS[2].id], defenses: [DEFENSES[0].id],
    upgrade: 'evil', name: '<script>alert(1)</script>', trim: 'neon-pink', parts: { legL: good, legR: good, bogus: good, head: 'not-a-book' },
  }, ids);
  assert.equal(b.frame, FRAMES[0].id);
  assert.equal(b.core, null);
  assert.deepEqual(b.attacks, [ATTACKS[0].id, ATTACKS[1].id]);
  assert.equal(b.upgrade, null);
  assert.equal(b.name, null);
  assert.equal(b.trim, 'brass');
  assert.deepEqual(b.parts, { legL: good });
  assert.equal(sanitizeBuild(null, ids).frame, null);
  assert.equal(validBuild(b), false);
});

test('bot serials are short and stable', () => {
  const b = { ...createBuild(), frame: FRAMES[0].id, core: CORES[0].id, attacks: [ATTACKS[0].id], defenses: [DEFENSES[0].id] };
  assert.match(botSerial(b), /^SS-[A-Z]+-[0-9A-F]{4}$/);
  assert.equal(botSerial(b), botSerial({ ...b }));
});

test('blueprint-stage descriptions never spoil Chaos, fights, or repair shelves', () => {
  const spoiler = /\b(chaos|fight|fights|fighting|repair|repairs)\b/i;
  for (const f of FRAMES) {
    assert.ok(f.planDoes, `frame ${f.id} has planDoes`);
    assert.doesNotMatch(f.planDoes, spoiler, `frame ${f.id} planDoes`);
  }
  for (const c of CORES) {
    assert.ok(c.planDoes, `core ${c.id} has planDoes`);
    assert.doesNotMatch(c.planDoes, spoiler, `core ${c.id} planDoes`);
  }
  for (const a of ATTACKS) {
    assert.ok(a.planDoes, `attack ${a.id} has planDoes`);
    assert.doesNotMatch(a.planDoes, spoiler, `attack ${a.id} planDoes`);
  }
  for (const d of DEFENSES) {
    assert.doesNotMatch(d.does, spoiler, `defense ${d.id} does`);
  }
  assert.equal(ROUNDS.r2.next, 'round:r3');
});
