// Pure, deterministic duel engine. The UI previews an action by calling
// takeTurn() on the current state and showing the result, so the preview is
// literally the same code path as the committed move.

import { BODY_BY_ID, KIT_BY_ID, MOVE_BY_ID } from '../data/roster.js';
import { SCENARIOS } from '../data/scenarios.js';
import { makeRng, hashString } from './rng.js';

export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const DIR_KEYS = ['N', 'E', 'S', 'W'];
export const DIR_NAMES = { N: 'north', E: 'east', S: 'south', W: 'west' };
const PERP = { N: ['E', 'W'], S: ['E', 'W'], E: ['N', 'S'], W: ['N', 'S'] };
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };

export const RIVAL_NAME = 'Dog-Ear';

export function tileName(x, y) {
  return `${'ABCDEFGH'[x]}${y + 1}`;
}

const add = (p, d, k = 1) => ({ x: p.x + DIRS[d][0] * k, y: p.y + DIRS[d][1] * k });
const same = (a, b) => a && b && a.x === b.x && a.y === b.y;
const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Direction from a to b if they are orthogonally adjacent. */
function adjDir(a, b) {
  for (const d of DIR_KEYS) if (same(add(a, d), b)) return d;
  return null;
}

/** Direction and distance if b is in a straight line from a. */
function lineTo(a, b) {
  if (a.x === b.x && a.y !== b.y) return { dir: b.y < a.y ? 'N' : 'S', dist: Math.abs(b.y - a.y) };
  if (a.y === b.y && a.x !== b.x) return { dir: b.x < a.x ? 'W' : 'E', dist: Math.abs(b.x - a.x) };
  return null;
}

export function createDuel({ scenario = 'gap', body, kit, script = 'v1', seed = 7 }) {
  const sc = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (!sc) throw new Error(`Unknown scenario ${scenario}`);
  if (!BODY_BY_ID[body]) throw new Error(`Unknown body ${body}`);
  if (kit && !KIT_BY_ID[kit]) throw new Error(`Unknown kit ${kit}`);
  const moves = {};
  for (const m of kit ? KIT_BY_ID[kit].moves : []) moves[m.id] = { uses: m.limit.uses ?? null, cd: 0 };
  const s = {
    scenarioId: sc.id,
    w: sc.rows[0].length,
    h: sc.rows.length,
    rows: [...sc.rows],
    player: { x: sc.player[0], y: sc.player[1] },
    rival: { x: sc.rival[0], y: sc.rival[1] },
    stamp: { x: sc.stamp[0], y: sc.stamp[1] },
    body,
    kit: kit || null,
    script,
    seed,
    turn: 1,
    moves,
    lastAction: null,
    braced: false,
    playerMoved: true,
    shields: [],
    reserved: [],
    rivalSkip: false,
    rivalWound: false,
    redirect: null,
    intent: null,
    status: 'playing',
    reason: null,
  };
  s.intent = planRival(s);
  return s;
}

export function rulesOf(s) {
  return BODY_BY_ID[s.body].rules;
}

export function tileAt(s, x, y) {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return null;
  return s.rows[y][x];
}

function setTile(s, x, y, ch) {
  const r = s.rows[y];
  s.rows[y] = r.slice(0, x) + ch + r.slice(x + 1);
}

const hasAt = (list, p) => list.some((q) => q.x === p.x && q.y === p.y);

export function playerCanEnter(s, p) {
  const t = tileAt(s, p.x, p.y);
  if (t === null) return false;
  if (same(p, s.rival)) return false;
  if (hasAt(s.shields, p)) return false;
  const r = rulesOf(s);
  if (t === '.') return true;
  if (t === 'n') return Boolean(r.enterNarrow);
  if (t === 'L') return Boolean(r.climbLedge);
  return false;
}

export function rivalCanEnter(s, p) {
  const t = tileAt(s, p.x, p.y);
  if (t !== '.') return false;
  if (same(p, s.player)) return false;
  if (hasAt(s.shields, p) || hasAt(s.reserved, p)) return false;
  if (rulesOf(s).laneLock && p.x === s.player.x) return false;
  return true;
}

