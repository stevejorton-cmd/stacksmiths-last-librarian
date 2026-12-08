// All views. Every instructional word is live HTML text.

import { BOOKS, SETS, REQUESTS, requestForTrack } from '../data/books.js';
import {
  FRAMES, CORES, ATTACKS, DEFENSES, TRIMS, FRAME_BY_ID, CORE_BY_ID, ATTACK_BY_ID, DEFENSE_BY_ID, TRIM_BY_ID, CHAOS_KINDS, typeName, styleName,
} from '../data/automaton.js';
import { INTRO, BEATS, beatText, NOTEBOOK, FIGHT_TEXT, fightText, ENDING, NIGHT } from '../data/story.js';
import { formatCallNumber, parseCallNumber, sectionOf } from '../logic/callnumber.js';
import { orderWithout, liveAnchors, isPlacementCorrect } from '../logic/shelf.js';
import { searchCatalog } from '../logic/catalog.js';
import { ROUNDS, ROUND_ORDER, PART_NAMES, ALL_PARTS, roundSetId, nextSlot, partsBuilt, isBookCredited, totalBooksBuilt, botSerial } from '../logic/build.js';
import { FIGHTS, attackDamage, attackTip, defenseEffect, legalActions, chargeNeed } from '../logic/fight.js';
import { esc, spineHTML, labelHTML, availHTML, feedbackHTML, bookAria } from './html.js';
import { icon } from './icons.js';
import { renderBot, framePreview, coreGlyph, moveGlyph, shortLabel } from './botsvg.js';
import { renderFoe } from './foesvg.js';
import { BEAT_BACKDROP } from './app.js';
import { canSpeak } from './speech.js';
import { combatKineticProfile, duelFaceScaleFor, STANCE_POOL } from './fx.js';

const ART = (globalThis.__STACKSMITHS_ART__ || {});
export const art = (name) => ART[name] || `assets/art/${name}.webp`;

const aOrAn = (word) => (/^(hour|honest|[aeiou])/i.test(word) ? 'an' : 'a');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const trackLabel = (track) => (track === 'nonfiction' ? 'Nonfiction' : 'Fiction');

const ROUND_LABEL = { r1: 'Round 1', r2: 'Round 2', r3: 'Round 3', r4: 'Round 4', r5: 'Round 5', r6: 'Round 6', r7: 'Round 7' };
const PRE_CHAOS = new Set(['title', 'intro:0', 'intro:1', 'round:r1', 'beat:reveal', 'beat:blueprint', 'round:r2', 'round:r3', 'round:r4', 'round:r5', 'beat:wake', 'beat:warning']);
const beforeChaos = (app) => PRE_CHAOS.has(app.data.step);
const beforeReveal = (app) => app.data.step === 'round:r1';
const beforeBlueprint = (app) => app.data.step === 'round:r1' || app.data.step === 'beat:reveal';

// ============================================================ shell
export function renderApp(app) {
  const step = app.data.step;
  let main;
  if (step === 'title') main = titleView(app);
  else if (step.startsWith('intro:')) main = introView(app, Number(step.split(':')[1]));
  else if (step.startsWith('round:') || step.startsWith('beat:') || step === 'lookup') main = splitView(app);
  else if (step.startsWith('ready:')) main = readyView(app, Number(step.split(':')[1]));
  else if (step.startsWith('fight:') || step === 'lab') main = fightView(app);
  else if (step === 'end') main = endView(app);
  else if (step === 'card') main = cardView(app);
  else if (step === 'audit') main = auditView(app);
  else if (step === 'print') main = printView(app);
  else main = titleView(app);
  const night = NIGHT[step]?.tint || 'night';
  const bare = step === 'print' || step === 'card';
  const alarm = step === 'beat:warning';
  return `
    <a class="skip-link no-print" href="#main">Skip to main content</a>
    <div class="app" data-night="${night}" ${alarm ? 'data-alarm="on"' : ''}>
      ${bare ? '' : topbar(app)}
      ${app.ui.notice ? `<div class="notice no-print" role="status">${icon('info')}<span>${esc(app.ui.notice)}</span><button class="btn btn-small" data-act="dismiss-notice" data-key="dismiss-notice">Dismiss</button></div>` : ''}
      <main id="main" class="app-main">${main}</main>
      ${alarm ? '<div class="alarm-wash" aria-hidden="true"></div>' : ''}
    </div>
    ${app.ui.modal ? modalView(app) : ''}`;
}

function objectiveFor(app) {
  const s = app.data.step;
  const r = app.roundId();
  if (r) {
    const round = ROUNDS[r];
    const setId = app.setIdForRound(r);
    const set = SETS[setId];
    if (r === 'r1') {
      const sh = app.data.shelves[setId];
      const placed = sh ? sh.order.filter((id) => isPlacementCorrect(sh, id, app.books, app.config)).length : 0;
      return { text: `<strong>${ROUND_LABEL[r]}: ${esc(set.title)}.</strong> ${esc(set.skill)}.`, count: `${placed} of ${round.count} in order` };
    }
    const done = partsBuilt(app.data.build, r);
    return { text: `<strong>${ROUND_LABEL[r]}: ${esc(set.title)}.</strong> ${esc(set.skill)}.`, count: `${done} of ${round.count} built` };
  }
  if (s === 'lookup') return { text: '<strong>Catalog lookup.</strong> Find where Chaos hid a book.', count: null };
  if (s.startsWith('ready:')) return { text: '<strong>Get ready.</strong> Check your Stacksmith before defending the library.', count: null };
  if (s.startsWith('fight:') || s === 'lab') {
    const f = app.ui.fight;
    if (f?.state.phase === 'repair') return { text: '<strong>Repairs!</strong> Put the scattered books in order to snap parts back on.', count: null };
    return { text: '<strong>Defend the library.</strong> Read the forecast, then pick a move.', count: null };
  }
  if (s === 'audit') {
    const a = app.ui.audit;
    const label = a?.kind === 'dewey' ? 'Dewey 500s' : 'Fiction K\u2013L';
    return { text: '<strong>Bonus Shelf Audit.</strong> Spot the 3 misplaced books and slide them into order.', count: a?.done ? 'Shelf in order!' : label };
  }
  if (s.startsWith('beat:') || s.startsWith('intro:')) return { text: '<strong>One Night in the Library.</strong>', count: null };
  return { text: '', count: null };
}

function topbar(app) {
  const o = objectiveFor(app);
  const snd = app.data.settings.sound;
  const spk = Boolean(app.ui.speaking);
  const s = app.data.step;
  const showCat = s.startsWith('round:') || s === 'lookup' || (app.ui.fight?.state.phase === 'repair');
  const showWing = s !== 'title' && s !== 'lab' && s !== 'audit';
  const time = NIGHT[s]?.time;
  return `<header class="topbar no-print">
    <h1>Stacksmiths</h1>
    ${showWing ? `<span class="wing-pill is-${app.data.track}">${esc(trackLabel(app.data.track))}</span>` : ''}
    <div class="objective">${o.text}</div>
    ${o.count ? `<span class="count-pill">${esc(o.count)}</span>` : ''}
    ${time ? `<span class="clock" aria-label="Time: ${esc(time)}">${clockIcon()}${esc(time)}</span>` : ''}
    ${showCat ? `<button class="btn btn-ghost" data-act="modal" data-modal="catalog" data-key="open-catalog">${icon('search')}<span>Catalog</span></button>` : ''}
    ${canSpeak() ? `<button class="btn btn-ghost" data-act="speak" data-key="speak" aria-pressed="${spk}" aria-label="${spk ? 'Stop reading aloud' : 'Read aloud'}" title="${spk ? 'Stop reading' : 'Read aloud'}">${icon(spk ? 'stop' : 'listen')}</button>` : ''}
    <button class="btn btn-ghost" data-act="toggle-sound" data-key="toggle-sound" aria-pressed="${snd}" aria-label="Sound ${snd ? 'on' : 'off'}" title="Sound ${snd ? 'on' : 'off'}">${icon(snd ? 'soundOn' : 'soundOff')}</button>
    <button class="btn btn-ghost" data-act="modal" data-modal="settings" data-key="open-settings" aria-label="Settings" title="Settings">${icon('gear')}</button>
  </header>`;
}

function clockIcon() {
  return '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
}

// ============================================================ title & intro
function titleView(app) {
  const started = app.data.flags.started;
  const cleared = Boolean(app.data.fights?.[2]?.won);
  const wing = trackLabel(app.data.track);
  const picker = `<p class="wing-prompt">Choose which section to practice tonight:</p>
    <div class="wing-picker" role="group" aria-label="Choose Fiction or Nonfiction">
      <button class="wing-card is-fiction" data-act="start" data-track="fiction" data-key="start-fiction">
        <span class="wing-spine">FIC / A\u2013Z</span>
        <span class="wing-title">Fiction</span>
        <span class="wing-desc">Order story books A to Z by the author\u2019s last name.</span>
      </button>
      <button class="wing-card is-nonfiction" data-act="start" data-track="nonfiction" data-key="start-nonfiction">
        <span class="wing-spine">000\u2013999</span>
        <span class="wing-title">Nonfiction</span>
        <span class="wing-desc">Order fact books from lowest to highest Dewey number.</span>
      </button>
    </div>`;
  const resumeBar = `<div class="resume-box">
    <p class="wing-prompt">Saved session in progress: <b>${esc(wing)}</b></p>
    <div class="btn-row">
      <button class="btn btn-primary" data-act="resume-saved" data-key="resume">${icon('play')}Continue ${esc(wing)}</button>
      <button class="btn" data-act="start-over" data-key="start-over">${icon('rotate')}Switch section / Start over</button>
    </div>
  </div>`;
  return `<section class="scene scene-title" style="background-image:url('${art('library-room')}')">
    <div class="title-screen">
      <div>
        <h2 class="logo" data-autofocus tabindex="-1">Stacksmiths</h2>
        <p class="sub">One Night in the Library</p>
        <div class="panel">
          <p>Put books in call-number order. Start on an empty sorting cart and work up to full library shelves to conjure a guardian made of books.</p>
          ${started ? resumeBar : picker}
          <p class="small">No login. Progress saves on this device only.</p>
          <div class="btn-row">
            ${cleared ? `<button class="btn btn-brass" data-act="start-audit" data-key="title-audit">${icon('sparkle')}Bonus: Shelf Audit</button><button class="btn" data-act="modal" data-modal="guide" data-key="title-guide">${icon('book')}Field Guide</button>` : ''}
            <button class="btn" data-act="modal" data-modal="teacher" data-key="open-teacher">${icon('key')}Teacher tools</button>
            <button class="btn" data-act="modal" data-modal="settings" data-key="open-settings-title">${icon('gear')}Settings</button>
          </div>
        </div>
      </div>
      <img class="hero" src="${art('stacksmith')}" alt="A Stacksmith: an enchanted guardian conjured from antique leather books with glowing lamp eyes.">
    </div>
  </section>`;
}

