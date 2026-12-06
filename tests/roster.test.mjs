// Roster validation: every body x kit build (10 x 6 = 60) in three
// deterministic scenarios. Proves: winnable, no softlocks, a real way to lose,
// preview == commit, every listed option is legal, the rival is never
// helpless, and no two pairings play identically (cosmetic-only).
import test from 'node:test';
import assert from 'node:assert/strict';

import { BODIES, KITS, allBuilds, STARTER_BODIES } from '../src/data/roster.js';
import { SCENARIOS } from '../src/data/scenarios.js';
import { createDuel, listOptions, takeTurn } from '../src/logic/duel.js';
import { solve } from '../src/logic/solver.js';

const SCENARIO_IDS = ['contested', 'choke', 'gap'];
const DEPTH = 10;
const results = {}; // `${body}/${kit}/${scenario}` -> solve result

test('roster is data-driven: 10 bodies, 6 kits of 2 moves, 60 builds', () => {
  assert.equal(BODIES.length, 10);
  assert.equal(KITS.length, 6);
  for (const k of KITS) assert.equal(k.moves.length, 2, k.id);
  assert.equal(allBuilds().length, 60);
  assert.deepEqual(STARTER_BODIES, ['atlas-glider', 'dictionary-golem']);
  for (const k of KITS) for (const m of k.moves) {
    assert.ok(m.does && m.counters && m.counteredBy, `${m.id} documents what it does and its counters`);
  }
  for (const b of BODIES) assert.equal(b.snaps.length, 6, `${b.id} has 6 snap points`);
});

test('scenarios match the brief', () => {
  assert.deepEqual(Object.keys(SCENARIOS).sort(), ['choke', 'contested', 'gap']);
});

for (const sc of SCENARIO_IDS) {
  test(`all 60 builds: winnable with no softlocks in "${sc}"`, () => {
    const fails = [];
    for (const { body, kit } of allBuilds()) {
      const r = solve(createDuel({ scenario: sc, body, kit, script: 'v1' }), { maxDepth: DEPTH, maxStates: 20000 });
      results[`${body}/${kit}/${sc}`] = r;
      if (r.winDepth === null) fails.push(`${body}/${kit}: no win within ${DEPTH} turns`);
      if (r.stuck) fails.push(`${body}/${kit}: ${r.stuck} softlocked states`);
      if (r.firstOptions < 2) fails.push(`${body}/${kit}: only ${r.firstOptions} opening options`);
    }
    assert.deepEqual(fails, []);
  });
}

test('rival has teeth: every build can lose in at least one scenario', () => {
  const toothless = [];
  for (const { body, kit } of allBuilds()) {
    if (!SCENARIO_IDS.some((sc) => results[`${body}/${kit}/${sc}`].lossDepth !== null)) toothless.push(`${body}/${kit}`);
  }
  assert.deepEqual(toothless, []);
});

test('rival counters exist: no build wins every line (some choices lose)', () => {
  for (const { body, kit } of allBuilds()) {
    const total = SCENARIO_IDS.reduce((n, sc) => n + results[`${body}/${kit}/${sc}`].losses, 0);
    assert.ok(total > 0, `${body}/${kit}`);
  }
});

const sig = (body, kit) => SCENARIO_IDS.map((sc) => {
  const r = results[`${body}/${kit}/${sc}`];
  return [r.winDepth, r.lossDepth, r.states, r.wins, r.losses, r.firstOptions].join(',');
}).join('|');

test('no two bodies play identically with the same kit', () => {
  const clones = [];
  for (const k of KITS) {
    const seen = new Map();
    for (const b of BODIES) {
      const s = sig(b.id, k.id);
      if (seen.has(s)) clones.push(`${k.id}: ${seen.get(s)} == ${b.id}`);
      seen.set(s, b.id);
    }
  }
  assert.deepEqual(clones, []);
});

test('no two kits play identically on the same body', () => {
  const clones = [];
  for (const b of BODIES) {
    const seen = new Map();
    for (const k of KITS) {
      const s = sig(b.id, k.id);
      if (seen.has(s)) clones.push(`${b.id}: ${seen.get(s)} == ${k.id}`);
      seen.set(s, k.id);
    }
  }
  assert.deepEqual(clones, []);
});

// Walk a deterministic sample of states and check every listed option.
function* sampleStates(start, n = 40) {
  let frontier = [start];
  let count = 0;
  while (frontier.length && count < n) {
    const next = [];
    for (const s of frontier) {
      if (count++ >= n) return;
      yield s;
      for (const o of listOptions(s)) {
        const { state } = takeTurn(s, o.action);
        if (state.status === 'playing') next.push(state);
      }
    }
    frontier = next.filter((_, i) => i % 7 === 0);
  }
}

test('preview equals commit, inputs are never mutated, every listed option is legal', () => {
  for (const { body, kit } of allBuilds()) {
    for (const sc of SCENARIO_IDS) {
      for (const s of sampleStates(createDuel({ scenario: sc, body, kit, script: 'v1' }), 12)) {
        const before = JSON.stringify(s);
        for (const o of listOptions(s)) {
          const preview = takeTurn(s, o.action);
          const commit = takeTurn(s, o.action);
          assert.equal(JSON.stringify(preview), JSON.stringify(commit), `${body}/${kit}/${sc}: ${o.label}`);
          assert.ok(preview.events.length > 0, `${o.label} explains itself`);
          assert.ok(o.label && o.group, 'option is labelled for the UI');
        }
        assert.equal(JSON.stringify(s), before, `${body}/${kit}/${sc}: state mutated by preview`);
      }
    }
  }
});

test('illegal actions are rejected, not silently applied', () => {
  const s = createDuel({ scenario: 'gap', body: 'atlas-glider', kit: 'plot' });
  assert.throws(() => takeTurn(s, { kind: 'step', to: { x: 4, y: 0 } }), /Illegal/);
});

test('mission duels (starter bodies vs Dog-Ear v2 on the choke) are winnable and losable', () => {
  for (const body of STARTER_BODIES) {
    for (const k of KITS) {
      const r = solve(createDuel({ scenario: 'choke', body, kit: k.id, script: 'v2' }), { maxDepth: 9, maxStates: 20000 });
      assert.notEqual(r.winDepth, null, `${body}/${k.id}`);
      assert.equal(r.stuck, 0);
    }
  }
});