/** Destinations for the body's Step. Each { to, via, kind }. */
export function stepTargets(s, from = s.player) {
  const r = rulesOf(s);
  const out = [];
  const seen = new Set();
  const push = (to, kind, via) => {
    const k = `${to.x},${to.y}`;
    if (seen.has(k) || same(to, from)) return;
    seen.add(k);
    out.push({ to, kind, via });
  };
  for (const d of DIR_KEYS) {
    const n1 = add(from, d);
    if (playerCanEnter(s, n1)) push(n1, 'step', []);
  }
  for (const d of DIR_KEYS) {
    const n1 = add(from, d);
    const n2 = add(from, d, 2);
    const t1 = tileAt(s, n1.x, n1.y);
    if (r.crossGap && t1 === '_' && playerCanEnter(s, n2)) push(n2, 'glide', [n1]);
    if (r.hopBarrier && t1 === 'b' && playerCanEnter(s, n2)) push(n2, 'hop', [n1]);
    if (r.cornerStep && playerCanEnter(s, n1) && !same(n1, s.stamp)) {
      for (const d2 of PERP[d]) {
        const c = add(n1, d2);
        if (playerCanEnter(s, c)) push(c, 'corner', [n1]);
      }
    }
  }
  return out;
}

export function moveReady(s, moveId) {
  const st = s.moves[moveId];
  if (!st) return false;
  const m = MOVE_BY_ID[moveId];
  if (st.uses !== null && st.uses <= 0) return false;
  if (st.cd > 0) return false;
  if (m.limit.noRepeat && s.lastAction === moveId) return false;
  return true;
}

function moveStatus(s, moveId) {
  const st = s.moves[moveId];
  const m = MOVE_BY_ID[moveId];
  if (st.uses !== null && st.uses <= 0) return 'used';
  if (st.cd > 0) return `recharging (${st.cd} turn${st.cd === 1 ? '' : 's'})`;
  if (m.limit.noRepeat && s.lastAction === moveId) return 'not twice in a row';
  return 'ready';
}

const blocksRibbon = (s, p) => {
  const t = tileAt(s, p.x, p.y);
  return t === '#' || t === 'm' || t === 'b' || same(p, s.player) || same(p, s.rival) || hasAt(s.shields, p);
};

/**
 * Every legal player action, grouped for the UI. Each option:
 * { group, action, label, tiles: [{x,y}] }. Always includes Wait, so a
 * player can never be stuck without a legal move.
 */
export function listOptions(s) {
  if (s.status !== 'playing') return [];
  const r = rulesOf(s);
  const P = s.player;
  const R = s.rival;
  const opts = [];
  for (const t of stepTargets(s)) {
    const verb = t.kind === 'glide' ? 'Glide' : t.kind === 'hop' ? 'Hop' : t.kind === 'corner' ? 'Corner step' : 'Step';
    const cap = same(t.to, s.stamp) ? ' and take the stamp' : '';
    opts.push({ group: 'step', action: { kind: 'step', to: t.to }, label: `${verb} to ${tileName(t.to.x, t.to.y)}${cap}`, tiles: [t.to] });
  }
  // Shove
  const reach = r.shoveReach || 1;
  for (const d of DIR_KEYS) {
    for (let k = 1; k <= reach; k++) {
      const at = add(P, d, k);
      if (k > 1) {
        const mid = add(P, d, k - 1);
        const tm = tileAt(s, mid.x, mid.y);
        if (tm === null || tm === '#' || tm === 'm' || tm === 'b' || hasAt(s.shields, mid)) break;
      }
      if (same(at, R)) {
        const dirs = r.pivotShove && k === 1 ? [d, ...PERP[d]] : [d];
        for (const pd of dirs) {
          const dest = add(R, pd);
          opts.push({
            group: 'shove',
            action: { kind: 'shove', dir: pd },
            label: `Shove ${RIVAL_NAME} ${DIR_NAMES[pd]}${k > 1 ? ' (long reach)' : ''}`,
            tiles: [R],
            arrow: { from: R, dir: pd, to: dest },
          });
        }
        break;
      }
    }
  }
  if (r.reachStamp && !same(s.stamp, R) && Math.max(Math.abs(s.stamp.x - P.x), Math.abs(s.stamp.y - P.y)) === 1) {
    opts.push({ group: 'reach', action: { kind: 'reach' }, label: `Reach and take the stamp at ${tileName(s.stamp.x, s.stamp.y)}`, tiles: [s.stamp] });
  }
  for (const moveId of Object.keys(s.moves)) {
    if (!moveReady(s, moveId)) continue;
    for (const o of moveTargets(s, moveId)) opts.push({ group: moveId, ...o });
  }
  opts.push({ group: 'wait', action: { kind: 'wait' }, label: 'Wait in place', tiles: [P] });
  return opts;
}

