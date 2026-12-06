// All views. Every instructional word is live HTML text.

import { BOOKS, SETS, REQUESTS } from '../data/books.js';
import { BODIES, BODY_BY_ID, KIT_BY_ID, KITS, MOVE_BY_ID, STARTER_BODIES } from '../data/roster.js';
import { SCENARIOS } from '../data/scenarios.js';
import { COLD_OPEN, VALE_CARDS, DUEL_INTRO, ENDINGS } from '../data/story.js';
import { formatCallNumber, parseCallNumber, sectionOf } from '../logic/callnumber.js';
import { orderWithout, liveAnchors } from '../logic/shelf.js';
import { searchCatalog } from '../logic/catalog.js';
import * as WS from '../logic/workshop.js';
import { listOptions, describeIntent, moveSummary, tileName, tileAt, DIRS } from '../logic/duel.js';
import { esc, attr, spineHTML, labelHTML, availHTML, feedbackHTML, bookAria } from './html.js';
import { icon } from './icons.js';

const ART = (globalThis.__STACKSMITHS_ART__ || {});
export const art = (name) => ART[name] || `assets/art/${name}.webp`;

// ============================================================ shell
export function renderApp(app) {
  const step = app.data.step;
  let main;
  if (step === 'title') main = titleView(app);
  else if (step === 'cold') main = coldView(app);
  else if (['fiction', 'fiction2', 'audit', 'dewey1', 'dewey2', 'dewey3'].includes(step) || step.startsWith('mixed:')) main = splitView(app);
  else if (step.startsWith('reward:')) main = rewardView(app, step.split(':')[1]);
  else if (step.startsWith('duel-intro:')) main = duelIntroView(app, Number(step.split(':')[1]));
  else if (step.startsWith('duel:') || step === 'lab') main = duelView(app);
  else if (step === 'end:1') main = end1View(app);
  else if (step === 'end:2') main = end2View(app);
  else if (step === 'loadout') main = loadoutView(app);
  else if (step === 'print') main = printView(app);
  else main = titleView(app);
  return `
    <a class="skip-link no-print" href="#main">Skip to main content</a>
    <div class="app">
      ${step === 'print' ? '' : topbar(app)}
      ${app.ui.notice ? `<div class="notice no-print" role="status">${icon('info')}<span>${esc(app.ui.notice)}</span><button class="btn btn-small" data-act="dismiss-notice" data-key="dismiss-notice">Dismiss</button></div>` : ''}
      <main id="main" class="app-main" style="flex:1;display:flex;flex-direction:column;min-height:0">${main}</main>
    </div>
    ${app.ui.modal ? modalView(app) : ''}`;
}

function objectiveFor(app) {
  const s = app.data.step;
  const d = app.data;
  if (s === 'fiction' || s === 'fiction2' || s === 'dewey1' || s === 'dewey2') {
    const set = SETS[s];
    const sh = d.shelves[s];
    const placed = sh ? set.cart.filter((id) => sh.order.includes(id)).length : 0;
    return { text: `<strong>${esc(set.wing)}: ${esc(set.title)}.</strong> ${esc(set.skill)}.`, count: `${placed} of ${set.cart.length} placed` };
  }
  if (s === 'mixed:request') return { text: '<strong>Dewey Wing \u00b7 Entrance.</strong> Help a student find a book with the catalog.', count: 'Lookup' };
  if (s === 'mixed:sort') {
    const st = app.sortStage();
    const n = st.cart.filter((id) => d.sort.placed[id]).length;
    return { text: `<strong>The Mixed Cart \u00b7 ${esc(st.label)}.</strong> Sort each book into its section.`, count: `${n} of ${st.cart.length} sorted` };
  }
  if (s === 'audit' || s === 'dewey3') {
    const set = SETS[s];
    const sh = d.shelves[s];
    // Never reveal correctness during an audit: count moves, not fixes.
    const moved = (d.flags[`${s}Touched`] || []).length;
    return { text: `<strong>${esc(set.wing)}: ${esc(set.title)}.</strong> Find and fix the ${sh?.eligible.length ?? 5} misplaced books. No hints.`, count: `${moved} book${moved === 1 ? '' : 's'} moved` };
  }
  if (s.startsWith('duel') || s === 'lab') return { text: '<strong>Duel.</strong> Read the forecast, preview your move, then commit.', count: null };
  return { text: '', count: null };
}

function topbar(app) {
  const o = objectiveFor(app);
  const snd = app.data.settings.sound;
  const showCat = ['fiction', 'fiction2', 'audit', 'mixed:request', 'mixed:sort', 'dewey1', 'dewey2', 'dewey3'].includes(app.data.step);
  return `<header class="topbar no-print">
    <h1>Stacksmiths</h1>
    <div class="objective">${o.text}</div>
    ${o.count ? `<span class="count-pill" aria-live="polite">${esc(o.count)}</span>` : ''}
    ${showCat ? `<button class="btn btn-ghost" data-act="modal" data-modal="catalog" data-key="open-catalog">${icon('search')}<span>Catalog</span></button>` : ''}
    <button class="btn btn-ghost" data-act="toggle-sound" data-key="toggle-sound" aria-pressed="${snd}" aria-label="Sound ${snd ? 'on' : 'off'}">${icon(snd ? 'soundOn' : 'soundOff')}</button>
    <button class="btn btn-ghost" data-act="modal" data-modal="settings" data-key="open-settings" aria-label="Settings">${icon('gear')}</button>
  </header>`;
}

// ============================================================ title & cold open
function titleView(app) {
  const started = app.data.flags.coldDone;
  const resume = app.data.step !== 'title' ? app.data.step : null;
  return `<section class="scene" style="background-image:url('${art('library-room')}');align-items:center">
    <div class="title-screen">
      <div>
        <h2 class="logo" data-autofocus tabindex="-1">Stacksmiths</h2>
        <p class="sub">The Last Librarian</p>
        <div class="panel">
          <p>Sort, shelve and find books from their catalog records. Every book you shelve correctly powers a little automaton made of books.</p>
          <p style="font-size:.92rem">About 15 minutes. No login. Progress saves on this device only.</p>
          <div class="btn-row">
            ${started ? `<button class="btn btn-primary" data-act="resume-saved" data-key="resume">${icon('play')}Continue</button>` : `<button class="btn btn-primary" data-act="start" data-key="start">${icon('play')}Begin</button>`}
            <button class="btn" data-act="modal" data-modal="teacher" data-key="open-teacher">${icon('key')}Teacher tools</button>
            <button class="btn" data-act="modal" data-modal="settings" data-key="open-settings-title">${icon('gear')}Settings</button>
          </div>
        </div>
      </div>
      <img class="hero" src="${art('stacksmith')}" alt="The Stacksmith: a lopsided automaton built from hardcover books with a brass lamp head.">
    </div>
  </section>`;
}

