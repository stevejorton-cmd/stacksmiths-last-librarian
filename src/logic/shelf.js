// Pure shelf model: a cart, a shelf order, and which books started "anchored"
// (already correctly shelved). Wrong placements are allowed and can be moved
// freely; nothing here ever shelves a book on the student's behalf.

import {
  compareInSection,
  explainPair,
  decidingPart,
  formatCallNumber,
  parseCallNumber,
  sectionOf,
  ORDINALS,
  DEFAULT_CONFIG,
} from './callnumber.js';
import { makeRng } from './rng.js';

/**
 * @param {object} opts
 * @param {string[]} opts.shelf   initial shelf order (book ids)
 * @param {string[]} opts.cart    books waiting to be shelved
 * @param {string[]} [opts.anchors] ids that start correctly shelved (default: all of shelf)
 * @param {string[]} [opts.eligible] ids that may earn an echo (default: cart)
 */
export function createShelfState({ shelf, cart, anchors, eligible }) {
  return {
    order: [...shelf],
    cart: [...cart],
    anchors: [...(anchors ?? shelf)],
    moved: [],
    eligible: [...(eligible ?? cart)],
  };
}

const byId = (books) => (id) => {
  const b = books[id];
  if (!b) throw new Error(`Unknown book ${id}`);
  return b;
};

/** Anchors that have never been moved, in current shelf order. */
export function liveAnchors(state) {
  const moved = new Set(state.moved);
  const anchors = new Set(state.anchors);
  return state.order.filter((id) => anchors.has(id) && !moved.has(id));
}

/** Shelf order with one book lifted out (what gaps are shown against). */
export function orderWithout(state, bookId) {
  return state.order.filter((id) => id !== bookId);
}

/**
 * Put a book into gap `gap` (0..n) of the shelf as it looks with that book lifted out.
 * Works whether the book comes from the cart or from elsewhere on the shelf.
 */
export function placeBook(state, bookId, gap) {
  const base = orderWithout(state, bookId);
  if (!Number.isInteger(gap) || gap < 0 || gap > base.length) {
    throw new Error(`Gap ${gap} out of range 0..${base.length}`);
  }
  const fromShelf = state.order.includes(bookId);
  const inCart = state.cart.includes(bookId);
  if (!fromShelf && !inCart) throw new Error(`Book ${bookId} is not on this cart or shelf`);
  const order = [...base.slice(0, gap), bookId, ...base.slice(gap)];
  const unchanged = fromShelf && order.every((id, i) => id === state.order[i]);
  return {
    ...state,
    order,
    cart: state.cart.filter((id) => id !== bookId),
    moved:
      unchanged || state.moved.includes(bookId) || !state.anchors.includes(bookId)
        ? state.moved
        : [...state.moved, bookId],
  };
}

/** Send a shelved book back to the cart (undo-friendly). Anchors cannot go to the cart. */
export function returnToCart(state, bookId) {
  if (!state.order.includes(bookId)) return state;
  if (state.anchors.includes(bookId)) return state;
  return { ...state, order: state.order.filter((id) => id !== bookId), cart: [...state.cart, bookId] };
}

/** Nearest live anchors on either side of a book's current position. */
export function anchorNeighbors(state, bookId) {
  const idx = state.order.indexOf(bookId);
  if (idx < 0) return { left: null, right: null };
  const live = new Set(liveAnchors(state));
  let left = null;
  let right = null;
  for (let i = idx - 1; i >= 0; i--) if (live.has(state.order[i]) && state.order[i] !== bookId) { left = state.order[i]; break; }
  for (let i = idx + 1; i < state.order.length; i++) if (live.has(state.order[i]) && state.order[i] !== bookId) { right = state.order[i]; break; }
  return { left, right };
}

/** Does `bookId` sit between the right pair of live anchors? */
function withinAnchors(state, bookId, books, config) {
  if (!state.order.includes(bookId)) return false;
  const get = byId(books);
  const b = get(bookId);
  const { left, right } = anchorNeighbors(state, bookId);
  if (left && compareInSection(get(left), b, config) > 0) return false;
  if (right && compareInSection(b, get(right), config) > 0) return false;
  return true;
}

/**
 * Is this book placed correctly?
 * Checked against its live anchor neighbors AND against any other book sitting
 * in that same anchor gap that also belongs in that gap. Truly misplaced books
 * from elsewhere on the shelf are ignored so they never mask a right answer.
 */
