// Workshop assembly: echo copies snap onto a body's snap points. Pure state.
// Looks never change duel numbers; only the chosen body's rule does.

import { BODY_BY_ID } from '../data/roster.js';

export const MAX_STACK = 2;

export function createWorkshop(body = null) {
  return { body, parts: {}, rot: {}, history: [] };
}

function snapshot(ws) {
  return { body: ws.body, parts: JSON.parse(JSON.stringify(ws.parts)), rot: { ...ws.rot } };
}

function withHistory(ws, next) {
  const history = [...ws.history, snapshot(ws)].slice(-30);
  return { ...next, history };
}

export function whereIs(ws, echoId) {
  for (const [snap, list] of Object.entries(ws.parts)) if (list.includes(echoId)) return snap;
  return null;
}

export function snapIds(body) {
  return BODY_BY_ID[body]?.snaps.map((p) => p.id) ?? [];
}

/** Can this echo go on this snap point right now? */
export function canPlace(ws, echoId, snapId) {
  if (!ws.body || !snapIds(ws.body).includes(snapId)) return false;
  const list = ws.parts[snapId] || [];
  if (list.includes(echoId)) return false;
  return list.length < MAX_STACK;
}

export function placePart(ws, echoId, snapId) {
  if (!canPlace(ws, echoId, snapId)) return ws;
  const parts = {};
  for (const [k, v] of Object.entries(ws.parts)) parts[k] = v.filter((id) => id !== echoId);
  parts[snapId] = [...(parts[snapId] || []), echoId];
  for (const k of Object.keys(parts)) if (!parts[k].length) delete parts[k];
  return withHistory(ws, { ...ws, parts });
}

export function removePart(ws, echoId) {
  if (!whereIs(ws, echoId)) return ws;
  const parts = {};
  for (const [k, v] of Object.entries(ws.parts)) {
    const f = v.filter((id) => id !== echoId);
    if (f.length) parts[k] = f;
  }
  return withHistory(ws, { ...ws, parts });
}

export function rotatePart(ws, echoId) {
  const r = ws.rot[echoId] || 0;
  return withHistory(ws, { ...ws, rot: { ...ws.rot, [echoId]: r === 0 ? 90 : 0 } });
}

/** Switch body. Parts move to the snap point with the same position in the list. */
export function setBody(ws, body) {
  if (!BODY_BY_ID[body] || ws.body === body) return ws;
  const oldIds = ws.body ? snapIds(ws.body) : [];
  const newIds = snapIds(body);
  const parts = {};
  oldIds.forEach((id, i) => {
    if (ws.parts[id] && newIds[i]) parts[newIds[i]] = [...ws.parts[id]];
  });
  return withHistory(ws, { ...ws, body, parts });
}

export function undo(ws) {
  if (!ws.history.length) return ws;
  const prev = ws.history[ws.history.length - 1];
  return { ...prev, history: ws.history.slice(0, -1) };
}

export function placedIds(ws) {
  return Object.values(ws.parts).flat();
}

export function trayIds(ws, owned) {
  const placed = new Set(placedIds(ws));
  return owned.filter((id) => !placed.has(id));
}

/** Legs filled means the creature can take a test step. */
export function canWalk(ws) {
  if (!ws.body) return false;
  const legs = snapIds(ws.body).filter((id) => id.startsWith('leg'));
  return legs.length > 0 && legs.every((id) => (ws.parts[id] || []).length > 0);
}

/** Live balance preview from piece thickness and snap x. Cosmetic only. */
export function balance(ws, pieces) {
  if (!ws.body) return { left: 0, right: 0, lean: 'level', text: 'Choose a body to start.' };
  let left = 0;
  let right = 0;
  for (const snap of BODY_BY_ID[ws.body].snaps) {
    for (const id of ws.parts[snap.id] || []) {
      const w = pieces[id]?.thickness ?? 1;
      if (snap.x < 95) left += w;
      else if (snap.x > 105) right += w;
    }
  }
  const diff = left - right;
  const lean = Math.abs(diff) <= 1 ? 'level' : diff > 0 ? 'left' : 'right';
  const text = lean === 'level' ? 'Balanced. It will walk steadily.' : `Leans ${lean}. It still works; it just wobbles.`;
  return { left, right, lean, text };
}