function coldView(app) {
  const c = COLD_OPEN[app.ui.cold];
  let extra = '';
  if (c.note) extra += `<div class="door-note note-drop" role="note"><strong>${esc(c.note.heading)}</strong>${c.note.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;
  if (c.record) extra += `<div class="catalog-screen" role="group" aria-label="Catalog screen"><div>${esc(c.record.title)} | ${esc(c.record.author)} | ${esc(c.record.call)}</div><div>Status: <s>${esc(c.record.from)}</s> <span class="status bad">${esc(c.record.to)}</span></div></div>`;
  if (c.recording) extra += `<div class="recording"><img src="${art(c.portrait)}" alt="Mrs. Vale, the librarian, wrapped in a blanket with a mug of tea."><blockquote>${c.recording.map((l) => `<p>${esc(l)}</p>`).join('')}<p class="speaker">${esc(c.speaker)}. Transcript shown; no audio needed.</p></blockquote></div>`;
  return `<section class="scene" style="background-image:url('${art(c.art)}')">
    <div class="panel ${c.id === 'drawer' ? 'drawer-open' : ''}">
      <h2>${esc(c.title)}</h2>
      ${c.note ? extra : ''}
      <p>${esc(c.body)}</p>
      ${c.note ? '' : extra}
      <div class="btn-row">
        <button class="btn btn-primary" data-act="cold-next" data-key="cold-next-${app.ui.cold}">${esc(c.action)}${icon('arrowR')}</button>
        ${app.ui.cold < 2 ? '<button class="btn" data-act="cold-skip" data-key="cold-skip">Skip story</button>' : ''}
      </div>
    </div>
  </section>`;
}

// ============================================================ split screen
function splitView(app) {
  const tab = app.ui.tab;
  const owned = app.ownedEchoes().length;
  const unseen = Math.max(0, owned - (app.ui.wsSeen || 0));
  return `
    <div class="tabs no-print" role="tablist" aria-label="Work area">
      <button role="tab" id="tab-library" aria-controls="pane-library" aria-selected="${tab === 'library'}" data-act="tab" data-tab="library" data-key="tab-library">${icon('book')}Library</button>
      <button role="tab" id="tab-workshop" aria-controls="pane-workshop" aria-selected="${tab === 'workshop'}" data-act="tab" data-tab="workshop" data-key="tab-workshop">${icon('gear')}Workshop ${unseen && tab !== 'workshop' ? `<span class="badge" aria-label="${unseen} new">${unseen}</span>` : ''}</button>
    </div>
    <div class="split" data-tab="${tab}">
      <section class="pane pane-workshop" id="pane-workshop" aria-label="Workshop">${workshopPane(app)}</section>
      <section class="pane pane-library on-paper" id="pane-library" aria-label="Library">${libraryPane(app)}</section>
    </div>`;
}

function libraryPane(app) {
  const s = app.data.step;
  if (s === 'mixed:request') return `<div class="pane-inner">${requestBlock(app, 'fern', true)}</div>`;
  if (s === 'mixed:sort') return sortPane(app);
  return shelfPane(app);
}

function lensHTML(app, id) {
  if (!id) return '';
  const b = app.books[id];
  const sId = app.activeSetId();
  const isAudit = sId === 'audit' || sId === 'dewey3';
  return `<div class="lens ${app.data.settings.magnifier ? 'big' : ''}" aria-hidden="true">
    <div class="lens-label">${labelHTML(b.callNumber)}</div>
    <div class="lens-meta"><div class="title">${esc(b.title)}</div><div>by ${esc(b.author)}</div><div style="font-size:.88rem">Holding this book. Choose a gap${!isAudit ? ', or send it back to the cart' : ''}. Esc puts it down.</div></div>
  </div>`;
}

function shelfPane(app) {
  const setId = app.activeSetId();
  const set = SETS[setId];
  const shelf = app.data.shelves[setId];
  const locked = Boolean(app.data.ledger.sets[setId]);
  const held = app.ui.held;
  const audit = setId === 'audit' || setId === 'dewey3';
  const isDewey = setId.startsWith('dewey');
  const anchors = new Set(liveAnchors(shelf));
  const books = app.books;
  const coach = coachHTML(app, setId);

  // cart
  const cart = audit ? '' : `<div>
    <div class="cart-label">${icon('book')}Return cart <span style="font-weight:500">(${shelf.cart.length} left)</span></div>
    <div class="cart" role="group" aria-label="Return cart">${shelf.cart.length ? shelf.cart.map((id) => spineHTML(books[id], { act: 'pick', pressed: held === id, key: `pick:${id}`, extraClass: tutorialPulse(app, id) })).join('') : '<span class="cart-empty">Cart empty. Use Check Shelf.</span>'}</div>
  </div>`;

  // shelf with gaps when holding
  const base = held ? orderWithout(shelf, held) : shelf.order;
  const parts = [];
  const sign = esc(set.shelfName || (audit ? 'Audit shelf' : 'Shelf'));
  base.forEach((id, i) => {
    if (held && !locked) parts.push(gapHTML(app, base, i));
    const b = books[id];
    const isAnchor = anchors.has(id);
    const interactive = !locked && (audit || !isAnchor);
    const placedOk = !audit && shelf.eligible.includes(id) && app.data.ledger.echoes[id];
    const cls = [
      app.ui.highlight.includes(id) ? 'neighbor-hint' : '',
      app.ui.problem === id ? 'problem' : '',
      app.ui.justPlaced === id ? 'just-placed' : '',
    ].filter(Boolean).join(' ');
    parts.push(spineHTML(b, { act: 'pick', pressed: held === id, interactive, extraClass: cls, mark: placedOk ? 'ok' : null, key: `pick:${id}`, label: `${bookAria(b)}${isAnchor && !audit ? '. Already shelved.' : ''}${placedOk ? '. Echo sent.' : ''}` }));
  });
  if (held && !locked) parts.push(gapHTML(app, base, base.length));

  const quiz = app.ui.quiz ? quizHTML(app.ui.quiz) : '';
  const lantern = setId === 'fiction' && app.data.flags.lantern === 'open' ? requestBlock(app, 'lantern', false) : '';
  const placedAll = audit || shelf.cart.length === 0;
  const orderHint = audit ? 'Read left to right, top shelf first' : isDewey ? 'Left to right, lowest to highest' : 'Left to right, A to Z';
  return `<div class="pane-inner">
    <h2 class="section-title" tabindex="-1">${esc(set.wing ? `${set.wing}: ${set.title}` : set.title)}</h2>
    ${coach}
    ${quiz}
    ${lantern}
    ${cart}
    ${lensHTML(app, held)}
    <div class="bookcase ${locked ? 'locked' : ''}">
      <div class="bookcase-head"><span class="shelf-sign">${sign}</span><span style="font-size:.9rem">${orderHint}</span></div>
      <div class="shelf-row" role="group" aria-label="${sign} shelf, ${base.length} books">${parts.join('')}</div>
    </div>
    ${feedbackHTML(app.ui.feedback)}
    <div class="actions">
      ${held && !audit ? `<button class="btn btn-small" data-act="unshelve" data-key="unshelve">${icon('undo')}Back to cart</button>` : ''}
      ${!audit ? `<button class="btn btn-small" data-act="hint" data-key="hint">${icon('hint')}Hint</button>` : '<span style="font-size:.9rem">No hints on an audit.</span>'}
      <span class="spacer"></span>
      <button class="btn btn-primary" data-act="check-shelf" data-key="check-shelf" ${!placedAll || app.ui.quiz ? 'aria-disabled="true"' : ''}>${icon('check')}Check Shelf</button>
    </div>
  </div>`;
}

function tutorialPulse(app, id) {
  return app.data.step === 'fiction' && id === SETS.fiction.tutorialBook && !app.data.flags.coachPicked ? 'neighbor-hint' : '';
}

function gapHTML(app, base, i) {
  const L = base[i - 1] ? formatCallNumber(app.books[base[i - 1]].callNumber) : 'the start of the shelf';
  const R = base[i] ? formatCallNumber(app.books[base[i]].callNumber) : 'the end of the shelf';
  // Tutorial: point at the right gap for the first book only.
  let cls = '';
  if (app.data.step === 'fiction' && app.ui.held === SETS.fiction.tutorialBook && !app.data.flags.coachPlaced) {
    if (base[i - 1] === 'f-rey' && base[i] === 'f-rob') cls = ' style="outline:4px solid var(--forest);outline-offset:2px"';
  }
  return `<button type="button" class="gap" data-act="place" data-gap="${i}" data-key="gap:${i}" aria-label="Place between ${esc(L)} and ${esc(R)}"${cls}>${icon('arrowR')}</button>`;
}

function coachHTML(app, setId) {
  const f = app.data.flags;
  if (setId === 'fiction') {
    if (!f.coachPicked) return `<div class="coach">${icon('info')}<div><b>Start here.</b> Pick up <b>FIC / RIV</b> from the cart. ${esc(VALE_CARDS.firstBook)}</div></div>`;
    if (!f.coachPlaced) return `<div class="coach">${icon('info')}<div>RIV starts with R, like REY and ROB. Compare the <b>second</b> letter: I comes after E and before O. Choose the outlined gap between <b>FIC / REY</b> and <b>FIC / ROB</b>.</div></div>`;
    return '';
  }
  if (setId === 'fiction2') return `<div class="vale-card"><b>Mrs. Vale:</b> ${esc(VALE_CARDS.nearMatch)}</div>`;
  if (setId === 'audit' || setId === 'dewey3') return `<div class="vale-card"><b>Mrs. Vale:</b> ${esc(VALE_CARDS.audit)}</div>`;
  if (setId === 'dewey1') return `<div class="vale-card"><b>Mrs. Vale:</b> ${esc(VALE_CARDS.deweyWhole)}</div>`;
  if (setId === 'dewey2') return `<div class="vale-card"><b>Mrs. Vale:</b> ${esc(VALE_CARDS.deweyDecimal)}</div>`;
  return '';
}

function quizHTML(q) {
  return `<div class="coach" role="group" aria-labelledby="quiz-q" style="flex-direction:column">
    <div id="quiz-q"><b>${q.kind === 'tutorial' ? 'Quick check:' : 'Explain it:'}</b> ${esc(q.prompt)}</div>
    <div class="btn-row" style="flex-direction:column;align-items:stretch">${q.options.map((o) => `<button class="btn btn-small" data-act="quiz" data-id="${esc(o.id)}" data-key="quiz:${esc(o.id)}" ${q.wrong === o.id ? 'aria-disabled="true"' : ''} style="justify-content:flex-start;text-align:left">${q.wrong === o.id ? icon('cross') : ''}${esc(o.text)}</button>`).join('')}</div>
  </div>`;
}

function requestBlock(app, reqId, standalone) {
  const r = REQUESTS[reqId];
  return `<div class="coach" role="group" aria-labelledby="req-${reqId}" style="flex-direction:column;gap:8px">
    ${standalone ? `<h2 class="section-title" tabindex="-1">A request at the desk</h2>` : ''}
    <div id="req-${reqId}"><b>${esc(r.from)}:</b> \u201c${esc(r.ask)}\u201d</div>
    <div style="font-size:.92rem">${icon('search')} ${esc(r.hint)} ${standalone ? `<span>${esc(VALE_CARDS.request)}</span>` : ''}</div>
    <div><button class="btn btn-small" data-act="modal" data-modal="catalog" data-key="req-catalog-${reqId}">${icon('search')}Open the catalog</button></div>
    <div class="btn-row" style="flex-direction:column;align-items:stretch">${r.options.map((o) => `<button class="btn btn-small" data-act="request-answer" data-req="${reqId}" data-id="${o.id}" data-key="req:${reqId}:${o.id}" style="justify-content:flex-start;text-align:left">${esc(o.text)}</button>`).join('')}</div>
    ${standalone ? feedbackHTML(app.ui.feedback) : ''}
  </div>`;
}

function sortPane(app) {
  const held = app.ui.held;
  const placed = app.data.sort.placed;
  const st = app.sortStage();
  const cart = st.cart.filter((id) => !placed[id]);
  const cfg = app.config;
  const binDesc = { fiction: 'FIC', graphic: 'GN', biography: 'BIO', nonfiction: '000\u2013999' };
  const bins = st.bins.map((bin) => {
    const inBin = st.cart.filter((id) => placed[id] === bin);
    return `<div class="bin" role="group" aria-label="${esc(cfg.sectionNames[bin])}">
      <button class="bin-head ${held ? 'target' : ''}" data-act="bin" data-bin="${bin}" data-key="bin:${bin}" ${held && !app.data.sort.locked ? '' : 'disabled'}>${esc(cfg.sectionNames[bin])}<small>${binDesc[bin]}</small></button>
      <div class="bin-books">${inBin.map((id) => spineHTML(BOOKS[id], { act: 'pick-sort', pressed: held === id, key: `pick-sort:${id}`, extraClass: app.ui.highlight.includes(id) ? 'problem' : '', interactive: !app.data.sort.locked })).join('')}</div>
    </div>`;
  }).join('');
  return `<div class="pane-inner">
    <h2 class="section-title" tabindex="-1">The Mixed Cart \u00b7 ${esc(st.label)}</h2>
    <div class="vale-card"><b>Mrs. Vale:</b> ${esc(st.coach)}</div>
    <div class="cart-label">${icon('book')}Mixed cart <span style="font-weight:500">(${cart.length} left)</span></div>
    <div class="cart" role="group" aria-label="Mixed cart">${cart.length ? cart.map((id) => spineHTML(BOOKS[id], { act: 'pick-sort', pressed: held === id, key: `pick-sort:${id}` })).join('') : '<span class="cart-empty">Cart empty. Check the sort.</span>'}</div>
    ${lensHTML(app, held)}
    <div class="bins ${st.bins.length === 3 ? 'bins-3' : ''}">${bins}</div>
    ${feedbackHTML(app.ui.feedback)}
    <div class="actions"><span class="spacer"></span><button class="btn btn-primary" data-act="check-sort" data-key="check-sort" ${cart.length ? 'aria-disabled="true"' : ''}>${icon('check')}Check Sort</button></div>
  </div>`;
}

// ============================================================ workshop
function creatureSVG(app, ws, pieces) {
  const body = BODY_BY_ID[ws.body];
  const shapes = [];
  // Core book (the blueprint's heart)
  shapes.push('<rect x="76" y="92" width="48" height="66" rx="3" fill="#16392F" stroke="#E4B64F" stroke-width="3"/><rect x="84" y="100" width="32" height="10" fill="#E4B64F"/><circle cx="100" cy="134" r="6" fill="#E4B64F"/>');
  if (body) {
    for (const snap of body.snaps) {
      // connector line to core
      shapes.push(`<line x1="100" y1="125" x2="${snap.x}" y2="${snap.y}" stroke="rgba(228,182,79,.45)" stroke-width="3" stroke-dasharray="4 4"/>`);
      const legCls = snap.id === 'legL' ? 'leg-l' : snap.id === 'legR' ? 'leg-r' : '';
      (ws.parts[snap.id] || []).forEach((id, k) => {
        const p = pieces[id];
        if (!p) return;
        const rot = ((ws.rot[id] || 0) + snap.rot) % 180;
        const w = 12 + p.thickness * 6;
        const h = 40;
        const off = k * 10;
        shapes.push(`<g class="${legCls}" transform="translate(${snap.x + off * (rot ? 0 : 1)} ${snap.y - off * (rot ? 1 : 0)}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2" fill="${p.color}" stroke="#FAF1DF" stroke-width="2"/><rect x="${-w / 2 + 3}" y="${h / 2 - 12}" width="${w - 6}" height="8" fill="#FAF1DF" opacity=".85"/></g>`);
      });
    }
    // lamp head glow if head filled
    if ((ws.parts.head || []).length) shapes.push('<circle class="lamp-glow" cx="100" cy="40" r="8" fill="#ffe7a3" opacity=".92"/>');
  }
  return `<svg class="creature ${app.ui.walking ? 'walking' : ''}" viewBox="0 0 200 250" role="img" aria-label="${esc(describeCreature(ws, pieces))}">${shapes.join('')}</svg>`;
}

function describeCreature(ws, pieces) {
  if (!ws.body) return 'An empty bench with the core book from the blueprint.';
  const body = BODY_BY_ID[ws.body];
  const filled = body.snaps.filter((s) => (ws.parts[s.id] || []).length).map((s) => s.label.toLowerCase());
  return `${body.name} frame. ${filled.length ? `Parts on: ${filled.join(', ')}.` : 'No parts attached yet.'}`;
}

function workshopPane(app) {
  const ws = app.data.workshop;
  const pieces = app.pieces();
  const owned = app.ownedEchoes();
  const tray = WS.trayIds(ws, owned);
  const held = app.ui.heldEcho;
  const msgs = {
    'first-echo': VALE_CARDS.firstEcho,
    walk: VALE_CARDS.walk,
    'ready-walk': 'Both legs are on. Try a Test Step.',
    walked: 'It walks. Lopsided, but it walks.',
  };
  const msg = app.ui.wsMsg ? (msgs[app.ui.wsMsg] || app.ui.wsMsg) : null;
  const chooseBody = !ws.body || app.ui.chooseBody;
  const bodyCards = (owned.length || ws.body) && chooseBody ? `<div class="vale-card" style="font-size:.9rem"><b>Mrs. Vale:</b> ${esc(VALE_CARDS.blueprint)}</div><div class="body-choice">${STARTER_BODIES.map((id) => {
    const b = BODY_BY_ID[id];
    return `<button class="body-card" data-act="body" data-body="${id}" data-key="body:${id}" aria-pressed="${ws.body === id}"><h3>${esc(b.name)}</h3><p>${esc(b.rule)}</p><p style="font-size:.82rem;color:#4a4337">Looks never change its strength.</p></button>`;
  }).join('')}</div>` : '';
  const bal = WS.balance(ws, pieces);
  const pos = 50 + Math.max(-40, Math.min(40, (bal.right - bal.left) * 6));
  const snaps = ws.body ? BODY_BY_ID[ws.body].snaps.map((s) => {
    const n = (ws.parts[s.id] || []).length;
    const can = held && WS.canPlace(ws, held, s.id);
    return `<button class="snap ${n ? 'filled' : ''} ${can ? 'target' : ''}" style="left:${(s.x / 200) * 100}%;top:${(s.y / 250) * 100}%" data-act="snap" data-snap="${s.id}" data-key="snap:${s.id}" aria-label="${esc(s.label)} snap point, ${n} of ${WS.MAX_STACK} pieces${can ? '. Place here' : ''}">${n ? '' : '+'}</button>`;
  }).join('') : '';
  return `<div class="pane-inner">
    <div class="ws-head"><h2>Workshop</h2><span class="echo-count ${app.ui.echoPulse ? 'pulse' : ''}" aria-label="${owned.length} echo copies">${owned.length} echo${owned.length === 1 ? '' : 'es'}</span></div>
    ${!owned.length && !ws.body ? '<p class="ws-msg">Correctly shelved books stay on the shelf and send an echo copy here. Wrong placements send nothing.</p>' : ''}
    ${bodyCards}
    ${ws.body ? `<div class="build-tag" style="background:rgba(0,0,0,.4);color:var(--paper)"><b>${esc(BODY_BY_ID[ws.body].name)}:</b> ${esc(BODY_BY_ID[ws.body].short)} <button class="btn btn-ghost btn-small" data-act="change-body" data-key="change-body" style="margin-left:6px">${chooseBody ? 'Done' : 'Change body'}</button></div>` : ''}
    ${ws.body ? `<div class="bench">${creatureSVG(app, ws, pieces)}${snaps}</div>` : ''}
    ${msg ? `<p class="ws-msg" role="status">${esc(msg)}</p>` : ''}
    ${ws.body ? `<div class="btn-row">
      <button class="btn btn-small" data-act="rotate" data-key="rotate" ${held ? '' : 'aria-disabled="true"'}>${icon('rotate')}Rotate</button>
      <button class="btn btn-small" data-act="remove-part" data-key="remove-part" ${held && WS.whereIs(ws, held) ? '' : 'aria-disabled="true"'}>${icon('remove')}Remove</button>
      <button class="btn btn-small" data-act="undo-ws" data-key="undo-ws" ${ws.history.length ? '' : 'aria-disabled="true"'}>${icon('undo')}Undo</button>
      <button class="btn btn-brass btn-small" data-act="test-step" data-key="test-step" ${WS.canWalk(ws) ? '' : 'aria-disabled="true"'}>${icon('walk')}Test step</button>
    </div>
    <div class="balance">${esc(bal.text)}<div class="balance-bar" aria-hidden="true"><span style="left:${pos}%"></span></div></div>` : ''}
    ${owned.length ? `<div><div style="font-weight:700;margin-bottom:4px">Echo tray <span style="font-weight:500;opacity:.9">(${tray.length} waiting)</span></div><div class="tray" role="group" aria-label="Echo tray">${tray.length ? tray.map((id) => `<button class="echo-piece" style="--c:${pieces[id].color}" data-act="pick-echo" data-id="${id}" data-key="echo:${id}" aria-pressed="${held === id}" title="${esc(pieces[id].label)}" aria-label="Echo of ${esc(pieces[id].label)}"><span class="echo-tag" aria-hidden="true">${esc(pieces[id].short)}</span></button>`).join('') : '<span class="tray-empty">All echoes are on the creature.</span>'}</div></div>` : ''}
  </div>`;
}

// ============================================================ rewards
function miniBoard(cells) {
  // cells: 9 entries like '', 'you', 'rival', 'stamp', 'gapt', with optional ' after'
  return `<div class="mini-board" style="grid-template-columns:repeat(3,42px)" aria-hidden="true">${cells.map((c) => `<div class="${c}">${c.includes('you') ? 'You' : c.includes('rival') ? 'D-E' : c.includes('stamp') ? icon('stamp') : ''}</div>`).join('')}</div>`;
}

const EXAMPLES = {
  'plot-twist': [['', 'stamp rival', '', '', 'you', '', '', '', ''], ['', 'stamp you after', '', '', 'rival after', '', '', '', ''], 'Next to Dog-Ear on the stamp? Swap, and you are standing on the stamp.'],
  cliffhanger: [['', 'rival', '', '', 'you', '', '', '', ''], ['', 'rival', '', '', 'you after', '', '', '', ''], 'Its forecast shove never happens.'],
  'bookend-brace': [['', 'rival', '', '', 'you', '', '', '', ''], ['', 'rival', '', '', 'you after', '', '', '', ''], 'The shove lands. You do not move.'],
  'book-shield': [['', '', 'rival', '', 'you', '', '', '', ''], ['', '', 'rival', '', 'you', 'after', '', '', ''], 'A book stands up beside you; the rival must go around.'],
  'quick-turn': [['', '', '', 'you', '', '', '', '', ''], ['', '', 'you after', '', '', '', '', '', ''], 'Two squares in one move, around a corner if needed.'],
  'open-shortcut': [['', '', '', 'gapt', 'you', '', '', '', ''], ['', '', '', 'after', 'you', '', '', '', ''], 'A marked shelf swings open into floor.'],
  'call-slip': [['', 'rival', '', '', '', '', '', '', 'you'], ['rival after', '', '', '', '', '', '', '', 'you'], 'You choose where it walks next.'],
  'catalog-hold': [['', 'stamp', '', '', 'rival', '', '', 'you', ''], ['', 'stamp after', '', '', 'rival', '', '', 'you', ''], 'Reserve the stamp square so it cannot sit there.'],
  'bookmark-pull': [['', 'rival stamp', '', '', '', '', '', 'you', ''], ['', 'stamp', '', '', 'rival after', '', '', 'you', ''], 'Pull it off its post, 1 square toward you.'],
  recall: [['', 'stamp', '', '', '', '', '', 'you', ''], ['', '', '', '', 'stamp after', '', '', 'you', ''], 'Slide a loose stamp 1 square toward you.'],
  mend: [['', '', '', 'gapt', 'you', '', '', '', ''], ['', '', '', 'after', 'you', '', '', '', ''], 'A gap becomes floor for the rest of the duel.'],
  'second-draft': [['', '', '', '', 'you', '', '', '', ''], ['', '', '', '', '', 'you after', '', '', ''], 'Get a spent move back, and step.'],
};

function kitCard(kitId, { act, set, pressed, extra = '' } = {}) {
  const k = KIT_BY_ID[kitId];
  const limit = (m) => (m.limit.uses ? `${m.limit.uses} use per duel` : m.limit.recharge ? `Recharges after ${m.limit.recharge} turn${m.limit.recharge > 1 ? 's' : ''}` : 'Not two turns in a row');
  return `<div class="kit-card">
    <h3>${esc(k.name)} kit</h3>
    <div class="theme">${esc(k.theme)}</div>
    ${k.moves.map((m) => {
      const ex = EXAMPLES[m.id];
      return `<div><b>${esc(m.name)}</b>: ${esc(m.does)}
        ${ex ? `<div class="example">${miniBoard(ex[0])}${icon('arrowR')}${miniBoard(ex[1])}<span>${esc(ex[2])}</span></div>` : ''}
        <table class="move-table"><tr><th>Target</th><td>${esc(m.target)}</td></tr><tr><th>Range</th><td>${m.range ? `${m.range} square${m.range > 1 ? 's' : ''}` : 'Self'}</td></tr><tr><th>Limit</th><td>${limit(m)}</td></tr><tr><th>Counters</th><td>${esc(m.counters)}</td></tr><tr><th>Weak to</th><td>${esc(m.counteredBy)}</td></tr></table>
      </div>`;
    }).join('')}
    ${act ? `<button class="btn ${pressed ? 'btn-brass' : 'btn-primary'}" data-act="${act}" data-kit="${kitId}" ${set ? `data-set="${set}"` : ''} data-key="${act}:${kitId}" aria-pressed="${Boolean(pressed)}">${esc(extra || `Take the ${k.name} kit`)}</button>` : ''}
  </div>`;
}

function rewardView(app, setId) {
  const set = SETS[setId];
  const chosen = app.data.ledger.choices[setId];
  return `<section class="scene" style="background-image:url('${art('workshop-bench')}');align-items:center">
    <div class="panel" style="max-width:1000px">
      <h2 tabindex="-1">Set mastered: ${esc(set.title)}</h2>
      <p>${esc(VALE_CARDS.mastered)}</p>
      <p style="font-size:.95rem">Skill: <b>${esc(set.skill)}</b>. This set gives one choice. Neither kit is a higher tier; each changes a different duel decision.</p>
      ${chosen ? `<p>${icon('check')} You chose ${esc(KIT_BY_ID[chosen].name)}.</p>` : ''}
      <div class="choice-grid">${set.rewardChoices.map((k) => kitCard(k, { act: chosen ? null : 'choose-kit', set: setId })).join('')}</div>
    </div>
  </section>`;
}

// ============================================================ duels
function duelIntroView(app, n) {
  const intro = DUEL_INTRO[n];
  const ws = app.data.workshop;
  const sc = SCENARIOS[intro.scenario];
  return `<section class="scene" style="background-image:url('${art('duel-arena')}');align-items:center">
    <div class="panel" style="max-width:900px">
      <div class="duel-intro-head">
        <img src="${art('scramble-dog-ear')}" alt="Dog-Ear, a lopsided creature of mismatched books with one big eye and loose paper ribbons.">
        <div>
          <h2 tabindex="-1">${esc(intro.title)}</h2>
          <p>${esc(intro.body)}</p>
          <p><b>Board:</b> ${esc(sc.name)}. ${esc(sc.about)}</p>
          <div class="vale-card"><b>Mrs. Vale:</b> ${esc(VALE_CARDS.duel)}</div>
        </div>
      </div>
      <h3 style="margin:14px 0 6px">Your Stacksmith</h3>
      <div class="body-choice">${STARTER_BODIES.map((id) => `<button class="body-card" data-act="body" data-body="${id}" data-key="intro-body:${id}" aria-pressed="${ws.body === id}"><h3>${esc(BODY_BY_ID[id].name)}</h3><p>${esc(BODY_BY_ID[id].rule)}</p></button>`).join('')}</div>
      <p class="kit-snap" style="margin-top:8px">Equipped kit: <b>${esc(KIT_BY_ID[app.data.loadout]?.name || 'none')}</b> (${KIT_BY_ID[app.data.loadout]?.moves.map((m) => esc(m.name)).join(', ') || ''}). Always available: Step, Shove, Wait.</p>
      ${feedbackHTML(app.ui.feedback)}
      <div class="btn-row"><button class="btn btn-primary" data-act="begin-duel" data-n="${n}" data-key="begin-duel">${icon('play')}Begin duel</button></div>
    </div>
  </section>`;
}

const TILE_CLASS = { '#': 't-wall', _: 't-gap', n: 't-narrow', L: 't-ledge', b: 't-barrier', m: 't-marked', '.': '' };
const TILE_NAME = { '#': 'shelf', _: 'gap', n: 'narrow slot', L: 'ledge', b: 'low barrier', m: 'marked shelf', '.': 'floor' };
const TILE_LEGEND = {
  _: ['t-gap', 'Gap (push out / Glider crosses)'],
  '#': ['t-wall', 'Shelf wall'],
  m: ['t-marked', 'Marked shelf (Open Shortcut)'],
  b: ['t-barrier', 'Low barrier (Hopper jumps)'],
  L: ['t-ledge', 'Ledge (Spider climbs)'],
  n: ['t-narrow', 'Narrow slot (Pocket Reader)'],
};
const ARROW_ROT = { N: -90, E: 0, S: 90, W: 180 };

function boardLegend(s) {
  const present = new Set();
  for (const row of s.rows) for (const ch of row) if (TILE_LEGEND[ch]) present.add(ch);
  if (!present.size) return '';
  return `<div class="board-legend" aria-label="Board tiles">${[...present].map((ch) => `<span class="legend-item"><i class="legend-swatch ${TILE_LEGEND[ch][0]}" aria-hidden="true"></i>${esc(TILE_LEGEND[ch][1])}</span>`).join('')}</div>`;
}

function duelView(app) {
  const d = app.ui.duel;
  if (!d) return titleView(app);
  const s = d.state;
  const opts = listOptions(s);
  const groupOpts = d.group ? opts.filter((o) => o.group === d.group) : [];
  const selected = d.option !== null && d.option !== undefined ? groupOpts[d.option] : null;
  const fc = describeIntent(s);
  const fcTiles = fc?.tiles || [];
  const optTiles = groupOpts.flatMap((o) => o.tiles);
  const has = (list, x, y) => list.some((t) => t.x === x && t.y === y);
  const cells = [];
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      const t = tileAt(s, x, y);
      const you = s.player.x === x && s.player.y === y;
      const riv = s.rival.x === x && s.rival.y === y;
      const stamp = s.stamp.x === x && s.stamp.y === y;
      const isOpt = has(optTiles, x, y);
      const isSel = selected && has(selected.tiles, x, y);
      const cls = ['cell', TILE_CLASS[t], has(fcTiles, x, y) ? 'forecast' : '', isOpt ? 'option' : '', isSel ? 'selected' : '', has(s.shields, x, y) ? 'shielded' : '', has(s.reserved, x, y) ? 'reserved' : ''].join(' ');
      const content = `${you ? `<img class="token you" src="${art('stacksmith')}" alt="">` : ''}${riv ? `<img class="token rival" src="${art('scramble-dog-ear')}" alt="">` : ''}${stamp ? `<span class="token-stamp ${you || riv ? '' : 'alone'}">${icon('stamp')}</span>` : ''}${fc?.dir && has(fcTiles, x, y) && fc.kind === 'shove' && !(fc.from && fc.from.x === x && fc.from.y === y) ? `<span class="arrow" style="transform:rotate(${ARROW_ROT[fc.dir]}deg)">${icon('arrowR')}</span>` : ''}`;
      const label = `${tileName(x, y)}, ${TILE_NAME[t]}${you ? ', your Stacksmith' : ''}${riv ? ', Dog-Ear' : ''}${stamp ? ', return stamp' : ''}${has(fcTiles, x, y) ? ', in the forecast' : ''}`;
      cells.push(isOpt && s.status === 'playing'
        ? `<button class="${cls}" data-act="duel-cell" data-x="${x}" data-y="${y}" data-key="cell:${x}:${y}" aria-label="${esc(label)}. Choose"><span class="coord" aria-hidden="true">${tileName(x, y)}</span>${content}</button>`
        : `<div class="${cls}" role="img" aria-label="${esc(label)}"><span class="coord" aria-hidden="true">${tileName(x, y)}</span>${content}</div>`);
    }
  }
  const groups = [];
  const seen = new Set(opts.map((o) => o.group));
  const addG = (g, label, avail = seen.has(g), status = '') => groups.push(`<button class="btn btn-small" data-act="duel-group" data-group="${g}" data-key="group:${g}" aria-pressed="${d.group === g}" ${avail ? '' : 'aria-disabled="true"'}>${esc(label)}${status ? ` <span style="font-weight:400;font-size:.82rem">(${esc(status)})</span>` : ''}</button>`);
  addG('step', 'Step');
  addG('shove', 'Shove', seen.has('shove'), seen.has('shove') ? '' : 'not adjacent');
  if (BODY_BY_ID[s.body].rules.reachStamp) addG('reach', 'Reach', seen.has('reach'));
  for (const m of moveSummary(s)) addG(m.id, m.name, seen.has(m.id), m.ready ? (seen.has(m.id) ? '' : 'no target') : m.status);
  addG('wait', 'Wait');

  let outcome = '';
  if (s.status === 'won') {
    outcome = `<div class="panel outcome" style="box-shadow:none">
      <img src="${art('stacksmith')}" alt="">
      <h2 tabindex="-1">${s.reason === 'stamp' ? 'You took the return stamp!' : 'Dog-Ear is off the rug!'}</h2>
      <p>${d.lab ? 'Try another build or board.' : 'The Scramble tumbles apart into loose pages, harmlessly.'}</p>
      <div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="duel-done" data-key="duel-done" data-autofocus>${d.lab ? 'Back to title' : 'Continue'}${icon('arrowR')}</button>${d.lab ? '<button class="btn" data-act="duel-retry" data-key="duel-retry">Play again</button>' : ''}</div>
    </div>`;
  } else if (s.status === 'lost') {
    outcome = `<div class="panel outcome" style="box-shadow:none">
      <h2 tabindex="-1">Your Stacksmith slid off the rug</h2>
      <p>No harm done: it just needs a hand back up. Look at the forecast before each move. Your shelving progress is safe.</p>
      <div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="duel-retry" data-key="duel-retry" data-autofocus>${icon('undo')}Retry the duel</button></div>
    </div>`;
  }
  const lab = d.lab ? labControls(app) : '';
  return `<div class="duel">
    <div class="arena"><div class="arena-inner"><div class="board" style="grid-template-columns:repeat(${s.w},1fr)" role="group" aria-label="Duel board, ${s.w} by ${s.h}. Row 1 is the far side.">${cells.join('')}</div>${boardLegend(s)}</div></div>
    <div class="duel-panel">
      ${lab}
      <h2 class="section-title" tabindex="-1">${d.lab ? 'Duel Lab' : esc(DUEL_INTRO[d.n].title)}</h2>
      <div class="build-tag"><b>${esc(BODY_BY_ID[s.body].name)}</b>: ${esc(BODY_BY_ID[s.body].short)} <b>Kit:</b> ${esc(KIT_BY_ID[s.kit]?.name || 'none')}. Turn ${s.turn}.</div>
      ${outcome}
      ${s.status === 'playing' ? `
        <div class="forecast-box" role="status"><h3>${icon('warn')}Forecast</h3><p>${esc(fc.text)}</p></div>
        <div><div style="font-weight:700;margin-bottom:4px">1. Choose an action</div><div class="action-tabs">${groups.join('')}</div></div>
        ${d.group ? `<div><div style="font-weight:700;margin-bottom:4px">2. Choose a target (or tap a green square)</div><div class="option-list">${groupOpts.map((o, i) => `<button class="btn btn-small" data-act="duel-option" data-i="${i}" data-key="opt:${d.group}:${i}" aria-pressed="${d.option === i}">${esc(o.label)}</button>`).join('') || '<p>No targets right now.</p>'}</div></div>` : ''}
        ${d.preview ? `<div class="preview" role="status"><h3>3. Preview: ${esc(d.preview.label)}</h3><ul>${d.preview.events.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>${d.preview.status === 'won' ? `<p><b>${icon('check')} This wins the duel.</b></p>` : d.preview.status === 'lost' ? `<p style="color:var(--error)"><b>${icon('warn')} You would be pushed out.</b></p>` : ''}<div class="btn-row" style="margin-top:6px"><button class="btn btn-primary" data-act="duel-confirm" data-key="duel-confirm">${icon('check')}Commit move</button></div></div>` : ''}
      ` : ''}
      ${d.log.length ? `<div class="log"><b>What happened</b><ul>${d.log.slice(0, 6).map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </div>`;
}

function labControls(app) {
  const L = app.ui.lab;
  const sel = (name, items, val) => `<label class="field" style="margin:0"><span>${name[0].toUpperCase() + name.slice(1)}</span><select data-input="lab" name="${name}" data-key="lab-${name}">${items.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<div class="lab-grid">
    ${sel('body', BODIES.map((b) => [b.id, b.name]), L.body)}
    ${sel('kit', KITS.map((k) => [k.id, k.name]), L.kit)}
    ${sel('scenario', Object.values(SCENARIOS).map((s) => [s.id, `${s.name} (${s.kind})`]), L.scenario)}
    ${sel('script', [['v1', 'Dog-Ear'], ['v2', 'Dog-Ear, Rebound']], L.script)}
  </div><p style="font-size:.88rem;margin:0">${BODIES.length} bodies x ${KITS.length} kits = ${BODIES.length * KITS.length} builds, all playable here on 3 boards.</p>`;
}

// ============================================================ endings & loadout
function floorPlan() {
  return `<svg class="floorplan" viewBox="0 0 520 220" role="img" aria-label="Floor plan: the Fiction Wing on the left (Return Cart restored, Near-Matches and Audit still tangled) and the Dewey Decimal Wing on the right (000 to 999 and decimal shelves tangled).">
    <rect x="16" y="20" width="236" height="180" rx="6" fill="#d7ead9" stroke="#242019" stroke-width="3"/>
    <rect x="268" y="20" width="236" height="180" rx="6" fill="#f1e4c8" stroke="#242019" stroke-width="3"/>
    <path d="M40 58h188" stroke="#176447" stroke-width="5"/>
    <path d="M40 90h188M40 122h188" stroke="#9C2B31" stroke-width="3" stroke-dasharray="6 6"/>
    <path d="M292 58h188M292 90h188M292 122h188" stroke="#9C2B31" stroke-width="3" stroke-dasharray="6 6"/>
    <text x="134" y="168" text-anchor="middle" font-family="Lexend, sans-serif" font-size="17" font-weight="700" fill="#16392F">Fiction Wing</text>
    <text x="134" y="190" text-anchor="middle" font-family="Lexend, sans-serif" font-size="13" fill="#242019">Level 1 done · Near-Matches next</text>
    <text x="386" y="168" text-anchor="middle" font-family="Lexend, sans-serif" font-size="17" font-weight="700" fill="#242019">Dewey Decimal Wing</text>
    <text x="386" y="190" text-anchor="middle" font-family="Lexend, sans-serif" font-size="13" fill="#9C2B31">000–999 &amp; decimals tangled</text>
  </svg>`;
}

function end1View(app) {
  const e = ENDINGS.chapter1;
  return `<section class="scene" style="background-image:url('${art('library-room')}');align-items:center">
    <div class="panel"><h2 tabindex="-1">${esc(e.title)}</h2><p>${esc(e.body)}</p>${floorPlan()}
      <p style="font-size:.95rem">${icon('check')} Chapter complete and saved on this device. You can stop here, or keep going.</p>
      <div class="btn-row"><button class="btn btn-primary" data-act="after-end1" data-key="after-end1">${esc(e.action)}${icon('arrowR')}</button><button class="btn" data-act="title" data-key="to-title">Stop for now</button></div>
    </div></section>`;
}

function end2View(app) {
  const e = ENDINGS.chapter2;
  const st = app.data.stats;
  return `<section class="scene" style="background-image:url('${art('library-room')}');align-items:center">
    <div class="panel"><h2 tabindex="-1">${esc(e.title)}</h2><p>${esc(e.body)}</p>
      <p style="font-size:1.2rem;font-family:var(--display);color:var(--forest)">${esc(e.patron)}</p>
      <p>${esc(e.after)}</p>
      <p style="font-size:.92rem">Mission complete. Section choices: ${st.section.right} right, ${st.section.wrong} to fix. Shelf placements: ${st.order.right} right, ${st.order.wrong} to fix.</p>
      <div class="btn-row"><button class="btn btn-primary" data-act="lab" data-key="lab">Open the Duel Lab</button><button class="btn" data-act="title" data-key="to-title">Title screen</button></div>
    </div></section>`;
}

function loadoutView(app) {
  return `<section class="scene" style="background-image:url('${art('workshop-bench')}');align-items:center">
    <div class="panel" style="max-width:1100px">
      <h2 tabindex="-1">Loadout: one kit slot</h2>
      <p>${esc(VALE_CARDS.loadout)}</p>
      <div class="choice-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${app.data.kits.map((k) => kitCard(k, { act: 'loadout', pressed: app.data.loadout === k, extra: app.data.loadout === k ? 'Equipped' : 'Equip this kit' })).join('')}</div>
      <div class="btn-row" style="margin-top:12px"><button class="btn btn-primary" data-act="to-duel2" data-key="to-duel2">Face Dog-Ear again${icon('arrowR')}</button></div>
    </div></section>`;
}

// ============================================================ print fallback
function printView(app) {
  const ids = [...SETS.fiction.anchors, ...SETS.fiction.cart];
  const labels = ids.map((id) => BOOKS[id]).sort(() => 0).map((b) => `<div style="border:2px solid #242019;width:1.3in;height:1.1in;display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 26px Lexend, sans-serif;line-height:1.1;margin:4px">${parseCallNumber(b.callNumber).map((l) => `<span>${esc(l)}</span>`).join('')}</div>`).join('');
  return `<div style="background:#fff;color:#000;padding:24px;min-height:100vh">
    <div class="no-print btn-row" style="margin-bottom:12px"><button class="btn btn-primary" onclick="window.print()">${icon('print')}Print</button><button class="btn" data-act="title" data-key="print-back">Back</button></div>
    <h2 style="font-family:var(--display)">Physical shelf activity (90 seconds)</h2>
    <ol><li>Cut out the spine labels. Shuffle them.</li><li>In pairs, line them up left to right as they would sit on a fiction shelf.</li><li>Check: read each label top to bottom. FIC, then the author label letter by letter.</li><li>Explain one placement out loud using its two neighbors.</li></ol>
    <div style="display:flex;flex-wrap:wrap">${labels}</div>
  </div>`;
}

// ============================================================ modals
function modalView(app) {
  const m = app.ui.modal;
  let body = '';
  let title = '';
  if (m === 'catalog') { title = 'Library Catalog'; body = catalogModal(app); }
  if (m === 'settings') { title = 'Settings'; body = settingsModal(app); }
  if (m === 'teacher') { title = 'Teacher tools'; body = teacherModal(app); }
  return `<div class="modal-backdrop" data-modal-root>
    <div class="modal on-paper" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head"><h2 id="modal-title" tabindex="-1">${esc(title)}</h2><button class="btn btn-small" data-act="close-modal" data-key="close-modal" aria-label="Close">${icon('close')}Close</button></div>
      ${body}
    </div>
  </div>`;
}

function catalogModal(app) {
  const recs = searchCatalog(app.catalog(), app.ui.query, app.ui.field);
  const card = app.data.settings.cardView;
  return `<div class="field"><label for="cat-q">Search by title or author</label><input id="cat-q" type="search" data-input="query" data-key="cat-q" data-autofocus value="${esc(app.ui.query)}" autocomplete="off" placeholder="Try: owls, or Nasser"></div>
    <div class="radio-row" role="radiogroup" aria-label="Search in">${[['any', 'Title or author'], ['title', 'Title'], ['author', 'Author']].map(([v, t]) => `<label><input type="radio" name="field" value="${v}" data-input="field" data-key="field-${v}" ${app.ui.field === v ? 'checked' : ''}>${t}</label>`).join('')}</div>
    <p style="font-size:.9rem" aria-live="polite">${app.ui.query ? `${recs.length} record${recs.length === 1 ? '' : 's'} found.` : 'Type to search. Records show the exact printed call number.'}</p>
    ${recs.slice(0, 12).map((r) => `<dl class="record ${card ? 'cardview' : ''}">
      <dt>Title</dt><dd>${esc(r.title)}${r.copy ? ` (copy ${r.copy})` : ''}</dd>
      <dt>Author</dt><dd>${esc(r.author)}</dd>
      <dt>Call number</dt><dd><b style="font-size:1.1rem">${esc(formatCallNumber(r.callNumber))}</b></dd>
      <dt>Section</dt><dd>${esc(app.config.sectionNames[sectionOf(r.callNumber, app.config)] || 'Unknown')}</dd>
      <dt>Shelf range</dt><dd>${esc(r.shelfRange || '\u2014')}</dd>
      <dt>Availability</dt><dd>${availHTML(r.availability)}</dd>
    </dl>`).join('')}`;
}

function settingsModal(app) {
  const s = app.data.settings;
  const chk = (name, label, help) => `<label class="check"><input type="checkbox" name="${name}" data-input="setting" data-key="set-${name}" ${s[name] ? 'checked' : ''}>${esc(label)}</label>${help ? `<p style="margin:0 0 8px 30px;font-size:.88rem">${esc(help)}</p>` : ''}`;
  return `${chk('sound', 'Sound effects', 'Off by default. Everything is also shown as text.')}
    ${chk('reduceMotion', 'Reduce motion', 'Turns off echo travel and walking animations.')}
    ${chk('magnifier', 'Large label lens', 'Shows the held book\u2019s spine label extra large.')}
    ${chk('cardView', 'Card catalog view', 'Shows catalog records as old-style index cards.')}
    <p style="font-size:.9rem">Keyboard: Tab to move, Enter or Space to pick up and place, Esc to put down.</p>
    <div class="btn-row"><button class="btn" data-act="modal" data-modal="teacher" data-key="settings-teacher">${icon('key')}Teacher tools</button></div>`;
}

function teacherModal(app) {
  const t = app.ui.teacherTab;
  const tabs = [['settings', 'Shelving rules'], ['csv', 'Your catalog (CSV)'], ['progress', 'Progress'], ['print', 'Printable'], ['lab', 'Duel Lab']];
  let body = '';
  const cfg = app.config;
  if (t === 'settings') {
    const extra = app.data.teacher.extraPrefixes || {};
    body = `<p>Rules vary by library. Ask your media specialist to confirm these before adding real labels.</p>
      <table class="data-table"><tr><th>Prefix</th><th>Section</th><th></th></tr>
      ${Object.entries(cfg.sections).map(([p, sec]) => `<tr><td><b>${esc(p)}</b></td><td>${esc(cfg.sectionNames[sec])}</td><td>${extra[p] ? `<button class="btn btn-small" data-act="remove-prefix" data-p="${esc(p)}" data-key="rm-${esc(p)}">Remove</button>` : 'built in'}</td></tr>`).join('')}
      <tr><td><b>000\u2013999</b></td><td>${esc(cfg.sectionNames[cfg.numericSection])}</td><td>built in (decimals compared digit by digit)</td></tr></table>
      <div class="btn-row" style="margin:8px 0"><label class="field" style="margin:0"><span>New prefix</span><input type="text" data-input="newprefix" data-key="newprefix" maxlength="5" value="${esc(app.ui.newPrefix || '')}"></label>
      <label class="field" style="margin:0"><span>Maps to</span><select data-input="newprefixsec" data-key="newprefixsec">${Object.entries(cfg.sectionNames).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <button class="btn" data-act="add-prefix" data-key="add-prefix">Add</button></div>
      <fieldset style="border:2px solid var(--forest);border-radius:8px"><legend>Identical call numbers</legend><div class="radio-row">
        <label><input type="radio" name="tb" value="none" data-input="tiebreak" ${app.data.teacher.tieBreak === 'none' ? 'checked' : ''}>Either order is fine (default)</label>
        <label><input type="radio" name="tb" value="title" data-input="tiebreak" ${app.data.teacher.tieBreak === 'title' ? 'checked' : ''}>Break ties by title (ignoring A, An, The)</label></div></fieldset>
      <fieldset style="border:2px solid var(--forest);border-radius:8px;margin-top:8px"><legend>Fiction Wing audit source</legend><div class="radio-row">
        <label><input type="radio" name="as" value="fiction" data-input="auditsrc" ${app.data.teacher.auditSource === 'fiction' ? 'checked' : ''}>Sample fiction (default)</label>
        <label><input type="radio" name="as" value="dewey" data-input="auditsrc" ${app.data.teacher.auditSource === 'dewey' ? 'checked' : ''}>Extra Dewey 500s practice</label>
        <label><input type="radio" name="as" value="custom" data-input="auditsrc" ${app.data.teacher.auditSource === 'custom' ? 'checked' : ''} ${app.data.teacher.customRecords?.length >= 8 ? '' : 'disabled'}>Your imported catalog (8+ records)</label></div></fieldset>`;
  } else if (t === 'csv') {
    const c = app.ui.csv;
    body = `<p>Add your own records for a custom shelf audit. Nothing leaves this device. Do not include student or patron information.</p>
      <div class="btn-row"><button class="btn btn-small" data-act="csv-template" data-key="csv-template">${icon('download')}Download template</button>
      <label class="btn btn-small">${icon('upload')}Choose a CSV file<input type="file" accept=".csv,text/csv" data-input="csvfile" class="sr-only"></label></div>
      <div class="field" style="margin-top:8px"><label for="csv-text">Or paste CSV text</label><textarea id="csv-text" data-input="csv" data-key="csv-text">${esc(app.ui.csvText || '')}</textarea></div>
      <div class="btn-row"><button class="btn" data-act="csv-preview" data-key="csv-preview">Preview and check</button>${c?.records?.length ? `<button class="btn btn-primary" data-act="csv-use" data-key="csv-use">Use ${c.records.length} valid records</button>` : ''}</div>
      ${app.ui.csvSaved ? `<p>${icon('check')} Saved. The shelf audit will use your records.</p>` : ''}
      ${c ? `<h3>Preview</h3>${c.errors.length ? `<ul class="err-list">${c.errors.map((e) => `<li>Row ${e.row}: ${esc(e.message)}</li>`).join('')}</ul>` : '<p>No errors.</p>'}
      ${c.warnings.length ? `<ul class="warn-list">${c.warnings.map((e) => `<li>Row ${e.row}: ${esc(e.message)}</li>`).join('')}</ul>` : ''}
      ${c.records.length ? `<table class="data-table"><tr><th>Title</th><th>Author</th><th>Call number</th><th>Shelf range</th><th>Availability</th></tr>${c.records.slice(0, 20).map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.author)}</td><td>${esc(formatCallNumber(r.callNumber))}</td><td>${esc(r.shelfRange)}</td><td>${esc(r.availability)}</td></tr>`).join('')}</table>` : ''}` : ''}`;
  } else if (t === 'progress') {
    const st = app.data.stats;
    const ledger = app.data.ledger;
    const mastered = Object.keys(ledger.sets).map((id) => SETS[id]?.title || id).join(', ');
    body = `<p>This session, on this device only. Nothing is sent anywhere.</p>
      <table class="data-table"><tr><th>Skill</th><th>Right</th><th>To fix</th></tr>
      <tr><td>Section choices (which section)</td><td>${st.section.right}</td><td>${st.section.wrong}</td></tr>
      <tr><td>Order choices (where in the section)</td><td>${st.order.right}</td><td>${st.order.wrong}</td></tr>
      <tr><td>Catalog lookups</td><td>${st.lookups.right}</td><td>${st.lookups.wrong}</td></tr>
      <tr><td>Explanations</td><td>${st.explain.right}</td><td>${st.explain.wrong}</td></tr>
      <tr><td>Hints used</td><td colspan="2">${st.hints}</td></tr>
      <tr><td>Sets mastered</td><td colspan="2">${esc(mastered || 'none yet')}</td></tr></table>
      <div class="btn-row" style="margin-top:10px"><button class="btn" data-act="export" data-key="export">${icon('download')}Export progress file</button>
      <label class="btn">${icon('upload')}Import progress file<input type="file" accept=".json,application/json" data-input="savefile" class="sr-only"></label>
      <button class="btn" data-act="reset" data-key="reset" style="border-color:var(--error);color:var(--error)">${icon('remove')}Erase progress</button></div>`;
  } else if (t === 'print') {
    body = `<p>A 90-second paper version: cut-out spine labels for pairs to order and explain. Works with no devices.</p><button class="btn btn-primary" data-act="print" data-key="print">${icon('print')}Open printable labels</button>`;
  } else if (t === 'lab') {
    body = `<p>Try any of the ${BODIES.length * KITS.length} body and kit pairings on the three test boards. Students meet two bodies and up to three kits in the mission; this is for exploring and testing.</p><button class="btn btn-primary" data-act="lab" data-key="lab-open">Open the Duel Lab</button>`;
  }
  return `<div class="teacher-tabs" role="tablist">${tabs.map(([id, label]) => `<button class="btn btn-small" role="tab" aria-selected="${t === id}" data-act="teacher-tab" data-tab="${id}" data-key="ttab-${id}">${esc(label)}</button>`).join('')}</div>${body}`;
}
