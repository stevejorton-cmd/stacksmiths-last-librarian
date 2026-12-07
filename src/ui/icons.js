// Inline SVG icons (no emoji anywhere). Stroke uses currentColor.
const wrap = (body, label) =>
  `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>${label ? `<span class="sr-only">${label}</span>` : ''}`;

export const ICONS = {
  check: wrap('<path d="M4 12.5l5 5L20 6.5"/>'),
  cross: wrap('<path d="M6 6l12 12M18 6L6 18"/>'),
  undo: wrap('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>'),
  hint: wrap('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-4 10.5c.8.8 1.3 1.7 1.5 2.5h5c.2-.8.7-1.7 1.5-2.5A6 6 0 0012 3z"/>'),
  search: wrap('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>'),
  gear: wrap('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'),
  soundOff: wrap('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>'),
  soundOn: wrap('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>'),
  rotate: wrap('<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  remove: wrap('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  walk: wrap('<circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M8 12l3-4 4 2 3 3M11 8l-1 5"/>'),
  book: wrap('<path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4z"/><path d="M20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/>'),
  stamp: wrap('<path d="M9 3h6v5l-1 3h-4L9 8z"/><path d="M5 14h14v3H5zM4 20h16"/>'),
  arrowR: wrap('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  info: wrap('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  warn: wrap('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'),
  lens: wrap('<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21M8 10h4M10 8v4"/>'),
  print: wrap('<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><path d="M6 14h12v7H6z"/>'),
  download: wrap('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'),
  upload: wrap('<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>'),
  card: wrap('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M7 9h10M7 13h6"/><circle cx="12" cy="17" r=".6"/>'),
  key: wrap('<circle cx="7.5" cy="15.5" r="4"/><path d="M10.5 12.5L20 3M16 7l3 3M14 9l2 2"/>'),
  close: wrap('<path d="M6 6l12 12M18 6L6 18"/>'),
  play: wrap('<path d="M7 4l13 8-13 8z"/>'),
  listen: wrap('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 010 5"/><path d="M18.5 7a7 7 0 010 10"/>'),
  stop: wrap('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  sparkle: wrap('<path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>'),
};

export function icon(name) {
  return ICONS[name] || '';
}
