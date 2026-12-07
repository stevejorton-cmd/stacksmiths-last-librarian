// Small rendering helpers shared by views.
import { parseCallNumber, isDewey, formatCallNumber, decidingPart } from '../logic/callnumber.js';
import { icon } from './icons.js';
import { spineSpriteFor } from './sprites.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const attr = (obj) =>
  Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? k : `${k}="${esc(v)}"`))
    .join(' ');

/** Height class from a stable hash so spines vary but never change between renders. */
function heightClass(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `h${(h % 3) + 1}`;
}

export function labelHTML(callNumber) {
  return parseCallNumber(callNumber)
    .map((l, i) => {
      const dew = i === 0 && isDewey(l);
      const cls = dew ? (l.length >= 5 ? 'dewey dewey-long' : 'dewey') : '';
      return `<span class="${cls}">${esc(l)}</span>`;
    })
    .join('');
}

/** Highlight the deciding letter or Dewey decimal digit when comparing `book` against `other`. */
function highlightLine(text, kind, idx, otherText) {
  const s = String(text ?? '');
  if (kind === 'letters' && idx >= 0) {
    let seen = 0;
    let out = '';
    let marked = false;
    for (const ch of s) {
      if (/[A-Za-z0-9]/.test(ch)) {
        if (seen === idx && !marked) {
          out += `<mark class="decide-char">${esc(ch)}</mark>`;
          marked = true;
        } else {
          out += esc(ch);
        }
        seen += 1;
      } else {
        out += esc(ch);
      }
    }
    return marked ? out : `${out}<mark class="decide-char decide-end">_</mark>`;
  }
  if (kind === 'dewey') {
    const [ia, fa = ''] = s.split('.');
    const [ib, fb = ''] = String(otherText ?? '').split('.');
    if (Number(ia) !== Number(ib)) return `<mark class="decide-char">${esc(ia)}</mark>${fa ? `.${esc(fa)}` : ''}`;
    const n = Math.max(fa.length, fb.length);
    for (let i = 0; i < n; i++) {
      if (fa[i] !== fb[i]) {
        if (i < fa.length) {
          return `${esc(ia)}.${esc(fa.slice(0, i))}<mark class="decide-char">${esc(fa[i])}</mark>${esc(fa.slice(i + 1))}`;
        }
        return `${esc(ia)}${fa ? `.${esc(fa)}` : ''}<mark class="decide-char decide-end">·</mark>`;
      }
    }
  }
  return esc(s);
}

export function highlightCallNumberHTML(book, otherBook) {
  if (!book) return '';
  const lines = parseCallNumber(book.callNumber);
  if (!otherBook) return esc(lines.join(' / '));
  const d = decidingPart(book, otherBook);
  if (d.line < 0) return esc(lines.join(' / '));
  const otherLines = parseCallNumber(otherBook.callNumber);
  return lines
    .map((line, i) => (i === d.line ? highlightLine(line, d.kind, d.index, otherLines[i]) : esc(line)))
    .join(' / ');
}

/** Neutral side-by-side comparison preview showing the exact deciding letter/digit against a gap's neighbors. */
export function compareStripHTML(leftBook, heldBook, rightBook) {
  if (!heldBook || (!leftBook && !rightBook)) return '';
  const refForHeld = leftBook || rightBook;
  const parts = [];
  if (leftBook) parts.push(`<span class="cmp-chip cmp-neighbor">${highlightCallNumberHTML(leftBook, heldBook)}</span>`);
  else parts.push('<span class="cmp-chip cmp-edge">Start</span>');
  parts.push('<span class="cmp-sep" aria-hidden="true">vs</span>');
  parts.push(`<span class="cmp-chip cmp-held">${highlightCallNumberHTML(heldBook, refForHeld)}</span>`);
  parts.push('<span class="cmp-sep" aria-hidden="true">vs</span>');
  if (rightBook) parts.push(`<span class="cmp-chip cmp-neighbor">${highlightCallNumberHTML(rightBook, heldBook)}</span>`);
  else parts.push('<span class="cmp-chip cmp-edge">End</span>');
  return `<div class="lens-compare" aria-hidden="true"><span class="cmp-tag">Deciding mark:</span>${parts.join('')}</div>`;
}

export function bookAria(b) {
  return `${formatCallNumber(b.callNumber).replace(/\//g, ',')}. ${b.title}, by ${b.author}`;
}

/**
 * A spine. Interactive spines are buttons; anchors are plain elements but
 * still readable by screen readers.
 */
export function spineHTML(b, { act, pressed, extraClass = '', interactive = true, mark, key, label } = {}) {
  const first = parseCallNumber(b.callNumber)[0] || '';
  const dewCls = isDewey(first) ? 'is-dewey' : '';
  const cls = `spine t${b.thickness || 2} ${heightClass(b.id)} ${dewCls} ${extraClass}`.trim();
  const artImg = `<img class="spine-art" src="${spineSpriteFor(b)}" alt="" aria-hidden="true" draggable="false">`;
  const inner = `${artImg}<span class="spine-label" aria-hidden="true">${labelHTML(b.callNumber)}</span>${mark === 'ok' ? `<span class="mark ok" aria-hidden="true">${icon('check')}</span>` : ''}`;
  const style = `--c:${b.color}`;
  if (!interactive) {
    return `<div class="${cls} anchor" style="${style}" role="img" data-book="${esc(b.id)}" aria-label="${esc(label || bookAria(b))}">${inner}</div>`;
  }
  return `<button type="button" class="${cls}" style="${style}" ${attr({ draggable: 'true', 'data-act': act, 'data-id': b.id, 'data-book': b.id, 'data-key': key || `${act}:${b.id}`, 'aria-pressed': pressed ? 'true' : 'false', 'aria-label': label || bookAria(b) })}>${inner}</button>`;
}

export function availHTML(a) {
  const text = { on_shelf: 'On shelf', in_returns: 'In returns', checked_out: 'Checked out', unfindable: 'UNFINDABLE' }[a] || a;
  const ic = a === 'on_shelf' ? 'check' : a === 'in_returns' ? 'book' : 'cross';
  return `<span class="avail ${esc(a)}">${icon(ic)}${esc(text)}</span>`;
}

export function feedbackHTML(fb) {
  if (!fb) return '';
  const ic = fb.kind === 'error' ? 'warn' : fb.kind === 'success' ? 'check' : 'info';
  const lead = fb.kind === 'error' ? 'Not yet.' : fb.kind === 'success' ? 'Yes.' : 'Note.';
  return `<div class="feedback ${fb.kind}" role="status">${icon(ic)}<p><strong>${lead}</strong> ${esc(fb.text)}${fb.compare ? fb.compare : ''}</p></div>`;
}