function moveTargets(s, moveId) {
  const m = MOVE_BY_ID[moveId];
  const P = s.player;
  const R = s.rival;
  const name = m.name;
  const act = (target, extra = {}) => ({ kind: 'move', move: moveId, target, ...extra });
  const out = [];
  switch (m.effect) {
    case 'swap':
      if (adjDir(P, R)) out.push({ action: act(R), label: `${name}: swap places with ${RIVAL_NAME}`, tiles: [R] });
      break;
    case 'delay':
      if (manhattan(P, R) <= m.range && !s.rivalSkip) out.push({ action: act(R), label: `${name}: ${RIVAL_NAME} skips its next action`, tiles: [R] });
      break;
    case 'brace':
      out.push({ action: act(P), label: `${name}: you cannot be moved this turn`, tiles: [P] });
      break;
    case 'shield':
      for (const d of DIR_KEYS) {
        const q = add(P, d);
        if (tileAt(s, q.x, q.y) === '.' && !same(q, R) && !hasAt(s.shields, q)) out.push({ action: act(q), label: `${name} on ${tileName(q.x, q.y)}`, tiles: [q] });
      }
      break;
    case 'dash': {
      const seen = new Set([`${P.x},${P.y}`]);
      let frontier = [P];
      for (let step = 0; step < m.range; step++) {
        const next = [];
        for (const f of frontier) {
          if (same(f, s.stamp) && !same(f, P)) continue; // reaching the stamp ends the move
          for (const d of DIR_KEYS) {
            const q = add(f, d);
            const k = `${q.x},${q.y}`;
            if (seen.has(k) || !playerCanEnter(s, q)) continue;
            seen.add(k);
            next.push(q);
            out.push({ action: act(q), label: `${name} to ${tileName(q.x, q.y)}${same(q, s.stamp) ? ' and take the stamp' : ''}`, tiles: [q] });
          }
        }
        frontier = next;
      }
      break;
    }
    case 'open':
      for (const d of DIR_KEYS) {
        const q = add(P, d);
        if (tileAt(s, q.x, q.y) === 'm') out.push({ action: act(q), label: `${name} at ${tileName(q.x, q.y)}`, tiles: [q] });
      }
      break;
    case 'redirect':
      if (manhattan(P, R) <= 3) {
        for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
          const q = { x, y };
          if (manhattan(q, R) >= 1 && manhattan(q, R) <= m.range && rivalCanEnter(s, q)) out.push({ action: act(q), label: `${name}: lure ${RIVAL_NAME} toward ${tileName(x, y)}`, tiles: [q] });
        }
      }
      break;
    case 'reserve':
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const q = { x, y };
        if (manhattan(q, P) >= 1 && manhattan(q, P) <= m.range && tileAt(s, x, y) === '.' && !same(q, R) && !hasAt(s.reserved, q)) out.push({ action: act(q), label: `${name} on ${tileName(x, y)}`, tiles: [q] });
      }
      break;
    case 'pull': {
      const L = lineTo(P, R);
      if (L && L.dist >= 2 && L.dist <= m.range) {
        let clear = true;
        for (let k = 1; k < L.dist; k++) if (blocksRibbon(s, add(P, L.dir, k))) clear = false;
        const dest = add(R, OPP[L.dir]);
        if (clear && tileAt(s, dest.x, dest.y) === '.' && !hasAt(s.shields, dest)) out.push({ action: act(R), label: `${name}: pull ${RIVAL_NAME} 1 square toward you`, tiles: [R], arrow: { from: R, dir: OPP[L.dir] } });
      }
      break;
    }
    case 'recall': {
      const L = lineTo(P, s.stamp);
      if (L && L.dist >= 2 && L.dist <= m.range && !same(s.stamp, R)) {
        let clear = true;
        for (let k = 1; k < L.dist; k++) if (blocksRibbon(s, add(P, L.dir, k))) clear = false;
        const dest = add(s.stamp, OPP[L.dir]);
        const tdest = tileAt(s, dest.x, dest.y);
        if (clear && (tdest === '.' || same(dest, P) || (tdest === 'n' || tdest === 'L'))) out.push({ action: act(s.stamp), label: `${name}: pull the stamp 1 square toward you`, tiles: [s.stamp] });
      }
      break;
    }
    case 'mend':
      for (const d of DIR_KEYS) {
        const q = add(P, d);
        const t = tileAt(s, q.x, q.y);
        if (t === '_' || t === 'b') out.push({ action: act(q), label: `${name} the ${t === '_' ? 'gap' : 'barrier'} at ${tileName(q.x, q.y)}`, tiles: [q] });
      }
      break;
    case 'reclaim': {
      const other = Object.keys(s.moves).find((id) => id !== moveId);
      if (other && !moveReady(s, other) && !(MOVE_BY_ID[other].limit.noRepeat && s.moves[other].cd === 0 && (s.moves[other].uses ?? 1) > 0)) {
        out.push({ action: act(P), label: `${name}: recharge ${MOVE_BY_ID[other].name} and stay`, tiles: [P] });
        for (const t of stepTargets(s)) out.push({ action: act(t.to), label: `${name}: recharge ${MOVE_BY_ID[other].name} and step to ${tileName(t.to.x, t.to.y)}`, tiles: [t.to] });
      }
      break;
    }
    default:
      break;
  }
  return out;
}

