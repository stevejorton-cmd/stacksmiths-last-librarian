// Fight fairness: every one of the 3,200 builds must win both fights, with
// similar effort, and no option may be clearly stronger than another.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAMES, CORES, ATTACKS, DEFENSES, allFightBuilds, allTypes, allStyles } from '../src/data/automaton.js';
import { FIGHTS, fightRepairsFor, CORE_PARTS, ALL_BASE_PARTS, createFight, takeTurn, suggestAction, repairBook, finishRepair, legalActions, simulate } from '../src/logic/fight.js';
import { SETS } from '../src/data/books.js';

const builds = allFightBuilds();
const results = { 1: [], 2: [] };
for (const fight of [1, 2]) for (const b of builds) results[fight].push({ b, r: simulate(b, fight) });

test('there are 50 bot types, 64 fighting styles and 3,200 fight builds', () => {
  assert.equal(new Set(allTypes()).size, 50);
  assert.equal(new Set(allStyles()).size, 64);
  assert.equal(builds.length, FRAMES.length * CORES.length * ATTACKS.length * DEFENSES.length);
  assert.equal(builds.length, 3200);
});

test('every build wins Fight 1 in 4 to 8 actions', () => {
  for (const { b, r } of results[1]) {
    assert.ok(r.won, `lost: ${JSON.stringify(b)}`);
    assert.ok(r.actions >= 4 && r.actions <= 8, `${r.actions} actions: ${JSON.stringify(b)}`);
  }
});

test('every build wins Fight 2 in 5 to 11 actions', () => {
  for (const { b, r } of results[2]) {
    assert.ok(r.won, `lost: ${JSON.stringify(b)}`);
    assert.ok(r.actions >= 5 && r.actions <= 11, `${r.actions} actions: ${JSON.stringify(b)}`);
  }
});

test('every fight has exactly 2 repair shelves with the planned books on both tracks (6 in Fight 1, 8 in Fight 2)', () => {
  for (const fight of [1, 2]) {
    for (const track of ['fiction', 'nonfiction']) {
      const reps = fightRepairsFor(fight, track);
      const want = reps.reduce((n, x) => n + x.size, 0);
      assert.equal(want, fight === 1 ? 6 : 8, `${track} fight ${fight}`);
      for (const x of reps) {
        assert.equal(SETS[x.set].cart.length, x.size, `${track} ${x.set} cart size`);
        assert.equal(SETS[x.set].emptyStart, fight === 1, `${track} ${x.set} emptyStart`);
      }
    }
    const want = FIGHTS[fight].repairs.reduce((n, x) => n + x.size, 0);
    for (const { b, r } of results[fight]) {
      assert.equal(r.repairs, 2, `repairs ${JSON.stringify(b)}`);
      assert.equal(r.books, want, `books ${JSON.stringify(b)}`);
    }
  }
});

test('no frame, core, attack or defense is clearly stronger (option mean within 1.0 action of the overall mean)', () => {
  for (const fight of [1, 2]) {
    const all = results[fight];
    const mean = all.reduce((n, x) => n + x.r.actions, 0) / all.length;
    const groups = { frame: FRAMES, core: CORES, attack: ATTACKS, defense: DEFENSES };
    for (const [key, list] of Object.entries(groups)) {
      for (const opt of list) {
        const pick = all.filter(({ b }) => (key === 'attack' ? b.attacks[0] : key === 'defense' ? b.defenses[0] : b[key]) === opt.id);
        const m = pick.reduce((n, x) => n + x.r.actions, 0) / pick.length;
        assert.ok(Math.abs(m - mean) <= 1.0, `Fight ${fight} ${key} ${opt.id}: ${m.toFixed(2)} vs ${mean.toFixed(2)}`);
      }
    }
  }
});

test('Chaos scripts use 2 of each attack kind', () => {
  for (const f of Object.values(FIGHTS)) {
    const count = (k) => f.script.filter((x) => x === k).length;
    assert.deepEqual([count('scatter'), count('shove'), count('tangle')], [2, 2, 2]);
  }
});

test('core parts never fall off, in any build', () => {
  for (const fight of [1, 2]) {
    for (const b of builds) {
      let s = createFight({ build: b, fight });
      let guard = 0;
      while (s.phase !== 'won' && guard++ < 60) {
        for (const p of CORE_PARTS) assert.ok(!s.missing.includes(p), `${p} lost: ${JSON.stringify(b)}`);
        if (s.phase === 'repair') {
          for (let i = 0; i < s.repair.size; i++) s = repairBook(s).state;
          s = finishRepair(s);
          continue;
        }
        s = takeTurn(s, suggestAction(s)).state;
      }
    }
  }
});

test('takeTurn never mutates its input state', () => {
  const s = createFight({ build: builds[123], fight: 2 });
  const before = JSON.stringify(s);
  takeTurn(s, legalActions(s).find((a) => a.ready));
  assert.equal(JSON.stringify(s), before);
});

test('builds with a second move and an upgrade still win both fights', () => {
  let n = 0;
  for (let i = 0; i < builds.length; i += 37) {
    const b = builds[i];
    const atk2 = ATTACKS.find((a) => a.id !== b.attacks[0]).id;
    const def2 = DEFENSES.find((d) => d.id !== b.defenses[0]).id;
    for (const extra of [{ attacks: [b.attacks[0], atk2], defenses: b.defenses }, { attacks: b.attacks, defenses: [b.defenses[0], def2] }]) {
      for (const upgrade of [...extra.attacks, ...extra.defenses]) {
        const full = { ...b, ...extra, upgrade };
        for (const fight of [1, 2]) {
          const r = simulate(full, fight);
          assert.ok(r.won, `lost: ${JSON.stringify(full)} fight ${fight}`);
          n += 1;
        }
      }
    }
  }
  assert.ok(n > 500);
});

test('the fight uses only parts the student has built', () => {
  const s = createFight({ build: builds[0], fight: 1 });
  assert.deepEqual(s.parts, ALL_BASE_PARTS);
});

test('different fight seeds randomly knock off different visible body parts', () => {
  const b = builds.find((x) => x.frame === 'pocket-reader');
  const firstLost = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = createFight({ build: b, fight: 1, seed });
    const act = legalActions(s).find((a) => a.type === 'attack' && a.ready);
    const res = takeTurn(s, act);
    const lost = res.state.missing[0];
    if (lost) {
      assert.ok(!CORE_PARTS.includes(lost), `core part ${lost} should never fall off`);
      firstLost.add(lost);
    }
  }
  assert.ok(firstLost.size >= 4, `expected varied random detached parts across seeds, got ${[...firstLost].join(', ')}`);
});