export function isPlacementCorrect(state, bookId, books, config = DEFAULT_CONFIG) {
  if (!withinAnchors(state, bookId, books, config)) return false;
  const get = byId(books);
  const b = get(bookId);
  const idx = state.order.indexOf(bookId);
  const { left, right } = anchorNeighbors(state, bookId);
  const start = left ? state.order.indexOf(left) + 1 : 0;
  const end = right ? state.order.indexOf(right) : state.order.length;
  for (let i = start; i < end; i++) {
    if (i === idx) continue;
    const peerId = state.order[i];
    if (!withinAnchors(state, peerId, books, config)) continue;
    if (i < idx && compareInSection(get(peerId), b, config) > 0) return false;
    if (i > idx && compareInSection(b, get(peerId), config) > 0) return false;
  }
  return true;
}

/** Eligible books currently placed correctly (candidates for an echo). */
export function correctlyPlaced(state, books, config = DEFAULT_CONFIG) {
  return state.eligible.filter((id) => isPlacementCorrect(state, id, books, config));
}

/** The pair of neighbors a book truly belongs between (anchors if stocked, or placed peers on an empty cart). */
export function targetNeighbors(state, bookId, books, config = DEFAULT_CONFIG) {
  const get = byId(books);
  const b = get(bookId);
  const anchors = liveAnchors(state).filter((id) => id !== bookId);
  const refList = anchors.length
    ? anchors
    : state.order
      .filter((id) => id !== bookId)
      .sort((x, y) => compareInSection(get(x), get(y), config));
  let left = null;
  let right = null;
  for (const id of refList) {
    if (compareInSection(get(id), b, config) <= 0) left = id;
    else { right = id; break; }
  }
  return { left, right };
}

/**
 * Full shelf check. Returns { ok, placed, total, problem } where problem is the
 * single most useful thing to fix, explained in student language.
 */
export function checkShelf(state, books, config = DEFAULT_CONFIG) {
  const get = byId(books);
  const total = state.eligible.length;
  const placed = state.eligible.filter((id) => state.order.includes(id)).length;
  if (state.cart.length > 0) {
    const noun = state.anchors.length === 0 ? 'waiting to be placed' : 'still on the cart';
    return {
      ok: false,
      placed,
      total,
      problem: { type: 'unplaced', bookId: state.cart[0], message: `${state.cart.length} book${state.cart.length === 1 ? ' is' : 's are'} ${noun}.` },
    };
  }
  // 1. A book sitting between the wrong pair of anchored shelf neighbors.
  const movable = state.order.filter((id) => !liveAnchors(state).includes(id));
  for (const id of movable) {
    if (!withinAnchors(state, id, books, config)) {
      const { left, right } = anchorNeighbors(state, id);
      const b = get(id);
      let other;
      let before;
      if (left && compareInSection(get(left), b, config) > 0) { other = get(left); before = false; }
      else { other = get(right); before = true; }
      const reason = before ? explainPair(other, b) : explainPair(b, other);
      return {
        ok: false,
        placed,
        total,
        problem: {
          type: 'order',
          bookId: id,
          otherId: other.id,
          message: `${formatCallNumber(b.callNumber)} can't go ${before ? 'after' : 'before'} ${formatCallNumber(other.callNumber)}. ${reason}`,
        },
      };
    }
  }
  // 2. Two placed books (either on an empty cart or sharing an anchor gap) in the wrong order with each other.
  for (let i = 1; i < state.order.length; i++) {
    const a = get(state.order[i - 1]);
    const b = get(state.order[i]);
    if (compareInSection(a, b, config) > 0) {
      return {
        ok: false,
        placed,
        total,
        problem: {
          type: 'order',
          bookId: b.id,
          otherId: a.id,
          message: `${formatCallNumber(a.callNumber)} and ${formatCallNumber(b.callNumber)} are swapped. ${explainPair(b, a)}`,
        },
      };
    }
  }
  return { ok: true, placed, total, problem: null };
}

/**
 * Graduated hints. Level 1: read the section prefix. Level 2: compare labels
 * left to right against the true neighbors. Level 3: name the two neighbors.
 * Hints never move a book and never award credit.
 */