const clone = (s) => (typeof structuredClone === 'function' ? structuredClone(s) : JSON.parse(JSON.stringify(s)));

/** Push a unit up to `power` squares. Returns event text. Mutates s. */
function pushUnit(s, who, dir, power) {
  const unit = s[who];
  const label = who === 'player' ? 'Your Stacksmith' : RIVAL_NAME;
  let moved = 0;
  for (let i = 0; i < power; i++) {
    const n = add(unit, dir);
    const t = tileAt(s, n.x, n.y);
    if (t === null) {
      unit.x = n.x; unit.y = n.y;
      return { text: `${label} is pushed off the rug.`, out: true };
    }
    if (t === '_') {
      unit.x = n.x; unit.y = n.y;
      return { text: `${label} tumbles into the gap.`, out: true };
    }
    const other = who === 'player' ? s.rival : s.player;
    if (t !== '.' || same(n, other) || hasAt(s.shields, n)) {
      return { text: moved ? `${label} slides ${moved} square${moved > 1 ? 's' : ''} and bumps to a stop.` : `${label} bumps into ${t === '.' ? 'something' : 'a shelf'} and stays put.`, out: false };
    }
    unit.x = n.x; unit.y = n.y;
    moved++;
  }
  return { text: `${label} is pushed ${moved} square${moved > 1 ? 's' : ''} ${DIR_NAMES[dir]} to ${tileName(unit.x, unit.y)}.`, out: false };
}

function spend(s, moveId) {
  const m = MOVE_BY_ID[moveId];
  const st = s.moves[moveId];
  if (st.uses !== null) st.uses -= 1;
  if (m.limit.recharge) st.cd = m.limit.recharge + 1;
}

function checkPlayerWin(s, events) {
  if (s.status !== 'playing') return;
  if (same(s.player, s.stamp)) {
    s.status = 'won';
    s.reason = 'stamp';
    events.push('You take the return stamp.');
  }
}

