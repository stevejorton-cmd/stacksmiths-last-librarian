// Small rendering helpers shared by views.
import { parseCallNumber, isDewey, formatCallNumber } from '../logic/callnumber.js';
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
  return `<div class="feedback ${fb.kind}" role="status">${icon(ic)}<p><strong>${lead}</strong> ${esc(fb.text)}</p></div>`;
}