export function hintFor(state, bookId, level, books, config = DEFAULT_CONFIG) {
  const get = byId(books);
  const b = get(bookId);
  const lines = parseCallNumber(b.callNumber);
  const section = sectionOf(b.callNumber, config);
  const sectionName = config.sectionNames[section] || 'this section';
  if (level <= 1) {
    const meaning = config.labelMeaning[section] || 'the label';
    if (section === 'nonfiction') {
      return {
        level: 1,
        text: `Read the spine top to bottom. ${lines[0]} is the Dewey number for ${sectionName}. Ignore the title.`,
        highlight: [],
      };
    }
    return {
      level: 1,
      text: `Read the spine top to bottom. ${lines[0]} means ${sectionName}. The next line, ${lines[1] ?? ''}, is the ${meaning}, not the title.`,
      highlight: [],
    };
  }
  const hasOthers = state.order.some((id) => id !== bookId);
  if (!hasOthers) {
    if (level === 2) {
      return {
        level: 2,
        text: 'The sorting cart is empty! Place this first book on the cart, then compare the rest against it.',
        highlight: [],
      };
    }
    return {
      level: 3,
      text: 'Click the empty sorting cart (or drag the book onto it) to place your first book. You can slide books left or right as you add more.',
      highlight: [],
    };
  }
  const { left, right } = targetNeighbors(state, bookId, books, config);
  const surface = state.anchors.length === 0 ? 'cart' : 'shelf';
  if (level === 2) {
    const parts = [];
    if (left) parts.push(stepCompare(get(left), b, 'after'));
    if (right) parts.push(stepCompare(b, get(right), 'before'));
    if (!left) parts.push(`Nothing on this ${surface} comes before it, so it goes at the very start.`);
    if (!right) parts.push(`Nothing on this ${surface} comes after it, so it goes at the very end.`);
    const lead = section === 'nonfiction'
      ? 'Compare Dewey numbers from lowest to highest.'
      : 'Compare labels left to right, one letter at a time.';
    return { level: 2, text: `${lead} ${parts.join(' ')}`, highlight: [] };
  }
  const L = left ? formatCallNumber(get(left).callNumber) : `the start of the ${surface}`;
  const R = right ? formatCallNumber(get(right).callNumber) : `the end of the ${surface}`;
  const highlight = [left, right].filter(Boolean);
  const neighborWord = highlight.length === 1 ? 'That neighbor is highlighted.' : 'Those two neighbors are highlighted.';
  return {
    level: 3,
    text: `Look between ${L} and ${R}. ${neighborWord} You still place it yourself.`,
    highlight,
  };
}

function stepCompare(first, second, word) {
  const d = decidingPart(first, second);
  const target = word === 'after' ? second : first;
  const other = word === 'after' ? first : second;
  const T = parseCallNumber(target.callNumber);
  const O = parseCallNumber(other.callNumber);
  if (d.kind === 'dewey') {
    const intT = Number(String(T[0]).split('.')[0]);
    const intO = Number(String(O[0]).split('.')[0]);
    if (intT !== intO) return `${T[0]} goes ${word} ${O[0]}: read Dewey numbers lowest to highest.`;
    return `${T[0]} goes ${word} ${O[0]}: compare the digits after the point one at a time.`;
  }
  if (d.kind === 'same') return `It matches ${formatCallNumber(other.callNumber)}, so either side is fine.`;
  const ord = ORDINALS[d.index] || `#${d.index + 1}`;
  const tc = word === 'after' ? d.charB : d.charA;
  const oc = word === 'after' ? d.charA : d.charB;
  if (!tc || !oc) return `${T[d.line]} goes ${word} ${O[d.line]}.`;
  return `${T[d.line]} goes ${word} ${O[d.line]}: the ${ord} letter decides, ${tc} ${word === 'after' ? 'comes after' : 'comes before'} ${oc}.`;
}

/**
 * Explanation quiz for a correctly placed book: which part decided it?
 * Returns { prompt, options: [{id,text,correct}], neighbors }.
 */