/** Resolve the player's action, the rival's forecast action, and the next forecast. */
export function takeTurn(state, action) {
  const s = clone(state);
  const events = [];
  if (s.status !== 'playing') return { state: s, events };
  const legal = listOptions(state).some((o) => sameAction(o.action, action));
  if (!legal) throw new Error(`Illegal action ${JSON.stringify(action)}`);
  const P = s.player;
  let moved = false;
  s.braced = false;
  switch (action.kind) {
    case 'step': {
      const t = stepTargets(state).find((x) => same(x.to, action.to));
      P.x = action.to.x; P.y = action.to.y; moved = true;
      events.push(`${t.kind === 'glide' ? 'You glide over the gap' : t.kind === 'hop' ? 'You hop the barrier' : 'You step'} to ${tileName(P.x, P.y)}.`);
      break;
    }
    case 'shove': {
      const res = pushUnit(s, 'rival', action.dir, 1);
      events.push(`You shove ${RIVAL_NAME}. ${res.text}`);
      if (res.out) { s.status = 'won'; s.reason = 'pushout'; }
      break;
    }
    case 'reach':
      s.status = 'won'; s.reason = 'stamp';
      events.push('Your Crane reaches over and takes the return stamp.');
      break;
    case 'wait':
      events.push('You hold your position.');
      break;
    case 'move': {
      const m = MOVE_BY_ID[action.move];
      const tg = action.target;
      spend(s, action.move);
      switch (m.effect) {
        case 'swap': {
          const r = { ...s.rival };
          s.rival.x = P.x; s.rival.y = P.y; P.x = r.x; P.y = r.y; moved = true;
          events.push(`Plot Twist! You and ${RIVAL_NAME} trade places.`);
          break;
        }
        case 'delay':
          s.rivalSkip = true;
          events.push(`Cliffhanger! ${RIVAL_NAME} is left hanging and will skip its next action.`);
          break;
        case 'brace':
          s.braced = true;
          events.push('You plant your bookends. Nothing can move you this turn.');
          break;
        case 'shield':
          s.shields.push({ x: tg.x, y: tg.y, turns: 2 });
          events.push(`You stand a book up on ${tileName(tg.x, tg.y)}.`);
          break;
        case 'dash':
          P.x = tg.x; P.y = tg.y; moved = true;
          events.push(`Quick Turn to ${tileName(P.x, P.y)}.`);
          break;
        case 'open':
          setTile(s, tg.x, tg.y, '.');
          events.push(`The marked shelf at ${tileName(tg.x, tg.y)} swings open.`);
          break;
        case 'redirect':
          s.redirect = { x: tg.x, y: tg.y };
          s.intent = planRival(s);
          events.push(`Call Slip: ${RIVAL_NAME} now heads toward ${tileName(tg.x, tg.y)} instead.`);
          break;
        case 'reserve':
          s.reserved.push({ x: tg.x, y: tg.y, turns: 2 });
          events.push(`You reserve ${tileName(tg.x, tg.y)}.`);
          break;
        case 'pull': {
          const L = lineTo(P, s.rival);
          const res = pushUnit(s, 'rival', OPP[L.dir], 1);
          events.push(`Bookmark Pull! ${res.text}`);
          if (res.out) { s.status = 'won'; s.reason = 'pushout'; }
          break;
        }
        case 'recall': {
          const L = lineTo(P, s.stamp);
          const d = OPP[L.dir];
          s.stamp = add(s.stamp, d);
          events.push(`Recall! The stamp slides to ${tileName(s.stamp.x, s.stamp.y)}.`);
          break;
        }
        case 'mend':
          setTile(s, tg.x, tg.y, '.');
          events.push(`You mend ${tileName(tg.x, tg.y)} into solid floor.`);
          break;
        case 'reclaim': {
          const other = Object.keys(s.moves).find((id) => id !== action.move);
          const ost = s.moves[other];
          ost.cd = 0;
          if (ost.uses !== null && ost.uses <= 0) ost.uses = 1;
          if (!same(tg, P)) { P.x = tg.x; P.y = tg.y; moved = true; }
          events.push(`Second Draft: ${MOVE_BY_ID[other].name} is ready again${moved ? ` and you step to ${tileName(P.x, P.y)}` : ''}.`);
          break;
        }
        default:
          break;
      }
      break;
    }
    default:
      throw new Error(`Unknown action ${action.kind}`);
  }
  s.playerMoved = moved;
  s.lastAction = action.kind === 'move' ? action.move : action.kind;
  checkPlayerWin(s, events);
  if (s.status === 'won' && s.reason === 'pushout') events.push(`${RIVAL_NAME} is out of the duel.`);
  if (s.status === 'playing') rivalAct(s, events);
  if (s.status === 'playing') {
    for (const st of Object.values(s.moves)) if (st.cd > 0) st.cd -= 1;
    s.shields = s.shields.map((q) => ({ ...q, turns: q.turns - 1 })).filter((q) => q.turns > 0);
    s.reserved = s.reserved.map((q) => ({ ...q, turns: q.turns - 1 })).filter((q) => q.turns > 0);
    s.turn += 1;
    s.intent = planRival(s);
  } else {
    s.intent = null;
  }
  return { state: s, events };
}

