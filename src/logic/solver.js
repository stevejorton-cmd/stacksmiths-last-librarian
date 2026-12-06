// Exhaustive search over a duel (the rival is deterministic, so the game tree
// is a graph over player choices). Used by the 60-build validation suite to
// prove every pairing can win, can lose, and plays differently.

import { listOptions, takeTurn } from './duel.js';

export function stateKey(s) {
  return JSON.stringify([
    s.player, s.rival, s.stamp, s.rows, s.moves, s.lastAction, s.playerMoved,
    s.shields, s.reserved, s.rivalSkip, s.rivalWound, s.redirect, s.intent, s.script === 'v2' ? s.turn % 3 : 0, s.status,
  ]);
}

/**
 * Breadth-first search. Returns
 * { winDepth, winLine, lossDepth, explored, firstOptions, stuck }.
 * `stuck` counts live states with no legal option (must be 0: no softlocks).
 */
export function solve(start, { maxDepth = 14, maxStates = 60000 } = {}) {
  const seen = new Set([stateKey(start)]);
  let frontier = [{ s: start, line: [] }];
  let winDepth = null;
  let winLine = null;
  let lossDepth = null;
  let explored = 0;
  let stuck = 0;
  let wins = 0;
  let losses = 0;
  const firstOptions = listOptions(start).length;
  for (let depth = 1; depth <= maxDepth && frontier.length; depth++) {
    const next = [];
    for (const { s, line } of frontier) {
      const opts = listOptions(s);
      if (!opts.length) { stuck++; continue; }
      for (const o of opts) {
        const { state } = takeTurn(s, o.action);
        explored++;
        if (state.status === 'won') {
          wins++;
          if (winDepth === null) { winDepth = depth; winLine = [...line, o.label]; }
          continue;
        }
        if (state.status === 'lost') {
          losses++;
          if (lossDepth === null) lossDepth = depth;
          continue;
        }
        const k = stateKey(state);
        if (seen.has(k)) continue;
        seen.add(k);
        if (seen.size < maxStates) next.push({ s: state, line: [...line, o.label] });
      }
    }
    frontier = next;
  }
  return { winDepth, winLine, lossDepth, explored, states: seen.size, firstOptions, stuck, wins, losses };
}