function introView(app, i) {
  const c = INTRO[i] || INTRO[0];
  return `<section class="scene" style="background-image:url('${art(c.art)}')">
    <div class="panel intro-panel">
      <h2 tabindex="-1">${esc(c.title)}</h2>
      ${c.note ? `<div class="door-note note-drop" role="note"><strong>${esc(c.note.heading)}</strong>${c.note.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
      <div class="${c.photo ? 'desk-row' : ''}">
        ${c.photo ? `<figure class="desk-photo"><img src="${art(c.photo)}" alt="A framed photo of Ms. Vale, an ordinary friendly librarian in a green knit cardigan and round reading glasses, holding an old leather book with a pencil in her bun."><figcaption>On the desk: a photo of Ms. Vale</figcaption></figure>` : ''}
        <div>
          <p>${esc(c.body)}</p>
          ${c.thought ? `<p class="thought">\u201c${esc(c.thought)}\u201d</p>` : ''}
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" data-act="next" data-key="intro-next-${i}" data-autofocus>${esc(c.action)}${icon('arrowR')}</button>
        ${i === 0 ? '<button class="btn" data-act="skip-intro" data-key="skip-intro">Skip story</button>' : ''}
      </div>
    </div>
  </section>`;
}

// ============================================================ split screen
function splitView(app) {
  const s = app.data.step;
  const overlay = app.data.pendingChoice ? choiceOverlay(app) : s.startsWith('beat:') ? beatOverlay(app, s.split(':')[1]) : '';
  return `<div class="split">
    <section class="pane pane-library on-paper" aria-label="Library">
      <div class="pane-content" ${overlay ? 'inert' : ''}>${libraryContent(app)}</div>
      ${overlay}
    </section>
    <section class="pane pane-bench" aria-label="Reading alcove">${benchPane(app)}</section>
  </div>`;
}

function libraryContent(app) {
  const s = app.data.step;
  if (s === 'lookup') return requestPane(app);
  const r = app.roundId() || BEAT_BACKDROP[s];
  const locked = !app.roundId();
  return shelfPane(app, app.setIdForRound(r), { locked, round: r });
}

function botMood(app) {
  if (app.ui.mood) return app.ui.mood;
  const s = app.data.step;
  if (s === 'beat:warning' || s === 'beat:note') return 'alarm';
  if (s === 'beat:wake') return 'wave';
  if (s.startsWith('fight:') || s === 'lab' || s.startsWith('ready:')) return 'awake';
  return app.isAwake() ? 'awake' : 'asleep';
}

function botFor(app, extra = {}) {
  const b = app.data.build;
  return renderBot({
    frame: b.frame, core: b.core, trim: b.trim, attacks: b.attacks, defenses: b.defenses, upgrade: b.upgrade, parts: b.parts, books: app.books,
    mood: botMood(app), arriving: app.ui.arriving.length ? app.ui.arriving[app.ui.arriving.length - 1] : null, snapped: app.ui.snapped, id: 'bench', ...extra,
  });
}

function benchPane(app) {
  const b = app.data.build;
  const r = app.roundId();
  const preReveal = beforeReveal(app);
  const ghost = !preReveal && r && !app.data.pendingChoice ? nextSlot(b, r) : null;
  const built = ALL_PARTS.filter((x) => b.parts[x]).length;
  const totalBooks = totalBooksBuilt(b);
  const tname = b.frame
    ? typeName(b.frame, b.core)
    : beforeBlueprint(app)
      ? (built ? 'Something is gathering\u2026' : 'Quiet and still')
      : (built ? 'A Stacksmith, taking shape' : 'Quiet and still');
  // Several parts can arrive at once (Round 1): hide every arriving slot.
  let svg = botFor(app, { ghost });
  for (const slot of app.ui.arriving.slice(0, -1)) svg = svg.replace(`class="part" data-slot="${slot}"`, `class="part arriving" data-slot="${slot}"`);
  let footNote;
  if (preReveal) {
    footNote = 'Only a round rug, a warm lamp, and a quiet alcove.';
  } else if (r && ROUNDS[r]?.chargeLabel && partsBuilt(b, r) < ROUNDS[r].count - 1) {
    footNote = `${icon('arrowR')}Next correct book charges: <b>${esc(ROUNDS[r].chargeLabel)}</b> (${partsBuilt(b, r)} of ${ROUNDS[r].count})`;
  } else if (ghost) {
    footNote = `${icon('arrowR')}Next correct book conjures: <b>${esc(PART_NAMES[ghost])}</b>`;
  } else if (totalBooks) {
    footNote = `${totalBooks} book${totalBooks === 1 ? '' : 's'} bound in`;
  } else {
    footNote = 'Only a round rug, a warm lamp, and a quiet alcove.';
  }
  return `<div class="bench-wrap">
    <div class="bench-head">
      <h2 class="bench-title">${b.name ? esc(b.name) : 'The reading alcove'}</h2>
      <span class="bench-type">${esc(tname)}</span>
    </div>
    <div class="bench ${built ? '' : 'dark'}">${svg}</div>
    <p class="next-part" aria-live="polite">${footNote}</p>
    ${buildChips(app)}
  </div>`;
}

function buildChips(app) {
  const b = app.data.build;
  const chips = [];
  if (b.frame) chips.push(`<li><b>Form:</b> ${esc(FRAME_BY_ID[b.frame].name)} <span>(${esc(FRAME_BY_ID[b.frame].trait)})</span></li>`);
  if (b.core) chips.push(`<li><b>Core:</b> ${esc(CORE_BY_ID[b.core].name)} <span>(${esc(CORE_BY_ID[b.core].special)})</span></li>`);
  for (const id of b.attacks) chips.push(`<li><b>Strike:</b> ${esc(b.upgrade === id ? ATTACK_BY_ID[id].up : ATTACK_BY_ID[id].name)}</li>`);
  for (const id of b.defenses) chips.push(`<li><b>Defense:</b> ${esc(b.upgrade === id ? DEFENSE_BY_ID[id].up : DEFENSE_BY_ID[id].name)}</li>`);
  if (!chips.length) return '';
  const style = b.attacks[0] && b.defenses[0] ? `<p class="style-name">Guard style: <b>${esc(styleName(b.attacks[0], b.defenses[0]))}</b></p>` : '';
  return `<div class="build-box">${style}<ul class="build-chips">${chips.join('')}</ul></div>`;
}

function lensHTML(app, id, { isEmptyCart = false, isAudit = false } = {}) {
  if (!id) return '';
  const b = app.books[id];
  const help = isAudit
    ? 'Holding this book. Hover or tab across shelf gaps to compare the deciding mark. Esc puts it down.'
    : isEmptyCart
      ? 'Holding this book. Click a spot on the sorting cart below (or drag it there). Esc puts it down.'
      : 'Holding this book. Choose a gap on the shelf, or send it back to the cart. Esc puts it down.';
  return `<div class="lens ${app.data.settings.magnifier ? 'big' : ''}" aria-hidden="true">
    <div class="lens-label">${labelHTML(b.callNumber)}</div>
    <div class="lens-meta"><div class="title">${esc(b.title)}</div><div>by ${esc(b.author)}</div><div class="lens-compare-slot"></div><div class="small">${help}</div></div>
  </div>`;
}

const SET_TIP = {
  ficE2: 'ficEmpty',
  ficE3: 'ficSecond',
  ficE4: 'ficSecond',
  ficE5: 'ficNear',
  near7: 'ficNear',
  dewE2: 'dewEmpty',
  dewE3: 'dewTens',
  dewE4: 'dewDecimal',
  dewE5: 'dewDecimal',
  decimal7: 'dewDecimal',
};

function coachHTML(app, setId, locked) {
  if (locked) return '';
  const f = app.data.flags;
  if (setId === 'ficE1') {
    return `<div class="coach">${icon('info')}<div><b>Start here (Empty Cart).</b> Click or drag any book below onto the empty sorting cart, then line all 3 up A to Z by the author\u2019s last name. Ignore the title.</div></div>`;
  }
  if (setId === 'dewE1') {
    return `<div class="coach">${icon('info')}<div><b>Start here (Empty Cart).</b> Click or drag any book below onto the empty sorting cart, then line all 3 up from lowest to highest Dewey number. Ignore the title.</div></div>`;
  }
  if (setId === 'fic5') {
    if (!f.coachPicked) return `<div class="coach">${icon('info')}<div><b>Level up: Stocked Shelf!</b> Books are already on this shelf. Click (or drag) <b>FIC / RIV</b> from the cart and compare it with the books already shelved.</div></div>`;
    if (!f.coachPlaced) return `<div class="coach">${icon('info')}<div>RIV starts with R, like REY and ROB. Compare the <b>second</b> letter: I comes after E and before O. Choose the outlined gap between <b>FIC / REY</b> and <b>FIC / ROB</b>.</div></div>`;
    return `<div class="vale-card"><b>Ms. Vale\u2019s notebook:</b> ${esc(NOTEBOOK.ficStocked)}</div>`;
  }
  if (setId === 'dewey5') {
    if (!f.coachPicked) return `<div class="coach">${icon('info')}<div><b>Level up: Stocked Shelf!</b> Books are already on this shelf. Click (or drag) <b>551 / JIN</b> from the cart and compare it with the Dewey numbers already shelved.</div></div>`;
    if (!f.coachPlaced) return `<div class="coach">${icon('info')}<div>551 is higher than 520 and lower than 629. Choose the outlined gap between <b>520 / DIA</b> and <b>629 / EME</b>.</div></div>`;
    return `<div class="vale-card"><b>Ms. Vale\u2019s notebook:</b> ${esc(NOTEBOOK.dewStocked)}</div>`;
  }
  const tip = SET_TIP[setId];
  return tip ? `<div class="vale-card"><b>Ms. Vale\u2019s notebook:</b> ${esc(NOTEBOOK[tip])}</div>` : '';
}

function shelfPane(app, setId, { locked = false, round = null, inFight = false } = {}) {
  const set = SETS[setId];
  const shelf = app.data.shelves[setId] || { order: set.anchors, cart: set.cart, anchors: set.anchors, eligible: set.cart, moved: [] };
  const held = locked ? null : app.ui.held;
  const anchors = new Set(liveAnchors(shelf));
  const books = app.books;
  const isDewey = set.track === 'nonfiction' || /^dew|^dec|^repairD|^repairN/.test(setId);
  const isEmptyStart = Boolean(set.emptyStart);
  const repaired = app.ui.fight?.repaired || {};
  const done = app.ui.roundDone;
  const pileLabel = inFight ? 'Scattered by Chaos' : isEmptyStart ? 'Books to put in order' : 'Return cart';
  const cart = `<div>
    <div class="cart-label">${icon('book')}${pileLabel} <span class="cart-left">(${shelf.cart.length} left)</span></div>
    <div class="cart" data-drop-cart="1" role="group" aria-label="${pileLabel}">${shelf.cart.length ? shelf.cart.map((id) => spineHTML(books[id], { act: 'pick', pressed: held === id, key: `pick:${id}`, interactive: !locked, extraClass: tutorialPulse(app, setId, id) })).join('') : `<span class="cart-empty">${locked ? 'All placed.' : 'All books placed below.'}</span>`}</div>
  </div>`;
  const base = held ? orderWithout(shelf, held) : shelf.order;
  const parts = [];
  const sign = esc(set.shelfName || 'Shelf');
  if (base.length === 0) {
    if (held) {
      parts.push(`<button type="button" class="gap gap-empty" data-act="place" data-gap="0" data-key="gap:0" aria-label="Place first on the empty cart">${icon('arrowR')}<span>Place first on the empty cart</span></button>`);
    } else {
      parts.push(`<div class="shelf-empty-prompt" role="status">${icon('book')}<span>Empty sorting cart \u2014 pick a book above to place it first.</span></div>`);
    }
  } else {
    base.forEach((id, i) => {
      if (held) parts.push(gapHTML(app, setId, base, i));
      const b = books[id];
      const isAnchor = anchors.has(id);
      const interactive = !locked && !done && !isAnchor;
      const credited = inFight
        ? Boolean(repaired[`${setId}:${id}`])
        : round === 'r1'
          ? true
          : isBookCredited(app.data.build, id);
      const good = shelf.eligible.includes(id) && credited && isPlacementCorrect(shelf, id, books, app.config);
      const cls = [
        app.ui.highlight.includes(id) ? 'neighbor-hint' : '',
        app.ui.problem === id ? 'problem' : '',
        app.ui.justPlaced === id ? 'just-placed' : '',
      ].filter(Boolean).join(' ');
      parts.push(spineHTML(b, { act: 'pick', pressed: held === id, interactive, extraClass: cls, mark: good ? 'ok' : null, key: `pick:${id}`, label: `${bookAria(b)}${isAnchor ? '. Already shelved.' : ''}${good ? (inFight ? '. Part repaired.' : '. In order.') : ''}` }));
    });
    if (held) parts.push(gapHTML(app, setId, base, base.length));
  }
  const quiz = app.ui.quiz && !locked ? quizHTML(app.ui.quiz) : '';
  const orderHint = isDewey ? 'Left to right, lowest to highest' : 'Left to right, A to Z';
  const modePill = isEmptyStart
    ? '<span class="shelf-mode-pill is-empty">Starts empty</span>'
    : '<span class="shelf-mode-pill is-stocked">Books already on shelf</span>';
  const title = inFight
    ? `${isEmptyStart ? 'Repair cart' : 'Repair shelf'}: ${set.shelfName}`
    : `${ROUND_LABEL[round] || ''}: ${set.title}`;
  return `<div class="pane-inner">
    <h2 class="section-title" tabindex="-1">${esc(title)}</h2>
    ${coachHTML(app, setId, locked)}
    ${quiz}
    <div class="cart-row ${held ? 'holding' : ''}">${cart}${lensHTML(app, held, { isEmptyCart: isEmptyStart })}</div>
    <div class="bookcase ${isEmptyStart ? 'is-empty-cart' : 'is-stocked'} ${locked ? 'locked' : ''}">
      <div class="bookcase-head"><span class="shelf-sign">${sign}</span>${modePill}<span class="small">${orderHint}</span></div>
      <div class="shelf-row ${base.length === 0 ? 'is-empty' : ''}" role="group" aria-label="${sign}, ${base.length} books">${parts.join('')}</div>
    </div>
    ${locked ? '' : feedbackHTML(app.ui.feedback)}
    ${locked ? '' : `<div class="actions">
      ${held ? `<button class="btn btn-small" data-act="unshelve" data-key="unshelve">${icon('undo')}Back to pile</button>` : ''}
      <button class="btn btn-small" data-act="hint" data-key="hint" ${done ? 'aria-disabled="true"' : ''}>${icon('hint')}Hint</button>
      <span class="spacer"></span>
      ${done ? `<button class="btn btn-brass" data-act="continue" data-key="continue">Continue${icon('arrowR')}</button>` : `<button class="btn btn-primary" data-act="check-shelf" data-key="check-shelf" ${shelf.cart.length || app.ui.quiz ? 'aria-disabled="true"' : ''}>${icon('check')}${isEmptyStart ? 'Check Cart' : 'Check Shelf'}</button>`}
    </div>`}
  </div>`;
}

function tutorialPulse(app, setId, id) {
  return SETS[setId]?.tutorialBook === id && !app.data.flags.coachPicked ? 'neighbor-hint' : '';
}

function gapHTML(app, setId, base, i) {
  const isEmptyStart = Boolean(SETS[setId]?.emptyStart);
  const surface = isEmptyStart ? 'cart' : 'shelf';
  const L = base[i - 1] ? formatCallNumber(app.books[base[i - 1]].callNumber) : `the start of the ${surface}`;
  const R = base[i] ? formatCallNumber(app.books[base[i]].callNumber) : `the end of the ${surface}`;
  let cls = '';
  if (setId === 'fic5' && app.ui.held === SETS.fic5.tutorialBook && !app.data.flags.coachPlaced && base[i - 1] === 'f-rey' && base[i] === 'f-rob') cls = ' coach-gap';
  if (setId === 'dewey5' && app.ui.held === SETS.dewey5.tutorialBook && !app.data.flags.coachPlaced && base[i - 1] === 'dw1-520' && base[i] === 'dw1-629') cls = ' coach-gap';
  return `<button type="button" class="gap${cls}" data-act="place" data-gap="${i}" data-key="gap:${i}" aria-label="Place between ${esc(L)} and ${esc(R)}">${icon('arrowR')}</button>`;
}

function quizHTML(q) {
  return `<div class="coach quiz" role="group" aria-labelledby="quiz-q">
    <div id="quiz-q"><b>Quick check:</b> ${esc(q.prompt)}</div>
    <div class="quiz-options">${q.options.map((o) => `<button class="btn btn-small" data-act="quiz" data-id="${esc(o.id)}" data-key="quiz:${esc(o.id)}" ${q.wrong === o.id ? 'aria-disabled="true"' : ''}>${q.wrong === o.id ? icon('cross') : ''}${esc(o.text)}</button>`).join('')}</div>
  </div>`;
}

function requestPane(app) {
  const r = requestForTrack(app.data.track);
  return `<div class="pane-inner">
    <h2 class="section-title" tabindex="-1">Where did Chaos hide it?</h2>
    <div class="torn-page" role="group" aria-labelledby="req-ask">
      <div class="torn-from">${esc(r.from)}</div>
      <p id="req-ask">${esc(r.ask)}</p>
    </div>
    <div class="vale-card"><b>Ms. Vale\u2019s notebook:</b> ${esc(NOTEBOOK.lookup)} ${esc(r.hint)}</div>
    <div><button class="btn btn-primary" data-act="modal" data-modal="catalog" data-key="req-catalog">${icon('search')}Open the catalog</button></div>
    <fieldset class="answer-set"><legend>Where does \u201c${esc(r.bookTitle)}\u201d belong?</legend>
      ${r.options.map((o) => `<button class="btn answer" data-act="request-answer" data-req="${esc(r.id)}" data-id="${o.id}" data-key="req:${o.id}">${esc(o.text)}</button>`).join('')}
    </fieldset>
    ${feedbackHTML(app.ui.feedback)}
  </div>`;
}

// ============================================================ overlays
const CHOICE_TEXT = {
  frame: ['Choose a form', 'Ms. Vale\u2019s hidden folio shows three enchanted forms. Each one carries its own built-in trick. Looks never change strength.'],
  core: ['Choose a core', 'The core is its glowing heart. Fixing scattered shelves charges its Power Move.'],
  attack: ['Choose a strike move', 'The folio teaches a strike move to clear trouble from the stacks. Each one has its own best moment.'],
  defense: ['Choose a defense', 'The folio warns of three shelf hazards: Scatter, Shove, and Tangle. Each defense stops different ones.'],
  learn: ['Learn a new move', 'Pick a second strike or a second defense. More moves means more ways to answer Chaos.'],
  upgrade: ['Final form: power up one move', 'An upgraded strike deals 1 extra. An upgraded defense also hits back for 1 when it blocks.'],
};

function choiceOverlay(app) {
  const pc = app.data.pendingChoice;
  if (pc.kind === 'name') return nameOverlay(app);
  const pre = beforeChaos(app);
  const [title, sub] = CHOICE_TEXT[pc.kind];
  const opts = app.choiceOptions(pc.kind);
  const b = app.data.build;
  const cards = opts.map((o) => {
    let visual = '';
    let name = '';
    let line = '';
    let does = '';
    if (o.type === 'frame') {
      const f = FRAME_BY_ID[o.id];
      visual = `<div class="card-preview">${framePreview(o.id, b.core, b.trim)}</div>`;
      name = f.name; line = `${f.blurb} Trick: ${f.trait}.`; does = pre ? f.planDoes : f.does;
    } else if (o.type === 'core') {
      const c = CORE_BY_ID[o.id];
      visual = coreGlyph(o.id, 64);
      name = c.name; line = `Power Move: ${c.special}`; does = cap(pre ? c.planDoes : c.does.replace(/^Power Move: /, ''));
    } else {
      const m = (o.type === 'attack' ? ATTACK_BY_ID : DEFENSE_BY_ID)[o.id];
      visual = moveGlyph(o.type, 60);
      const up = pc.kind === 'upgrade';
      name = up ? `${m.name} \u2192 ${m.up}` : m.name;
      line = o.type === 'attack' ? 'Strike move' : 'Defense';
      does = pre && m.planDoes ? m.planDoes : m.does;
    }
    return `<button class="choice-card ${o.type}" data-act="choose" data-type="${o.type}" data-id="${o.id}" data-key="choose:${o.type}:${o.id}">
      ${visual}<span class="cc-name">${esc(name)}</span><span class="cc-line">${esc(line)}</span><span class="cc-does">${esc(does)}</span>
    </button>`;
  }).join('');
  const swapNote = pre
    ? 'You can still switch your form, core, and first moves later before putting your Stacksmith to the test.'
    : 'You can change your form, core, and first moves on the \u201cReady to defend the library?\u201d card.';
  return `<div class="overlay" role="dialog" aria-modal="false" aria-labelledby="ov-title">
    <div class="overlay-card">
      <h2 id="ov-title" tabindex="-1" data-autofocus>${esc(title)}</h2>
      <p>${esc(sub)}</p>
      <div class="choice-grid choice-${opts.length}">${cards}</div>
      <p class="small">${swapNote}</p>
    </div>
  </div>`;
}

function nameOverlay(app) {
  const names = app.nameChoices();
  const sel = app.ui.nameSel && names.includes(app.ui.nameSel) ? app.ui.nameSel : null;
  const trim = app.data.build.trim;
  const baseTrims = TRIMS.filter((t) => !t.bonus);
  return `<div class="overlay" role="dialog" aria-modal="false" aria-labelledby="ov-title">
    <div class="overlay-card">
      <h2 id="ov-title" tabindex="-1" data-autofocus>Name your Stacksmith</h2>
      <p>Its lamp eyes are almost ready to awaken. Pick a name and a trim color. These are just for looks.</p>
      <fieldset class="name-set"><legend>Name</legend>
        <div class="btn-row">${names.map((n) => `<button class="btn name-btn" data-act="pick-name" data-name="${esc(n)}" data-key="name:${esc(n)}" aria-pressed="${sel === n}">${esc(n)}</button>`).join('')}
        <button class="btn btn-small" data-act="reroll-name" data-key="reroll-name">${icon('rotate')}Show 3 more names</button></div>
      </fieldset>
      <fieldset class="name-set"><legend>Trim color</legend>
        <div class="trim-row">${baseTrims.map((t) => `<button class="trim-swatch" style="--t:${t.color}" data-act="pick-trim" data-trim="${t.id}" data-key="trim:${t.id}" aria-pressed="${trim === t.id}" aria-label="${esc(t.name)} trim"><span aria-hidden="true"></span>${esc(t.name)}</button>`).join('')}</div>
      </fieldset>
      <div class="btn-row"><button class="btn btn-brass" data-act="confirm-name" data-key="confirm-name">${icon('check')}${sel ? `Wake up ${esc(sel)}` : `Wake it up as ${esc(names[0])}`}</button></div>
    </div>
  </div>`;
}

function beatOverlay(app, key) {
  const b = beatText(key, app.data.track);
  if (!b) return '';
  const warn = key === 'warning';
  return `<div class="overlay beat beat-${key}" role="dialog" aria-modal="false" aria-labelledby="ov-title">
    <div class="overlay-card ${warn ? 'warning-card' : ''}">
      ${warn ? `<div class="warning-banner" role="alert">${icon('warn')}WARNING ${icon('warn')}</div>` : ''}
      <h2 id="ov-title" tabindex="-1">${esc(b.title)}</h2>
      ${b.body.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${b.blueprint ? `<div class="blueprint"><span class="bp-title">${esc(b.blueprint.split('.')[0])}.</span> ${esc(b.blueprint.split('.').slice(1).join('.').trim())}${blueprintSketch()}</div>` : ''}
      ${b.note ? `<div class="vale-note note-drop" role="note"><p>${esc(b.note)}</p></div>` : ''}
      ${b.thought ? `<p class="thought">\u201c${esc(b.thought)}\u201d</p>` : ''}
      <div class="btn-row"><button class="btn ${warn ? 'btn-danger' : 'btn-primary'}" data-act="next" data-key="beat-next-${key}" data-autofocus>${esc(b.action)}${icon('arrowR')}</button></div>
    </div>
  </div>`;
}

function blueprintSketch() {
  // Illuminated gold-leaf conjuration emblem from Ms. Vale's hidden folio
  return `<svg class="bp-sketch" viewBox="0 0 160 120" aria-hidden="true" focusable="false"><g fill="none" stroke="#f2c85b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="80" cy="60" r="46" stroke-dasharray="5 4" opacity=".82"/>
    <circle cx="80" cy="60" r="34" opacity=".65"/>
    <path d="M80 10l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#ffe699" stroke="none" opacity=".9"/>
    <path d="M54 68c9-5 18-5 26 2 8-7 17-7 26-2v-22c-9-5-18-5-26 2-8-7-17-7-26-2z" fill="rgba(242,200,91,.16)"/>
    <path d="M80 48v22M60 53h12M88 53h12M60 60h11M89 60h11" opacity=".85"/>
    <path d="M40 94q40 14 80 0" stroke-dasharray="3 4" opacity=".7"/>
    <circle cx="32" cy="36" r="2.2" fill="#ffe699" stroke="none"/><circle cx="128" cy="36" r="2.2" fill="#ffe699" stroke="none"/>
    <circle cx="38" cy="84" r="1.8" fill="#ffe699" stroke="none"/><circle cx="122" cy="84" r="1.8" fill="#ffe699" stroke="none"/>
  </g></svg>`;
}

// ============================================================ ready card
function readyView(app, n) {
  const ft = fightText(n, app.data.track);
  const b = app.data.build;
  const o = app.offers;
  const row = (kind, label, ids, current, nameOf) => `<div class="swap-row" role="group" aria-label="${esc(label)}">
    <span class="swap-label">${esc(label)}</span>
    <div class="swap-opts">${ids.map((id) => `<button class="btn btn-small swap" data-act="swap" data-kind="${kind}" data-id="${id}" data-key="swap:${kind}:${id}" aria-pressed="${current === id}">${esc(nameOf(id))}</button>`).join('')}</div>
  </div>`;
  const moves = [
    ...b.attacks.map((id) => ({ t: 'attack', m: ATTACK_BY_ID[id], up: b.upgrade === id })),
    ...b.defenses.map((id) => ({ t: 'defense', m: DEFENSE_BY_ID[id], up: b.upgrade === id })),
  ];
  return `<div class="split">
    <section class="pane pane-library on-paper" aria-label="Ready to defend the library">
      <div class="pane-inner ready">
        <h2 class="section-title" tabindex="-1">Ready to defend the library?</h2>
        <div class="foe-row"><div class="foe-thumb">${renderFoe(n, { mood: 'idle', id: `ready-foe-${n}`, label: ft.alt })}</div><p>${esc(ft.intro)}</p></div>
        <p class="small">Want to try something different? Switch between the options you were offered. No choice is stronger than another; each one defends the library differently.</p>
        ${row('frame', 'Form', o.frame, b.frame, (id) => FRAME_BY_ID[id].name)}
        ${row('core', 'Core', o.core, b.core, (id) => CORE_BY_ID[id].name)}
        ${row('attack', 'First strike', o.attack, b.attacks[0], (id) => ATTACK_BY_ID[id].name)}
        ${row('defense', 'First defense', o.defense, b.defenses[0], (id) => DEFENSE_BY_ID[id].name)}
        <div class="move-list"><h3>Your moves</h3><ul>
          ${moves.map(({ t, m, up }) => `<li>${moveGlyph(t, 28)}<span><b>${esc(up ? m.up : m.name)}</b>${up ? ' (powered up)' : ''}: ${esc(m.does)}</span></li>`).join('')}
          ${b.core ? `<li>${moveGlyph('special', 28)}<span><b>${esc(CORE_BY_ID[b.core].special)}</b> (Power Move): ${esc(cap(CORE_BY_ID[b.core].does.replace(/^Power Move: /, '')))}</span></li>` : ''}
          ${b.frame ? `<li>${coreGlyph(b.core, 28)}<span><b>${esc(FRAME_BY_ID[b.frame].trait)}</b> (form trick): ${esc(FRAME_BY_ID[b.frame].does)}</span></li>` : ''}
        </ul></div>
        <div class="actions"><span class="spacer"></span><button class="btn btn-danger" data-act="begin-fight" data-n="${n}" data-key="begin-fight">${icon('play')}Defend the library</button></div>
      </div>
    </section>
    <section class="pane pane-bench" aria-label="Reading alcove">${benchPane(app)}</section>
  </div>`;
}

// ============================================================ fight
function fightView(app) {
  const f = app.ui.fight;
  if (!f) return titleView(app);
  const s = f.state;
  const ft = fightText(f.n, app.data.track);
  const build = f.lab ? f.build : app.data.build;
  const pct = Math.round((s.hp / s.maxHp) * 100);
  const mood = app.ui.mood || (s.phase === 'won' ? 'happy' : 'awake');
  const foeMood = s.phase === 'won' ? 'beaten' : 'idle';
  const busy = Boolean(app.ui.animating);
  const bot = renderBot({
    frame: build.frame, core: build.core, trim: build.trim, attacks: build.attacks, defenses: build.defenses, upgrade: build.upgrade,
    parts: build.parts, books: app.books, missing: s.missing, mood,
    arriving: app.ui.arriving.length ? app.ui.arriving[app.ui.arriving.length - 1] : null, id: 'fight',
  });
  const foe = renderFoe(f.n, { mood: foeMood, forecast: s.phase === 'choose' ? s.next : null, id: 'fight-foe', label: ft.alt });
  let panel;
  if (s.phase === 'won') {
    panel = `<div class="outcome" role="status">
      <h2 tabindex="-1" data-autofocus>${f.lab ? 'Library defended!' : `${esc(ft.name)} is driven back!`}</h2>
      <p>${esc(ft.won)} It took ${s.turn} turn${s.turn === 1 ? '' : 's'} and ${s.repairsDone} repair shelves.</p>
      <div class="btn-row"><button class="btn btn-primary" data-act="fight-done" data-key="fight-done">${f.lab ? 'Back to title' : 'Continue'}${icon('arrowR')}</button>${f.lab ? '<button class="btn" data-act="lab-reset" data-key="lab-reset">Defend again</button>' : ''}</div>
    </div>`;
  } else if (s.phase === 'repair') {
    const repSet = SETS[s.repair.set];
    const repVerb = repSet?.emptyStart ? 'Put each one in order on the empty cart' : 'Shelve each one correctly';
    panel = `<div class="repair-alert" role="alert">${icon('warn')}<div><b>Repairs needed!</b> Chaos scattered ${s.repair.size} books. ${repVerb} to snap a part back on. ${s.build.core === 'quill' ? 'Quill Core: your Power Move charges after 2 books.' : 'Your Power Move charges when the books are in order.'}</div></div>
      ${f.lab ? `<div class="btn-row"><button class="btn btn-small" data-act="lab-repair" data-key="lab-repair">Auto-complete repair (Defense Lab)</button></div>` : ''}
      ${shelfPane(app, s.repair.set, { inFight: true })}`;
  } else {
    const K = CHAOS_KINDS[s.next];
    const acts = legalActions(s);
    const cards = acts.map((a) => moveCard(s, a, busy)).join('');
    panel = `<div class="forecast-box" role="status"><h3>${icon('warn')}Forecast</h3><p>${esc(ft.name)} is about to <b>${esc(K.name)}</b>: it ${esc(K.does)}.</p></div>
      ${feedbackHTML(app.ui.feedback)}
      <div class="move-grid">${cards}</div>`;
  }
  const log = f.events.length
    ? `<ul class="fight-events" aria-label="What just happened">${f.events.map((e) => `<li class="ev-${e.t}">${esc(e.text)}</li>`).join('')}</ul>`
    : `<p class="fight-events-empty">${esc(ft.intro)}</p>`;
  const replayBtn = s.phase === 'choose' && !busy
    ? `<button class="btn-replay" data-act="replay-intro" data-key="replay-intro" title="Replay entrance animation">${icon('rotate')}<span>Replay intro</span></button>`
    : '';
  const speed = app.combatSpeed();
  const speedLabel = speed === 'turbo' ? 'Turbo' : speed === 'quick' ? '2\u00d7' : '1\u00d7';
  const speedAria = speed === 'turbo' ? 'Animation speed: Turbo instant' : speed === 'quick' ? 'Animation speed: 2x quick' : 'Animation speed: 1x normal';
  const speedBtn = s.phase === 'choose' && !busy
    ? `<button class="btn-replay btn-speed ${speed === 'turbo' ? 'is-turbo' : ''}" data-act="toggle-speed" data-key="toggle-speed" aria-pressed="${speed !== 'normal'}" aria-label="${speedAria}" title="Switch animation speed (1x, 2x, Turbo)">${speedLabel}</button>`
    : '';
  const telegraph = s.phase === 'choose'
    ? `<div class="foe-telegraph tele-${s.next}" aria-hidden="true">${icon('warn')}<span>Next: ${esc(CHAOS_KINDS[s.next].name)}</span></div>`
    : '';
  const prof = combatKineticProfile(build.frame);
  const botStance = f.botStance || 'ready';
  const foeStance = f.foeStance || 'ready';
  const botFace = duelFaceScaleFor(build.frame || 'bot', 'bot');
  const foeFace = duelFaceScaleFor(f.n === 2 ? 'chaos' : 'dogear', 'foe');
  const isPhase2 = s.hp > 0 && s.hp <= Math.floor(s.maxHp / 2);
  const isVictory = s.phase === 'won';
  const botCls = [
    s.missing.length >= 2 ? 'is-wobbly' : '',
    s.staggered ? 'is-staggered' : '',
    s.charge >= chargeNeed(s) ? 'is-charged' : '',
    isVictory ? 'is-victory' : '',
  ].filter(Boolean).join(' ');
  const foeCls = [
    f.n === 2 ? 'is-major-boss' : '',
    isPhase2 ? 'is-phase2' : '',
    s.snared ? 'is-snared' : '',
    s.hp > 0 && s.hp / s.maxHp <= 0.35 ? 'is-critical-foe' : '',
  ].filter(Boolean).join(' ');
  return `<div class="fight ${s.phase === 'repair' ? 'is-repair' : ''} ${busy ? 'is-animating' : ''}" data-fight-n="${f.n}">
    <div class="stage ${isPhase2 ? 'is-phase2' : ''}">
      <div class="arena-moonbeams" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="arena-motes" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
      ${f.n === 2 ? '<div class="arena-storm-flecks" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>' : ''}
      <div class="stage-hud">
        <div class="stage-title-row">
          <h2 class="fight-title" tabindex="-1">${f.lab ? 'Defense Lab' : `Defend ${f.n}: ${esc(ft.name)}`}</h2>
          ${replayBtn}
          ${speedBtn}
        </div>
        <div class="stage-log">${log}</div>
      </div>
      <div class="stage-arena">
        <div class="bot-stage ${botCls}" data-archetype="${prof.archetype}" data-stance="${botStance}" data-idle-frame="0"${isVictory ? ' data-combat-pose="victory"' : ''}>
          <div class="fighter-slot">
            <div class="stage-shadow bot-shadow-floor" aria-hidden="true"></div>
            <div class="fighter-wrap bot-wrap" data-sprite-face="${botFace}" style="--sprite-face:${botFace}">${bot}</div>
            <div class="stage-grip bot-grip" aria-hidden="true"></div>
          </div>
          <p class="stage-name">${esc(build.name || 'Your Stacksmith')}${s.missing.length ? ` \u00b7 ${s.missing.length} part${s.missing.length === 1 ? '' : 's'} on the floor` : ''}</p>
        </div>
        <div class="foe-stage ${foeCls}" data-archetype="${f.n === 2 ? 'boss' : 'heavy'}" data-stance="${foeStance}" data-idle-frame="0">
          ${telegraph}
          <div class="fighter-slot">
            <div class="stage-shadow foe-shadow-floor" aria-hidden="true"></div>
            <div class="fighter-wrap foe-wrap" data-sprite-face="${foeFace}" style="--sprite-face:${foeFace}">${foe}</div>
            <div class="stage-grip foe-grip" aria-hidden="true"></div>
          </div>
          <div class="foe-hud">
            <div class="meter" role="meter" aria-label="${esc(ft.name)} strength" aria-valuemin="0" aria-valuemax="${s.maxHp}" aria-valuenow="${s.hp}"><span style="width:${pct}%"></span></div>
            <p class="meter-text">${esc(ft.name)}: ${s.hp} of ${s.maxHp}</p>
          </div>
        </div>
        <div class="arena-vfx" aria-hidden="true"></div>
      </div>
    </div>
    <div class="fight-panel">
      ${f.lab ? labControls(app) : ''}
      ${panel}
    </div>
  </div>`;
}

function moveCard(s, a, busy = false) {
  let name;
  let does;
  let tip = '';
  let type = a.type === 'defend' ? 'defense' : a.type;
  if (a.type === 'attack') {
    const m = ATTACK_BY_ID[a.id];
    name = s.build.upgrade === a.id ? m.up : m.name;
    does = s.build.upgrade === a.id ? `${m.does} Powered up: 1 extra damage.` : m.does;
    const t = attackTip(s, a.id);
    tip = a.ready ? `Hits for ${attackDamage(s, a.id)} now.${t ? ` ${t}` : ''}` : 'Reloading this turn.';
  } else if (a.type === 'defend') {
    const m = DEFENSE_BY_ID[a.id];
    name = s.build.upgrade === a.id ? m.up : m.name;
    does = s.build.upgrade === a.id ? `${m.does} Powered up: hits back for 1 when it blocks.` : m.does;
    const eff = defenseEffect(s, a.id);
    const K = CHAOS_KINDS[s.next].name;
    tip = { block: `Good now! Blocks this ${K}.`, soften: `Softens this ${K}.`, mend: 'Glues 2 lost parts back on after the hit.', none: `Does not stop a ${K}.` }[eff];
  } else {
    const c = CORE_BY_ID[a.id];
    name = `${c.special} (Power Move)`;
    does = cap(c.does.replace(/^Power Move: /, ''));
    tip = a.ready ? 'Charged! Ready to use.' : `Not charged. Fix a repair shelf to charge it${s.build.core === 'quill' ? ` (${chargeNeed(s)} books)` : ''}.`;
    type = 'special';
  }
  const good = a.ready && !busy && /^Good now|Charged|extra/.test(tip);
  const disabled = !a.ready || busy;
  return `<button class="move-card ${type} ${good ? 'good' : ''}" data-act="move" data-type="${a.type}" data-id="${a.id}" data-key="move:${a.type}:${a.id}" ${disabled ? 'aria-disabled="true"' : ''}>
    <span class="mc-head">${moveGlyph(type, 34)}<span class="mc-name">${esc(name)}</span></span>
    <span class="mc-does">${esc(does)}</span>
    <span class="mc-tip">${esc(tip)}</span>
  </button>`;
}

function labControls(app) {
  const L = app.ui.lab;
  const sel = (name, label, items, val) => `<label class="field lab-field"><span>${label}</span><select data-input="lab" name="${name}" data-key="lab-${name}">${items.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<div class="lab-grid">
    ${sel('frame', 'Frame', FRAMES.map((x) => [x.id, x.name]), L.frame)}
    ${sel('core', 'Core', CORES.map((x) => [x.id, x.name]), L.core)}
    ${sel('attack', 'Strike', ATTACKS.map((x) => [x.id, x.name]), L.attack)}
    ${sel('defense', 'Defense', DEFENSES.map((x) => [x.id, x.name]), L.defense)}
    ${sel('fight', 'Stand', [['1', 'Defend 1: Dog-Ear'], ['2', 'Defend 2: Chaos']], String(L.fight))}
  </div>
  <div class="btn-row"><button class="btn btn-small" data-act="lab-auto" data-key="lab-auto">Suggest and play one move</button><button class="btn btn-small" data-act="lab-reset" data-key="lab-reset2">Restart</button>
  <span class="small">${FRAMES.length} frames \u00d7 ${CORES.length} cores = ${FRAMES.length * CORES.length} types; ${ATTACKS.length * DEFENSES.length} guard styles; ${FRAMES.length * CORES.length * ATTACKS.length * DEFENSES.length} builds, all tested to win.</span></div>`;
}

// ============================================================ ending, card & bonus audit
function endView(app) {
  const b = app.data.build;
  const st = app.data.stats;
  const books = totalBooksBuilt(b);
  const wing = trackLabel(app.data.track);
  const auditNote = st.audits ? ` Bonus shelf audits cleared: ${st.audits}.` : '';
  return `<section class="scene scene-end" style="background-image:url('${art('sunrise-vale')}')">
    <div class="panel end-panel">
      <h2 tabindex="-1">${esc(ENDING.title)}</h2>
      ${ENDING.body.map((p) => `<p>${esc(p)}</p>`).join('')}
      <p class="quote">${esc(ENDING.quote)}</p>
      <p>${esc(ENDING.after)}</p>
      <p class="quote">${esc(ENDING.quote2)}</p>
      <p class="small">${esc(b.name || 'Your Stacksmith')}, ${aOrAn(typeName(b.frame, b.core))} ${esc(typeName(b.frame, b.core))}, was built from ${books} ${esc(wing)} books you put in order tonight. Placements: ${st.order.right} right, ${st.order.wrong} fixed along the way. Repair books: ${st.repairs}.${auditNote}</p>
      <div class="btn-row">
        <button class="btn btn-brass" data-act="card" data-key="make-card">${icon('card')}Make my Bot Card</button>
        <button class="btn btn-primary" data-act="start-audit" data-key="end-audit">${icon('sparkle')}Bonus: Shelf Audit</button>
        <button class="btn" data-act="modal" data-modal="guide" data-key="end-guide">${icon('book')}Field Guide</button>
        <button class="btn" data-act="title" data-key="to-title">Title screen</button>
      </div>
    </div>
  </section>`;
}

function cardView(app) {
  const b = app.data.build;
  const f = FRAME_BY_ID[b.frame];
  const c = CORE_BY_ID[b.core];
  const ids = ALL_PARTS.map((s) => b.parts[s]).filter(Boolean);
  const totalBooks = totalBooksBuilt(b);
  const wing = trackLabel(app.data.track);
  const moves = [
    ...b.attacks.map((id) => `<li>${moveGlyph('attack', 22)}<b>${esc(b.upgrade === id ? ATTACK_BY_ID[id].up : ATTACK_BY_ID[id].name)}</b>${b.upgrade === id ? ' <span class="card-up">FINAL FORM</span>' : ''}</li>`),
    ...b.defenses.map((id) => `<li>${moveGlyph('defense', 22)}<b>${esc(b.upgrade === id ? DEFENSE_BY_ID[id].up : DEFENSE_BY_ID[id].name)}</b>${b.upgrade === id ? ' <span class="card-up">FINAL FORM</span>' : ''}</li>`),
  ].join('');
  const audits = app.data.stats.audits || 0;
  const trimBar = audits >= 1
    ? `<div class="no-print trim-bonus-row" role="group" aria-label="Trim colors">
        <span class="trim-bonus-label">${icon('sparkle')}Unlocked trims:</span>
        ${TRIMS.filter((t) => app.bonusTrimUnlocked(t.id)).map((t) => `<button class="trim-swatch ${t.bonus ? 'is-bonus' : ''}" style="--t:${t.color}" data-act="pick-card-trim" data-trim="${t.id}" data-key="card-trim:${t.id}" aria-pressed="${b.trim === t.id}" aria-label="${esc(t.name)} trim"><span aria-hidden="true"></span>${esc(t.name)}</button>`).join('')}
      </div>`
    : '';
  return `<div class="card-page">
    <div class="no-print btn-row card-tools">
      <button class="btn btn-brass" data-act="download-card" data-key="card-download">${icon('download')}Save card as PNG</button>
      <button class="btn btn-primary" onclick="window.print()">${icon('print')}Print my Bot Card</button>
      <button class="btn" data-act="modal" data-modal="guide" data-key="card-guide">${icon('book')}Field Guide</button>
      <button class="btn" data-act="back-end" data-key="card-back" data-autofocus>Back</button>
    </div>
    ${trimBar}
    ${app.ui.feedback ? `<div class="no-print card-feedback">${feedbackHTML(app.ui.feedback)}</div>` : ''}
    <article class="bot-card" aria-labelledby="card-name" style="--trim:${TRIM_BY_ID[b.trim]?.color || '#E4B64F'}">
      <header>
        <p class="card-kicker">Stacksmith Collectible Bot Card \u00b7 ${esc(wing)} Wing</p>
        <h2 id="card-name" tabindex="-1">${esc(b.name || 'Unnamed Stacksmith')}</h2>
        <p class="card-type">${esc(typeName(b.frame, b.core))}</p>
      </header>
      <div class="card-body">
        <div class="card-bot">${renderBot({ frame: b.frame, core: b.core, trim: b.trim, attacks: b.attacks, defenses: b.defenses, upgrade: b.upgrade, parts: b.parts, books: app.books, mood: 'awake', id: 'card' })}</div>
        <div class="card-info">
          ${b.attacks[0] && b.defenses[0] ? `<p class="card-style">Guard style: <b>${esc(styleName(b.attacks[0], b.defenses[0]))}</b></p>` : ''}
          ${f ? `<p><b>Form trick, ${esc(f.trait)}:</b> ${esc(f.does)}</p>` : ''}
          ${c ? `<p><b>Power Move, ${esc(c.special)}:</b> ${esc(cap(c.does.replace(/^Power Move: /, '')))}</p>` : ''}
          <ul class="card-moves">${moves}</ul>
          <div class="card-meta"><span><b>Trim:</b> ${esc(TRIM_BY_ID[b.trim]?.name || 'Brass')}</span><span class="card-serial">${esc(botSerial(b))}</span></div>
        </div>
      </div>
      <footer><p><b>Built from ${totalBooks} ${esc(wing)} books organized in one night (${ids.length} bound parts):</b></p><p class="card-books">${ids.map((id) => `<span style="--c:${app.books[id]?.color}">${esc(shortLabel(app.books[id]))}</span>`).join('')}</p></footer>
    </article>
  </div>`;
}

function auditView(app) {
  const a = app.ui.audit;
  if (!a) return endView(app);
  const shelf = a.state;
  const held = a.done ? null : app.ui.held;
  const books = app.books;
  const isDewey = a.kind === 'dewey';
  const base = held ? orderWithout(shelf, held) : shelf.order;
  const parts = [];
  base.forEach((id, i) => {
    if (held) parts.push(gapHTML(app, '__audit__', base, i));
    const b = books[id];
    const cls = [
      app.ui.highlight.includes(id) ? 'neighbor-hint' : '',
      app.ui.problem === id ? 'problem' : '',
      app.ui.justPlaced === id ? 'just-placed' : '',
    ].filter(Boolean).join(' ');
    parts.push(spineHTML(b, {
      act: 'pick',
      pressed: held === id,
      interactive: !a.done,
      extraClass: cls,
      mark: a.done ? 'ok' : null,
      key: `pick:${id}`,
      label: bookAria(b),
    }));
  });
  if (held) parts.push(gapHTML(app, '__audit__', base, base.length));

  const audits = app.data.stats.audits || 0;
  const bonusTrims = TRIMS.filter((t) => t.bonus);
  const unlockChips = bonusTrims.map((t, i) => {
    const need = i + 1;
    const unlocked = app.bonusTrimUnlocked(t.id);
    if (unlocked) {
      return `<button class="trim-swatch is-bonus" style="--t:${t.color}" data-act="pick-card-trim" data-trim="${t.id}" data-key="audit-trim:${t.id}" aria-pressed="${app.data.build.trim === t.id}" aria-label="Equip ${esc(t.name)} trim"><span aria-hidden="true"></span>${esc(t.name)}</button>`;
    }
    return `<span class="trim-locked" style="--t:${t.color}"><span aria-hidden="true"></span>${esc(t.name)} (${need} audit${need === 1 ? '' : 's'})</span>`;
  }).join('');

  const shelfName = isDewey ? 'Nonfiction 500s' : 'Fiction K\u2013L';
  const orderHint = isDewey ? 'Left to right, lowest to highest' : 'Left to right, A to Z';
  return `<div class="split">
    <section class="pane pane-library on-paper" aria-label="Bonus Shelf Audit">
      <div class="pane-inner">
        <div class="audit-head">
          <h2 class="section-title" tabindex="-1">Bonus: Morning Shelf Audit</h2>
          <span class="audit-count">${icon('sparkle')}Audits cleared: <b>${audits}</b></span>
        </div>
        <div class="audit-bar" role="group" aria-label="Audit shelf type">
          <button class="btn btn-small" data-act="audit-kind" data-kind="fiction" data-key="audit-fic" aria-pressed="${!isDewey}">Fiction K\u2013L</button>
          <button class="btn btn-small" data-act="audit-kind" data-kind="dewey" data-key="audit-dew" aria-pressed="${isDewey}">Dewey 500s</button>
        </div>
        <div class="audit-unlocks" aria-label="Bonus Stacksmith trims">
          <span class="small"><b>Bonus trims:</b></span>
          ${unlockChips}
        </div>
        <div class="vale-card"><b>Morning shelf reading:</b> Three books on this shelf are out of order. Click (or drag) any misplaced book to slide it into its true spot.</div>
        ${held ? `<div class="cart-row holding">${lensHTML(app, held, { isAudit: true })}</div>` : ''}
        <div class="bookcase">
          <div class="bookcase-head"><span class="shelf-sign">${shelfName}</span><span class="small">${orderHint}</span></div>
          <div class="shelf-row" role="group" aria-label="${shelfName} audit shelf, ${base.length} books">${parts.join('')}</div>
        </div>
        ${feedbackHTML(app.ui.feedback)}
        <div class="actions">
          <button class="btn btn-small" data-act="hint" data-key="hint" ${a.done ? 'aria-disabled="true"' : ''}>${icon('hint')}Hint</button>
          <button class="btn btn-small" data-act="back-end" data-key="audit-back">Back to Sunrise</button>
          <span class="spacer"></span>
          ${a.done
            ? `<button class="btn" data-act="card" data-key="audit-card">${icon('card')}Bot Card</button><button class="btn btn-brass" data-act="next-audit" data-key="next-audit" data-autofocus>${icon('sparkle')}Next Shelf Audit</button>`
            : `<button class="btn btn-primary" data-act="check-shelf" data-key="check-shelf">${icon('check')}Check Shelf</button>`}
        </div>
      </div>
    </section>
    <section class="pane pane-bench" aria-label="Reading alcove">${benchPane(app)}</section>
  </div>`;
}

// ============================================================ print fallback
function printView(app) {
  const isNF = app.data.track === 'nonfiction';
  const set = isNF ? SETS.dewey5 : SETS.fic5;
  const ids = [...set.anchors, ...set.cart];
  const labels = ids.map((id) => BOOKS[id]).map((b) => `<div class="print-label">${parseCallNumber(b.callNumber).map((l) => `<span>${esc(l)}</span>`).join('')}</div>`).join('');
  const rule = isNF
    ? 'Check: read each Dewey number lowest to highest (compare decimals one digit at a time).'
    : 'Check: read each label top to bottom. FIC, then the author label letter by letter.';
  return `<div class="print-page">
    <div class="no-print btn-row"><button class="btn btn-primary" onclick="window.print()">${icon('print')}Print</button><button class="btn" data-act="title" data-key="print-back" data-autofocus>Back</button></div>
    <h2>Physical shelf activity \u2014 ${isNF ? 'Nonfiction' : 'Fiction'} (90 seconds)</h2>
    <ol><li>Cut out the spine labels. Shuffle them.</li><li>In pairs, line them up left to right as they would sit on a ${isNF ? 'nonfiction' : 'fiction'} shelf.</li><li>${rule}</li><li>Explain one placement out loud using its two neighbors.</li></ol>
    <div class="print-labels">${labels}</div>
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
  if (m === 'guide') { title = 'Stacksmith Field Guide'; body = guideModal(app); }
  return `<div class="modal-backdrop" data-modal-root>
    <div class="modal ${m === 'guide' ? 'modal-wide' : ''} on-paper" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head"><h2 id="modal-title" tabindex="-1">${esc(title)}</h2><button class="btn btn-small" data-act="close-modal" data-key="close-modal" aria-label="Close">${icon('close')}Close</button></div>
      ${body}
    </div>
  </div>`;
}

function catalogModal(app) {
  const recs = searchCatalog(app.catalog(), app.ui.query, app.ui.field);
  const card = app.data.settings.cardView;
  const req = requestForTrack(app.data.track);
  return `<div class="field"><label for="cat-q">Search by title or author</label><input id="cat-q" type="search" data-input="query" data-key="cat-q" data-autofocus value="${esc(app.ui.query)}" autocomplete="off" placeholder="${esc(req.placeholder || 'Try: bats, or Finn')}"></div>
    <div class="radio-row" role="radiogroup" aria-label="Search in">${[['any', 'Title or author'], ['title', 'Title'], ['author', 'Author']].map(([v, t]) => `<label><input type="radio" name="field" value="${v}" data-input="field" data-key="field-${v}" ${app.ui.field === v ? 'checked' : ''}>${t}</label>`).join('')}</div>
    <p class="small" aria-live="polite">${app.ui.query ? `${recs.length} record${recs.length === 1 ? '' : 's'} found.` : 'Type to search. Records show the exact printed call number.'}</p>
    ${recs.slice(0, 12).map((r) => `<dl class="record ${card ? 'cardview' : ''}">
      <dt>Title</dt><dd>${esc(r.title)}${r.copy ? ` (copy ${r.copy})` : ''}</dd>
      <dt>Author</dt><dd>${esc(r.author)}</dd>
      <dt>Call number</dt><dd><b class="big-call">${esc(formatCallNumber(r.callNumber))}</b></dd>
      <dt>Section</dt><dd>${esc(app.config.sectionNames[sectionOf(r.callNumber, app.config)] || 'Unknown')}</dd>
      <dt>Shelf range</dt><dd>${esc(r.shelfRange || '\u2014')}</dd>
      <dt>Availability</dt><dd>${availHTML(r.availability)}</dd>
    </dl>`).join('')}`;
}

function settingsModal(app) {
  const s = app.data.settings;
  const chk = (name, label, help) => `<label class="check"><input type="checkbox" name="${name}" data-input="setting" data-key="set-${name}" ${s[name] ? 'checked' : ''}>${esc(label)}</label>${help ? `<p class="check-help">${esc(help)}</p>` : ''}`;
  return `${chk('sound', 'Sound effects', 'Off by default. Everything is also shown as text.')}
    ${chk('readAloud', 'Read aloud', 'Automatically reads story pages, notebook tips, and forecasts using your device\u2019s built-in voice. Off by default.')}
    ${chk('reduceMotion', 'Reduce motion', 'Turns off flying books and flashing. The warning becomes a steady red glow.')}
    ${chk('magnifier', 'Large label lens', 'Shows the held book\u2019s spine label extra large.')}
    ${chk('cardView', 'Card catalog view', 'Shows catalog records as old-style index cards.')}
    <p class="small">Keyboard: Tab to move, Enter or Space to pick up and place, Esc to put down.</p>
    <div class="btn-row"><button class="btn" data-act="start-over" data-key="settings-start-over">${icon('rotate')}Switch section / Start over</button><button class="btn" data-act="modal" data-modal="teacher" data-key="settings-teacher">${icon('key')}Teacher tools</button></div>`;
}

function teacherModal(app) {
  const t = app.ui.teacherTab;
  const tabs = [['settings', 'Shelving rules'], ['jump', 'Lesson jump'], ['csv', 'Your catalog (CSV)'], ['progress', 'Progress'], ['print', 'Printables'], ['lab', 'Defense Lab']];
  let body = '';
  const cfg = app.config;
  if (t === 'settings') {
    const extra = app.data.teacher.extraPrefixes || {};
    body = `<p>Default sections are <b>Fiction (FIC)</b> and <b>Nonfiction (Dewey 000\u2013999)</b>. Add any extra local prefixes your library uses below.</p>
      <table class="data-table"><tr><th>Prefix</th><th>Section</th><th></th></tr>
      ${Object.entries(cfg.sections).map(([p, sec]) => `<tr><td><b>${esc(p)}</b></td><td>${esc(cfg.sectionNames[sec])}</td><td>${extra[p] ? `<button class="btn btn-small" data-act="remove-prefix" data-p="${esc(p)}" data-key="rm-${esc(p)}">Remove</button>` : 'built in'}</td></tr>`).join('')}
      <tr><td><b>000\u2013999</b></td><td>${esc(cfg.sectionNames[cfg.numericSection])}</td><td>built in (decimals compared digit by digit)</td></tr></table>
      <div class="btn-row" style="margin:8px 0"><label class="field" style="margin:0"><span>New prefix</span><input type="text" data-input="newprefix" data-key="newprefix" maxlength="5" value="${esc(app.ui.newPrefix || '')}"></label>
      <label class="field" style="margin:0"><span>Maps to</span><select data-input="newprefixsec" data-key="newprefixsec">${Object.entries(cfg.sectionNames).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <button class="btn" data-act="add-prefix" data-key="add-prefix">Add</button></div>
      <fieldset class="tfield"><legend>Identical call numbers</legend><div class="radio-row">
        <label><input type="radio" name="tb" value="none" data-input="tiebreak" ${app.data.teacher.tieBreak === 'none' ? 'checked' : ''}>Either order is fine (default)</label>
        <label><input type="radio" name="tb" value="title" data-input="tiebreak" ${app.data.teacher.tieBreak === 'title' ? 'checked' : ''}>Break ties by title (ignoring A, An, The)</label></div></fieldset>`;
  } else if (t === 'jump') {
    const jTrack = app.ui.teacherTrack || app.data.track || 'fiction';
    const isNF = jTrack === 'nonfiction';
    const stops = [
      ['round:r1', 'Round 1: Empty Cart (3 books)', isNF ? '3 spread-out Dewey hundreds on an empty cart' : '3 spread-out Fiction authors on an empty cart'],
      ['round:r2', 'Round 2: Empty Cart (4 books)', isNF ? '4 Dewey hundreds (004\u2013932) on an empty cart' : '4 Fiction authors on an empty cart'],
      ['round:r3', 'Round 3: Empty Cart (5 books)', isNF ? '5 hundreds & tens on an empty cart' : '5 authors with first shared letter on an empty cart'],
      ['round:r4', 'Round 4: Empty Cart (6 books)', isNF ? '6 first-decimal books (594\u2013599.4) on an empty cart' : '6 second-letter pairs on an empty cart'],
      ['round:r5', 'Round 5: Empty Cart (7 books)', isNF ? '7 decimal traps (599\u2013599.9) on an empty cart' : '7 near-match authors (MAB\u2013SMY) on an empty cart'],
      ['ready:1', 'Defend 1: Dog-Ear', 'Ready card & Dog-Ear entrance (empty-cart repairs)'],
      ['lookup', 'Catalog Lookup', isNF ? 'Look up \u201cBats at Dusk\u201d (599.4 / FIN)' : 'Look up \u201cThe Clockmaker\u2019s Cat\u201d (FIC / KOW)'],
      ['round:r6', 'Round 6: Stocked Shelf (5 books)', isNF ? 'Insert 5 books onto stocked 000\u2013999 shelf + quick check' : 'Insert 5 books onto stocked Fiction P\u2013T shelf + quick check'],
      ['round:r7', 'Round 7: Stocked Shelf (7 books)', isNF ? 'Insert 7 decimal books onto stocked 599s shelf' : 'Insert 7 near-matches onto stocked Fiction M\u2013S shelf'],
      ['ready:2', 'Defend 2: Chaos Whirlwind', 'Final Form guardian vs Chaos (stocked-shelf repairs)'],
      ['audit', 'Bonus: Shelf Audit', 'Spot 3 misplaced books (Fiction & Dewey)'],
    ];
    body = `<p>Jump straight to any skill beat for whole-class projector modeling. Choose Fiction or Nonfiction first:</p>
      <div class="audit-bar" role="group" aria-label="Lesson jump section" style="margin-bottom:8px">
        <button class="btn btn-small" data-act="teacher-track" data-track="fiction" data-key="ttrack-fiction" aria-pressed="${!isNF}">Fiction (FIC / A\u2013Z)</button>
        <button class="btn btn-small" data-act="teacher-track" data-track="nonfiction" data-key="ttrack-nonfiction" aria-pressed="${isNF}">Nonfiction (Dewey)</button>
      </div>
      <div class="jump-grid">${stops.map(([target, label, desc]) => `<button class="jump-btn" data-act="teacher-jump" data-target="${target}" data-track="${jTrack}" data-key="jump:${target}"><b>${esc(label)}</b><span>${esc(desc)}</span></button>`).join('')}</div>`;
  } else if (t === 'csv') {
    const c = app.ui.csv;
    body = `<p>Add your own catalog records. They appear in the catalog search tool so students can look up your real books. Nothing leaves this device. Do not include student or patron information.</p>
      <div class="btn-row"><button class="btn btn-small" data-act="csv-template" data-key="csv-template">${icon('download')}Download template</button>
      <label class="btn btn-small">${icon('upload')}Choose a CSV file<input type="file" accept=".csv,text/csv" data-input="csvfile" class="sr-only"></label></div>
      <div class="field" style="margin-top:8px"><label for="csv-text">Or paste CSV text</label><textarea id="csv-text" data-input="csv" data-key="csv-text">${esc(app.ui.csvText || '')}</textarea></div>
      <div class="btn-row"><button class="btn" data-act="csv-preview" data-key="csv-preview">Preview and check</button>${c?.records?.length ? `<button class="btn btn-primary" data-act="csv-use" data-key="csv-use">Use ${c.records.length} valid records</button>` : ''}</div>
      ${app.ui.csvSaved ? `<p>${icon('check')} Saved. Your records are now in the catalog search.</p>` : ''}
      ${c ? `<h3>Preview</h3>${c.errors.length ? `<ul class="err-list">${c.errors.map((e) => `<li>Row ${e.row}: ${esc(e.message)}</li>`).join('')}</ul>` : '<p>No errors.</p>'}
      ${c.warnings.length ? `<ul class="warn-list">${c.warnings.map((e) => `<li>Row ${e.row}: ${esc(e.message)}</li>`).join('')}</ul>` : ''}
      ${c.records.length ? `<table class="data-table"><tr><th>Title</th><th>Author</th><th>Call number</th><th>Shelf range</th><th>Availability</th></tr>${c.records.slice(0, 20).map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.author)}</td><td>${esc(formatCallNumber(r.callNumber))}</td><td>${esc(r.shelfRange)}</td><td>${esc(r.availability)}</td></tr>`).join('')}</table>` : ''}` : ''}`;
  } else if (t === 'progress') {
    const st = app.data.stats;
    const b = app.data.build;
    const rounds = ROUND_ORDER.map((r) => {
      const set = SETS[roundSetId(r, app.data.track)];
      return `<tr><td>${ROUND_LABEL[r]}: ${esc(set.title)}</td><td colspan="2">${partsBuilt(b, r)} of ${ROUNDS[r].count} books</td></tr>`;
    }).join('');
    const fights = [1, 2].map((n) => `<tr><td>Defend ${n}: ${esc(FIGHT_TEXT[n].name)}</td><td colspan="2">${app.data.fights[n]?.won ? `Defended in ${app.data.fights[n].moves} turns` : 'Not yet'}</td></tr>`).join('');
    body = `<p>This session (${esc(trackLabel(app.data.track))} Wing), on this device only. Nothing is sent anywhere.</p>
      <table class="data-table"><tr><th>Skill</th><th>Right</th><th>To fix</th></tr>
      <tr><td>Order choices (cart &amp; shelf)</td><td>${st.order.right}</td><td>${st.order.wrong}</td></tr>
      <tr><td>Catalog lookups</td><td>${st.lookups.right}</td><td>${st.lookups.wrong}</td></tr>
      <tr><td>Explanations</td><td>${st.explain.right}</td><td>${st.explain.wrong}</td></tr>
      <tr><td>Hints used</td><td colspan="2">${st.hints}</td></tr>
      <tr><td>Repair books placed</td><td colspan="2">${st.repairs}</td></tr>
      <tr><td>Bonus shelf audits cleared</td><td colspan="2">${st.audits || 0}</td></tr>
      ${rounds}${fights}
      <tr><td>Stacksmith</td><td colspan="2">${b.frame ? esc(`${b.name || 'Unnamed'}, ${typeName(b.frame, b.core)}`) : 'Not built yet'}</td></tr></table>
      <div class="btn-row" style="margin-top:10px"><button class="btn" data-act="export" data-key="export">${icon('download')}Export progress file</button>
      <label class="btn">${icon('upload')}Import progress file<input type="file" accept=".json,application/json" data-input="savefile" class="sr-only"></label>
      <button class="btn btn-danger-outline" data-act="reset" data-key="reset">${icon('remove')}Erase progress</button></div>`;
  } else if (t === 'print') {
    body = `<p>A 90-second paper version: cut-out spine labels for pairs to order and explain. Works with no devices.</p>
      <div class="btn-row"><button class="btn btn-primary" data-act="print" data-key="print">${icon('print')}Open printable labels</button>
      <button class="btn" data-act="print-card" data-key="print-card" ${app.data.build.frame ? '' : 'aria-disabled="true"'}>${icon('card')}This student\u2019s Bot Card</button></div>`;
  } else if (t === 'lab') {
    body = `<p>Try any of the ${FRAMES.length * CORES.length * ATTACKS.length * DEFENSES.length} guardian builds (${FRAMES.length} frames \u00d7 ${CORES.length} cores \u00d7 ${ATTACKS.length} strikes \u00d7 ${DEFENSES.length} defenses) to defend the library against Dog-Ear or Chaos. Repairs can be auto-completed. Every build is tested to win in a similar number of moves.</p><div class="btn-row"><button class="btn btn-primary" data-act="lab" data-key="lab-open">Open the Defense Lab</button><button class="btn" data-act="modal" data-modal="guide" data-key="lab-guide">${icon('book')}Open Field Guide</button></div>`;
  }
  return `<div class="teacher-tabs" role="tablist">${tabs.map(([id, label]) => `<button class="btn btn-small" role="tab" aria-selected="${t === id}" data-act="teacher-tab" data-tab="${id}" data-key="ttab-${id}">${esc(label)}</button>`).join('')}</div>${body}`;
}

function guideModal(app) {
  const stance = app.ui.guideStance || STANCE_POOL[0];
  const p2 = Boolean(app.ui.guidePhase2);
  const archLabels = { heavy: 'Heavy', agile: 'Agile', precision: 'Precision' };
  const bots = FRAMES.map((f, i) => {
    const prof = combatKineticProfile(f.id);
    const core = CORES[i % CORES.length];
    return `<article class="guide-card">
      <div class="guide-art bot-stage" data-archetype="${prof.archetype}" data-stance="${stance}" data-idle-frame="0">
        <div class="guide-wrap">${framePreview(f.id, core.id, app.data.build.trim || 'brass')}</div>
      </div>
      <div class="guide-meta">
        <span class="guide-pill is-${prof.archetype}">${archLabels[prof.archetype] || 'Balanced'}</span>
        <h3>${esc(f.name)}</h3>
        <p class="small"><b>${esc(f.trait)}:</b> ${esc(f.does)}</p>
      </div>
    </article>`;
  }).join('');

  const foes = [
    {
      n: 1,
      name: 'Dog-Ear',
      tag: 'Defend 1 \u00b7 Midnight Stacks',
      note: 'A crooked book creature conjured out of loose bindings by Chaos. Rattles faster below half strength.',
      p2Label: p2 ? 'Rattled Phase II' : 'Normal',
    },
    {
      n: 2,
      name: 'Chaos',
      tag: 'Defend 2 \u00b7 Dawn Whirlwind',
      note: 'A towering paper whirlwind with orbiting open storybooks. Escalates into Midnight Vortex below half strength.',
      p2Label: p2 ? 'Midnight Vortex (Phase II)' : 'Normal',
    },
  ].map((m) => `<article class="guide-card guide-foe ${p2 ? 'is-phase2' : ''}">
    <div class="guide-art foe-stage ${m.n === 2 ? 'is-major-boss' : ''} ${p2 ? 'is-phase2' : ''}" data-stance="${stance}">
      <div class="guide-wrap">${renderFoe(m.n, { mood: 'idle', id: `guide-foe-${m.n}` })}</div>
    </div>
    <div class="guide-meta">
      <span class="guide-pill is-boss">${esc(m.tag)}</span>
      <h3>${esc(m.name)} <span class="small">(${esc(m.p2Label)})</span></h3>
      <p class="small">${esc(m.note)}</p>
    </div>
  </article>`).join('');

  return `<p>Ms. Vale\u2019s illuminated notes on all ${FRAMES.length} book-automaton forms and the two midnight Chaos creatures.</p>
    <div class="btn-row guide-controls">
      <button class="btn btn-primary" data-act="guide-pose" data-key="guide-pose" data-autofocus>${icon('rotate')}Stance: ${esc(cap(stance))}</button>
      <button class="btn ${p2 ? 'btn-brass' : ''}" data-act="guide-phase2" data-key="guide-phase2" aria-pressed="${p2}">${icon('sparkle')}Chaos creatures: ${p2 ? 'Phase II' : 'Phase I'}</button>
    </div>
    <h3 class="guide-heading">Book Automatons (${FRAMES.length} Forms)</h3>
    <div class="guide-grid">${bots}</div>
    <h3 class="guide-heading">Midnight Chaos Creatures</h3>
    <div class="guide-grid guide-foe-grid">${foes}</div>`;
}