export function sameAction(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'step') return same(a.to, b.to);
  if (a.kind === 'shove') return a.dir === b.dir;
  if (a.kind === 'move') return a.move === b.move && same(a.target, b.target);
  return true;
}

function playerShielded(s) {
  const r = rulesOf(s);
  if (s.braced) return 'Your bookends hold';
  if (r.braceIfStill && s.lastAction === 'wait') return 'Your Tortoise is braced';
  if (r.ledgeImmune && tileAt(s, s.player.x, s.player.y) === 'L') return 'Your Spider clings to the ledge';
  return null;
}

function rivalShove(s, events, dir, power, verb) {
  const R = s.rival;
  const target = add(R, dir);
  if (!same(target, s.player)) {
    events.push(`${RIVAL_NAME} ${verb} ${tileName(target.x, target.y)} and hits only air.`);
    return;
  }
  const guard = playerShielded(s);
  if (guard) { events.push(`${RIVAL_NAME} ${verb} you. ${guard}: you do not move.`); return; }
  const eff = power - (rulesOf(s).shoveResist || 0);
  if (eff <= 0) { events.push(`${RIVAL_NAME} ${verb} your Golem. It does not budge.`); return; }
  const res = pushUnit(s, 'player', dir, eff);
  events.push(`${RIVAL_NAME} ${verb} you. ${res.text}`);
  if (res.out) { s.status = 'lost'; s.reason = 'pushout'; }
}

function rivalAct(s, events) {
  const it = s.intent;
  if (s.rivalSkip) {
    s.rivalSkip = false;
    events.push(`${RIVAL_NAME} is left hanging and does nothing.`);
    return;
  }
  if (!it) return;
  const R = s.rival;
  switch (it.type) {
    case 'step':
      if (rivalCanEnter(s, it.to)) {
        R.x = it.to.x; R.y = it.to.y;
        events.push(`${RIVAL_NAME} steps to ${tileName(R.x, R.y)}.`);
      } else events.push(`${RIVAL_NAME} tries to step to ${tileName(it.to.x, it.to.y)} but the way is blocked.`);
      break;
    case 'lunge':
      if (rivalCanEnter(s, it.to)) {
        R.x = it.to.x; R.y = it.to.y;
        events.push(`${RIVAL_NAME} lunges to ${tileName(R.x, R.y)}.`);
        rivalShove(s, events, it.dir, 1, 'shoves');
      } else events.push(`${RIVAL_NAME} tries to lunge but the way is blocked.`);
      break;
    case 'shove':
      rivalShove(s, events, it.dir, 1, 'shoves');
      break;
    case 'slam':
      s.rivalWound = false;
      rivalShove(s, events, it.dir, 2, 'Slams');
      break;
    case 'windup':
      s.rivalWound = true;
      events.push(`${RIVAL_NAME} winds up a Slam.`);
      break;
    case 'reshelve':
      if (tileAt(s, it.to.x, it.to.y) === '.' && !same(it.to, s.player) && !same(it.to, R) && !hasAt(s.reserved, it.to) && !same(s.stamp, R)) {
        s.stamp = { ...it.to };
        events.push(`${RIVAL_NAME} reshelves the stamp to ${tileName(it.to.x, it.to.y)}.`);
      } else events.push(`${RIVAL_NAME} tries to reshelve the stamp but can't.`);
      break;
    default:
      events.push(`${RIVAL_NAME} guards.`);
  }
}

