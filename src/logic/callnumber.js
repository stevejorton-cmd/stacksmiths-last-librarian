// Pure call-number rules. No DOM, no state. Everything here is driven by a
// librarian-editable config so local shelving policies can differ.
//
// A printed call number is stored exactly as printed, one spine line per
// array entry, e.g. ["FIC", "RIV"] or ["599.34", "ALD"].

export const DEFAULT_CONFIG = Object.freeze({
  // Prefix (line 1) -> section id. Numeric prefixes map through `numericSection`.
  sections: Object.freeze({
    FIC: 'fiction',
  }),
  numericSection: 'nonfiction',
  sectionNames: Object.freeze({
    fiction: 'Fiction',
    nonfiction: 'Nonfiction (Dewey)',
  }),
  // What the second spine line means in each section (used in explanations).
  labelMeaning: Object.freeze({
    fiction: "author's surname",
    nonfiction: "author's surname",
  }),
  // How identical shelving codes are handled. 'none' = either order is fine.
  tieBreak: 'none', // 'none' | 'title'
});

export function makeConfig(overrides = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...overrides,
    sections: { ...DEFAULT_CONFIG.sections, ...(overrides.sections || {}) },
    sectionNames: { ...DEFAULT_CONFIG.sectionNames, ...(overrides.sectionNames || {}) },
    labelMeaning: { ...DEFAULT_CONFIG.labelMeaning, ...(overrides.labelMeaning || {}) },
  };
}

