// Catalog lookup and teacher CSV import. No network, no student data.

import { parseCallNumber, sectionOf, DEFAULT_CONFIG } from './callnumber.js';

export const AVAILABILITY = {
  on_shelf: 'On shelf',
  in_returns: 'In returns',
  checked_out: 'Checked out',
  unfindable: 'UNFINDABLE',
};

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Title/author search. field: 'any' | 'title' | 'author'. */
export function searchCatalog(records, query, field = 'any') {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(' ');
  return records.filter((r) => {
    const hay = field === 'title' ? norm(r.title) : field === 'author' ? norm(r.author) : `${norm(r.title)} ${norm(r.author)}`;
    return words.every((w) => hay.includes(w));
  });
}

/** Where should a student go for this record? */
export function whereToGo(record) {
  switch (record.availability) {
    case 'on_shelf':
      return { id: 'shelf', text: `Go to ${record.shelfRange} and look for ${parseCallNumber(record.callNumber).join(' / ')}.` };
    case 'in_returns':
      return { id: 'returns', text: 'Check the return cart; it has not been shelved yet.' };
    case 'checked_out':
      return { id: 'hold', text: 'Someone has it checked out. Place a hold instead of searching the shelf.' };
    default:
      return { id: 'unknown', text: 'The catalog cannot say where it is.' };
  }
}

// ---------------- CSV ----------------

export const CSV_COLUMNS = ['title', 'author', 'call_number', 'section', 'shelf_range', 'availability'];

export function csvTemplate() {
  return [
    CSV_COLUMNS.join(','),
    '"The Owl Who Counted Stars",Ada Quill,FIC / QUI,Fiction,Fiction P-T,on_shelf',
    '"Rivers Under the City",Ben Okoro,FIC / OKO,Fiction,Fiction M-O,checked_out',
    '"Tiny Engines",Lena Marsh,621.8 / MAR,Nonfiction,600s,in_returns',
  ].join('\n');
}

/** RFC 4180-style parser: quotes, escaped quotes, commas and newlines in quotes. */
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = String(text ?? '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

const AVAIL_ALIASES = {
  on_shelf: 'on_shelf', 'on shelf': 'on_shelf', available: 'on_shelf', in: 'on_shelf',
  in_returns: 'in_returns', 'in returns': 'in_returns', returns: 'in_returns', returned: 'in_returns',
  checked_out: 'checked_out', 'checked out': 'checked_out', out: 'checked_out', 'on loan': 'checked_out',
};

/**
 * Validate a teacher CSV. Returns { records, errors, warnings } with row numbers
 * as a spreadsheet shows them (header = row 1). Refuses columns that look like
 * student information.
 */
export function validateCatalogCSV(text, config = DEFAULT_CONFIG) {
  const errors = [];
  const warnings = [];
  const records = [];
  const rows = parseCSV(text);
  if (!rows.length) return { records, errors: [{ row: 1, message: 'The file is empty.' }], warnings };
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const forbidden = header.filter((h) => /student|patron|borrower|email|user|id_number|barcode_patron/.test(h));
  if (forbidden.length) {
    errors.push({ row: 1, message: `Remove the column${forbidden.length > 1 ? 's' : ''} ${forbidden.join(', ')}. This tool never stores student or patron information.` });
    return { records, errors, warnings };
  }
  const missing = CSV_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length) {
    errors.push({ row: 1, message: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. Download the template to see the exact headings.` });
    return { records, errors, warnings };
  }
  const col = Object.fromEntries(CSV_COLUMNS.map((c) => [c, header.indexOf(c)]));
  const seenCalls = new Map();
  rows.slice(1).forEach((r, i) => {
    const rowNum = i + 2;
    const get = (c) => (r[col[c]] ?? '').trim();
    const rec = {
      id: `csv-${rowNum}`,
      title: get('title'),
      author: get('author'),
      callNumber: parseCallNumber(get('call_number')),
      section: get('section'),
      shelfRange: get('shelf_range'),
      availability: AVAIL_ALIASES[get('availability').toLowerCase()] || null,
    };
    let ok = true;
    if (!rec.title) { errors.push({ row: rowNum, field: 'title', message: 'Title is blank.' }); ok = false; }
    if (!rec.author) { errors.push({ row: rowNum, field: 'author', message: 'Author is blank.' }); ok = false; }
    if (rec.callNumber.length < 2) {
      errors.push({ row: rowNum, field: 'call_number', message: `Call number "${get('call_number')}" needs at least two spine lines, like FIC / RIV.` });
      ok = false;
    } else if (!sectionOf(rec.callNumber, config)) {
      errors.push({ row: rowNum, field: 'call_number', message: `Prefix "${rec.callNumber[0]}" is not in your section mapping. Add it in Settings or fix the call number.` });
      ok = false;
    }
    if (!rec.availability) {
      errors.push({ row: rowNum, field: 'availability', message: `Availability "${get('availability')}" should be on_shelf, in_returns, or checked_out.` });
      ok = false;
    }
    if (!rec.shelfRange) warnings.push({ row: rowNum, field: 'shelf_range', message: 'Shelf range is blank; students will not see where to look.' });
    const key = rec.callNumber.join('/').toUpperCase();
    if (ok && seenCalls.has(key)) warnings.push({ row: rowNum, field: 'call_number', message: `Same call number as row ${seenCalls.get(key)}. Either order will be accepted unless you set a tie-break.` });
    if (ok) { seenCalls.set(key, rowNum); records.push(rec); }
  });
  if (records.length > 200) warnings.push({ row: 0, message: 'Only the first 200 records will be used.' });
  return { records: records.slice(0, 200), errors, warnings };
}