export function explainQuiz(state, bookId, books, config = DEFAULT_CONFIG) {
  const get = byId(books);
  const b = get(bookId);
  const idx = state.order.indexOf(bookId);
  const left = idx > 0 ? get(state.order[idx - 1]) : null;
  const right = idx < state.order.length - 1 ? get(state.order[idx + 1]) : null;
  const ref = left || right;
  const d = left ? decidingPart(left, b) : decidingPart(b, right);
  const lines = parseCallNumber(b.callNumber);
  const label = lines[1] ?? lines[0];
  const opts = [];
  if (d.kind === 'letters') {
    const ord = ORDINALS[d.index] || `#${d.index + 1}`;
    const pair = left && right
      ? `${parseCallNumber(left.callNumber)[d.line]} and ${parseCallNumber(right.callNumber)[d.line]}`
      : parseCallNumber(ref.callNumber)[d.line];
    opts.push({ id: 'letter', correct: true, text: `The ${ord} letter of the label ${label} compared with ${pair}.` });
    const wrongOrd = d.index === 0 ? 'second' : 'first';
    opts.push({ id: 'wrong-letter', correct: false, text: `Only the ${wrongOrd} letter of the label.` });
  } else if (d.kind === 'dewey') {
    const intA = Number(String(d.a).split('.')[0]);
    const intB = Number(String(d.b).split('.')[0]);
    if (intA !== intB) {
      const pair = left && right
        ? `${parseCallNumber(left.callNumber)[0]} and ${parseCallNumber(right.callNumber)[0]}`
        : parseCallNumber(ref.callNumber)[0];
      opts.push({ id: 'letter', correct: true, text: `The Dewey number ${lines[0]}, compared lowest to highest with ${pair}.` });
      opts.push({ id: 'wrong-letter', correct: false, text: `Only the author's letters (${label}) on line 2.` });
    } else {
      opts.push({ id: 'letter', correct: true, text: 'The decimal digits, compared one at a time after the point.' });
      opts.push({ id: 'wrong-letter', correct: false, text: 'The number read as a whole number (34 is bigger than 9).' });
    }
  } else {
    opts.push({ id: 'letter', correct: true, text: 'Nothing: the codes match, so either order is fine.' });
    opts.push({ id: 'wrong-letter', correct: false, text: 'The first letter of the label.' });
  }
  opts.push({ id: 'title', correct: false, text: `The first letter of the title, "${b.title}".` });
  opts.push({ id: 'color', correct: false, text: 'The spine color matches its neighbors.' });
  return {
    prompt: `Why does ${formatCallNumber(b.callNumber)} go ${left && right ? `between ${formatCallNumber(left.callNumber)} and ${formatCallNumber(right.callNumber)}` : left ? `after ${formatCallNumber(left.callNumber)}` : `before ${formatCallNumber(right.callNumber)}`}?`,
    options: opts,
    neighbors: [left?.id, right?.id].filter(Boolean),
  };
}

/**
 * Build an audit shelf: sort the books, then displace `count` of them to
 * positions where they are out of order. Deterministic for a given seed.
 * Returns { order, culprits }.
 */
export function makeAudit(bookIds, books, config = DEFAULT_CONFIG, seed = 1, count = 3) {
  const get = byId(books);
  const sorted = [...bookIds].sort((x, y) => compareInSection(get(x), get(y), config) || bookIds.indexOf(x) - bookIds.indexOf(y));
  if (sorted.length < count * 2 + 2) throw new Error('Audit needs more books');
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const culprits = [];
    const pool = sorted.filter((id, i) => i > 0 && i < sorted.length - 1);
    while (culprits.length < count && pool.length) {
      const pick = pool.splice(Math.floor(rng() * pool.length), 1)[0];
      const i = sorted.indexOf(pick);
      if (culprits.some((c) => Math.abs(sorted.indexOf(c) - i) <= 1)) continue;
      culprits.push(pick);
    }
    if (culprits.length < count) continue;
    let order = sorted.filter((id) => !culprits.includes(id));
    for (const c of culprits) {
      // choose a gap where c is clearly out of order with both anchor neighbors context
      const gaps = [];
      for (let g = 0; g <= order.length; g++) {
        const L = order[g - 1];
        const R = order[g];
        const bad = (L && compareInSection(get(L), get(c), config) > 0) || (R && compareInSection(get(c), get(R), config) > 0);
        if (bad) gaps.push(g);
      }
      if (!gaps.length) break;
      const g = gaps[Math.floor(rng() * gaps.length)];
      order = [...order.slice(0, g), c, ...order.slice(g)];
    }
    if (order.length !== sorted.length) continue;
    const state = createShelfState({ shelf: order, cart: [], anchors: order.filter((id) => !culprits.includes(id)), eligible: culprits });
    if (culprits.every((c) => !isPlacementCorrect(state, c, books, config))) return { order, culprits };
  }
  throw new Error('Could not build an audit from these books');
}