/** Split a printed call number ("FIC / RIV", "FIC|RIV", or array) into lines. */
export function parseCallNumber(input) {
  if (Array.isArray(input)) return input.map((s) => String(s).trim()).filter(Boolean);
  return String(input ?? '')
    .split(/\s*[\/|\n]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatCallNumber(lines) {
  return parseCallNumber(lines).join(' / ');
}

const DEWEY_RE = /^(\d{1,3})(?:\.(\d+))?$/;

export function isDewey(prefix) {
  return DEWEY_RE.test(String(prefix ?? '').trim());
}

/** Which section a call number belongs to under the config, or null if unknown. */
export function sectionOf(callNumber, config = DEFAULT_CONFIG) {
  const [prefix] = parseCallNumber(callNumber);
  if (!prefix) return null;
  const key = prefix.toUpperCase();
  if (Object.prototype.hasOwnProperty.call(config.sections, key)) return config.sections[key];
  if (isDewey(prefix)) return config.numericSection;
  return null;
}

/**
 * Compare Dewey numbers as decimals, digit by digit after the point:
 * 599.3 < 599.34 < 599.9, and 599 < 599.1. Never as whole numbers.
 */
export function compareDewey(a, b) {
  const ma = DEWEY_RE.exec(String(a).trim());
  const mb = DEWEY_RE.exec(String(b).trim());
  if (!ma || !mb) throw new Error(`Not a Dewey number: ${!ma ? a : b}`);
  const ia = Number(ma[1]);
  const ib = Number(mb[1]);
  if (ia !== ib) return ia < ib ? -1 : 1;
  const fa = ma[2] || '';
  const fb = mb[2] || '';
  const n = Math.max(fa.length, fb.length);
  for (let i = 0; i < n; i++) {
    // A missing digit sorts before any digit (599.3 before 599.30? equal value;
    // treat missing as -1 so the shorter printed label files first).
    const da = i < fa.length ? Number(fa[i]) : -1;
    const db = i < fb.length ? Number(fb[i]) : -1;
    if (da !== db) return da < db ? -1 : 1;
  }
  return 0;
}

/** Letter-by-letter, left to right, ignoring case, spaces and punctuation. */
export function normalizeLabel(label) {
  return String(label ?? '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '');
}

export function compareLabels(a, b) {
  const na = normalizeLabel(a);
  const nb = normalizeLabel(b);
  if (na === nb) return 0;
  return na < nb ? -1 : 1;
}

/** Index (0-based) of the first character where two labels differ, or -1. */
export function firstDifference(a, b) {
  const na = normalizeLabel(a);
  const nb = normalizeLabel(b);
  const n = Math.max(na.length, nb.length);
  for (let i = 0; i < n; i++) if (na[i] !== nb[i]) return i;
  return -1;
}

/**
 * Compare two books for shelving *inside one section*.
 * Books: { callNumber: string[], title?: string }.
 * Returns -1/0/1. 0 means "equivalent: either order is acceptable".
 */
export function compareInSection(a, b, config = DEFAULT_CONFIG) {
  const la = parseCallNumber(a.callNumber);
  const lb = parseCallNumber(b.callNumber);
  let c = 0;
  if (isDewey(la[0]) && isDewey(lb[0])) {
    c = compareDewey(la[0], lb[0]);
  } else {
    c = compareLabels(la[0], lb[0]);
  }
  if (c !== 0) return c;
  // Then remaining spine lines, left to right.
  const n = Math.max(la.length, lb.length);
  for (let i = 1; i < n; i++) {
    if (la[i] === undefined) return -1;
    if (lb[i] === undefined) return 1;
    c = compareLabels(la[i], lb[i]);
    if (c !== 0) return c;
  }
  if (config.tieBreak === 'title') {
    return compareLabels(stripArticle(a.title), stripArticle(b.title));
  }
  return 0;
}

export function stripArticle(title) {
  return String(title ?? '').replace(/^(the|a|an)\s+/i, '');
}

/** True if the sequence is non-decreasing under compareInSection. */
export function isOrdered(books, config = DEFAULT_CONFIG) {
  for (let i = 1; i < books.length; i++) {
    if (compareInSection(books[i - 1], books[i], config) > 0) return false;
  }
  return true;
}

/** First index i where books[i-1] > books[i], or -1. */
export function firstOutOfOrder(books, config = DEFAULT_CONFIG) {
  for (let i = 1; i < books.length; i++) {
    if (compareInSection(books[i - 1], books[i], config) > 0) return i;
  }
  return -1;
}

/** Stable sort into shelf order. */
export function sortForShelf(books, config = DEFAULT_CONFIG) {
  return books
    .map((b, i) => [b, i])
    .sort((x, y) => compareInSection(x[0], y[0], config) || x[1] - y[1])
    .map(([b]) => b);
}

/** Which line of the spine decides the order between two books, for explanations. */
export function decidingPart(a, b) {
  const la = parseCallNumber(a.callNumber);
  const lb = parseCallNumber(b.callNumber);
  const n = Math.max(la.length, lb.length);
  for (let line = 0; line < n; line++) {
    if (normalizeLabel(la[line]) !== normalizeLabel(lb[line])) {
      if (line === 0 && isDewey(la[0]) && isDewey(lb[0])) {
        return { line, kind: 'dewey', a: la[0], b: lb[0] };
      }
      const index = firstDifference(la[line], lb[line]);
      return {
        line,
        kind: 'letters',
        index,
        a: la[line],
        b: lb[line],
        charA: normalizeLabel(la[line])[index] ?? '',
        charB: normalizeLabel(lb[line])[index] ?? '',
      };
    }
  }
  return { line: -1, kind: 'same' };
}

export const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

/** Plain-language reason a book goes before another. */
export function explainPair(a, b) {
  const d = decidingPart(a, b);
  if (d.kind === 'same') return 'They have the same shelving code, so either order is fine.';
  if (d.kind === 'dewey') {
    const intA = Number(String(d.a).split('.')[0]);
    const intB = Number(String(d.b).split('.')[0]);
    if (intA !== intB) return `${d.a} comes before ${d.b}: read Dewey numbers from lowest to highest.`;
    return `${d.a} comes before ${d.b}: compare decimals digit by digit after the point, not as whole numbers.`;
  }
  if (!d.charA) return `${d.a} is shorter, so it files first: nothing comes before something.`;
  return `${d.a} comes before ${d.b}: the ${ORDINALS[d.index] || `#${d.index + 1}`} letter decides (${d.charA} before ${d.charB}).`;
}