/** BFS for the rival over floor it can enter. Returns first steps on shortest paths. */
function rivalFirstSteps(s, goalFn) {
  const start = s.rival;
  const key = (p) => `${p.x},${p.y}`;
  const prev = new Map([[key(start), null]]);
  let frontier = [start];
  const found = [];
  while (frontier.length && !found.length) {
    const next = [];
    for (const f of frontier) {
      for (const d of DIR_KEYS) {
        const q = add(f, d);
        const k = key(q);
        if (prev.has(k)) continue;
        const goal = goalFn(q);
        if (!goal && !rivalCanEnter(s, q)) continue;
        prev.set(k, f);
        if (goal) found.push(q);
        else next.push(q);
      }
    }
    frontier = next;
  }
  const firsts = [];
  for (const g of found) {
    let cur = g;
    let p = prev.get(key(cur));
    while (p && !same(p, start)) { cur = p; p = prev.get(key(cur)); }
    if (rivalCanEnter(s, cur) && !firsts.some((x) => same(x, cur))) firsts.push(cur);
  }
  return firsts;
}

/** Player's shortest Step-distance to the stamp (ignores the rival). */
function playerDistToStamp(s) {
  const ghost = { ...s, rival: { x: -9, y: -9 } };
  const key = (p) => `${p.x},${p.y}`;
  const seen = new Set([key(s.player)]);
  let frontier = [s.player];
  for (let d = 0; d < 30 && frontier.length; d++) {
    const next = [];
    for (const f of frontier) {
      if (same(f, s.stamp)) return d;
      for (const t of stepTargets(ghost, f)) {
        if (seen.has(key(t.to))) continue;
        seen.add(key(t.to));
        next.push(t.to);
      }
    }
    frontier = next;
  }
  return 99;
}

/** Deterministic rival script. Intent is a pure function of the board. */
export function planRival(s) {
  if (s.status !== 'playing') return null;
  const R = s.rival;
  const P = s.player;
  const pick = (cands) => {
    if (!cands.length) return null;
    if (cands.length === 1) return cands[0];
    const rng = makeRng(s.seed ^ hashString(`${R.x}${R.y}${P.x}${P.y}${s.stamp.x}${s.stamp.y}`));
    return cands[Math.floor(rng() * cands.length)];
  };
  if (s.redirect) {
    const goal = s.redirect;
    s.redirect = null;
    const firsts = rivalFirstSteps(s, (q) => same(q, goal));
    const to = pick(firsts.length ? firsts : []);
    if (to) return { type: 'step', to, reason: 'lured by your Call Slip' };
  }
  const d = adjDir(R, P);
  if (d) {
    if (rulesOf(s).shoveResist) {
      return s.rivalWound ? { type: 'slam', dir: d, reason: 'Slam toward you' } : { type: 'windup', dir: d, reason: 'your Golem resists ordinary shoves' };
    }
    return { type: 'shove', dir: d, reason: 'you are next to it' };
  }
  // Lunge: player two squares away in a straight line with open floor between.
  const L = lineTo(R, P);
  if (L && L.dist === 2) {
    const mid = add(R, L.dir);
    if (rivalCanEnter(s, mid)) return { type: 'lunge', dir: L.dir, to: mid, reason: 'you are lined up with it' };
  }
  if (s.script === 'v2' && s.turn % 3 === 0 && !same(s.stamp, R) && !same(s.stamp, P)) {
    const cands = [];
    for (const dd of DIR_KEYS) {
      const q = add(s.stamp, dd);
      if (tileAt(s, q.x, q.y) === '.' && !same(q, P) && !same(q, R) && !hasAt(s.reserved, q) && manhattan(q, P) > manhattan(s.stamp, P)) cands.push(q);
    }
    const to = pick(cands);
    if (to) return { type: 'reshelve', to, reason: 'the Misbinder scrambles the shelf' };
  }
  if (same(R, s.stamp)) return { type: 'hold', reason: 'sitting on the stamp' };
  const rd = manhattan(R, s.stamp);
  const pd = playerDistToStamp(s);
  if (rd <= pd + 1) {
    // Guard post: the stamp itself or the floor square beside it nearest you.
    const posts = [s.stamp, ...DIR_KEYS.map((dd) => add(s.stamp, dd)).filter((q) => tileAt(s, q.x, q.y) === '.')];
    let best = null;
    for (const q of posts) if (!best || manhattan(q, P) < manhattan(best, P)) best = q;
    if (same(best, R)) return { type: 'hold', reason: 'guarding the way to the stamp' };
    const firsts = rivalFirstSteps(s, (q) => same(q, best));
    const to = pick(firsts);
    if (to) return { type: 'step', to, reason: 'heading back to guard the stamp' };
  }
  const firsts = rivalFirstSteps(s, (q) => manhattan(q, P) === 1 && rivalCanEnter(s, q));
  const to = pick(firsts.filter((q) => !same(q, R)));
  if (to) return { type: 'step', to, reason: 'closing in on you' };
  return { type: 'hold', reason: 'no way through' };
}

/** Student-facing forecast. */
export function describeIntent(s) {
  if (s.status !== 'playing') return null;
  if (s.rivalSkip) return { text: `${RIVAL_NAME} is left hanging: it will skip its next action.`, tiles: [] };
  const it = s.intent;
  if (!it) return { text: `${RIVAL_NAME} waits.`, tiles: [] };
  const R = s.rival;
  switch (it.type) {
    case 'step':
      return { text: `${RIVAL_NAME} will step to ${tileName(it.to.x, it.to.y)} (${it.reason}).`, tiles: [it.to], kind: 'step' };
    case 'lunge': {
      const t = add(it.to, it.dir);
      return { text: `${RIVAL_NAME} will lunge to ${tileName(it.to.x, it.to.y)} and shove whatever is on ${tileName(t.x, t.y)} 1 square ${DIR_NAMES[it.dir]} (${it.reason}).`, tiles: [it.to, t], dir: it.dir, kind: 'shove', from: it.to };
    }
    case 'shove': {
      const t = add(R, it.dir);
      return { text: `${RIVAL_NAME} will shove whatever is on ${tileName(t.x, t.y)} 1 square ${DIR_NAMES[it.dir]}.`, tiles: [t], dir: it.dir, kind: 'shove' };
    }
    case 'windup': {
      const t = add(R, it.dir);
      return { text: `${RIVAL_NAME} will wind up. Next turn it can Slam a Golem 1 square (${it.reason}).`, tiles: [t], kind: 'windup' };
    }
    case 'slam': {
      const t = add(R, it.dir);
      return { text: `${RIVAL_NAME} will Slam ${tileName(t.x, t.y)} ${DIR_NAMES[it.dir]}. It pushes even a Golem.`, tiles: [t], dir: it.dir, kind: 'shove' };
    }
    case 'reshelve':
      return { text: `${RIVAL_NAME} will reshelve the stamp to ${tileName(it.to.x, it.to.y)} (${it.reason}).`, tiles: [it.to], kind: 'reshelve' };
    default:
      return { text: `${RIVAL_NAME} will stay put (${it.reason}).`, tiles: [], kind: 'hold' };
  }
}

export function moveSummary(s) {
  return Object.keys(s.moves).map((id) => ({ id, name: MOVE_BY_ID[id].name, status: moveStatus(s, id), ready: moveReady(s, id) }));
}
