// App controller: one state object, pure logic modules underneath, a render
// pass on every change, and local autosave. No network calls.

import { BOOKS, SETS, REQUESTS, DEWEY_AUDIT_IDS, catalogRecords } from '../data/books.js';
import { KIT_BY_ID, STARTER_BODIES, BODY_BY_ID } from '../data/roster.js';
import { DUEL_INTRO } from '../data/story.js';
import { makeConfig, sectionOf, compareInSection, formatCallNumber, parseCallNumber } from '../logic/callnumber.js';
import {
  createShelfState, placeBook, returnToCart, correctlyPlaced, checkShelf, hintFor, isPlacementCorrect,
  explainQuiz, makeAudit, liveAnchors,
} from '../logic/shelf.js';
import { createLedger, awardEcho, lockSet, chooseReward, sanitizeLedger, echoCount } from '../logic/rewards.js';
import * as WS from '../logic/workshop.js';
import { createDuel, takeTurn, listOptions } from '../logic/duel.js';
import { loadSave, writeSave, clearSave, exportSave, importSave, memoryStorage } from '../logic/save.js';
import { validateCatalogCSV, csvTemplate } from '../logic/catalog.js';
import { setSound, play } from './audio.js';
import { renderApp } from './views.js';
import { resumable } from './resume.js';

const SET_IDS = new Set(Object.keys(SETS));

function freshData() {
  return {
    step: 'title',
    ledger: createLedger(),
    shelves: {},
    sort: { stage: 0, placed: {}, locked: false },
    workshop: WS.createWorkshop(null),
    kits: [],
    loadout: null,
    stats: { section: { right: 0, wrong: 0 }, order: { right: 0, wrong: 0 }, hints: 0, lookups: { right: 0, wrong: 0 }, explain: { right: 0, wrong: 0 } },
    settings: { sound: false, reduceMotion: false, magnifier: false, cardView: false },
    flags: {},
    duelWins: {},
    teacher: { tieBreak: 'none', extraPrefixes: {}, auditSource: 'fiction', customRecords: null, seed: 11 },
  };
}

export class App {
  constructor(root, live, storage) {
    this.root = root;
    this.live = live;
    this.storage = storage || safeStorage();
    const { data, notice } = loadSave(this.storage);
    this.data = data ? { ...freshData(), ...data } : freshData();
    this.data.ledger = sanitizeLedger(this.data.ledger, new Set(Object.keys(BOOKS)), SET_IDS);
    this.data.step = resumable(this.data.step);
    this.ui = {
      notice, held: null, heldEcho: null, hintLevel: {}, feedback: null, wsMsg: null, tab: 'library', modal: null,
      cold: 0, query: '', field: 'any', flights: [], duel: null, quiz: null, csv: null, teacherTab: 'settings', walking: false, highlight: [],
    };
    setSound(this.data.settings.sound);
    this.extraBooks = {};
    this.rebuildCustomBooks();
    this.bind();
    this.render();
  }

  // ---------- derived ----------
  get config() {
    return makeConfig({ tieBreak: this.data.teacher.tieBreak, sections: this.data.teacher.extraPrefixes || {} });
  }
  get books() { return { ...BOOKS, ...this.extraBooks }; }

  rebuildCustomBooks() {
    this.extraBooks = {};
    for (const r of this.data.teacher.customRecords || []) {
      this.extraBooks[r.id] = { ...r, color: '#4a5560', thickness: 2, blurb: '' };
    }
  }

  catalog() {
    const overrides = {};
    // Story: Owls of Blackwater reads UNFINDABLE until it is correctly shelved.
    const riv = this.data.shelves.fiction;
    const rivShelved = riv && isPlacementCorrect(riv, 'f-riv', BOOKS, this.config);
    overrides['f-riv'] = rivShelved ? 'on_shelf' : 'unfindable';
    for (const setId of ['fiction', 'fiction2', 'dewey1', 'dewey2']) {
      const sh = this.data.shelves[setId];
      if (!sh) continue;
      for (const id of SETS[setId].cart) {
        if (id !== 'f-riv' && isPlacementCorrect(sh, id, BOOKS, this.config)) overrides[id] = 'on_shelf';
      }
    }
    return catalogRecords(overrides);
  }

  pieces() {
    const out = {};
    for (const id of Object.keys(this.data.ledger.echoes)) {
      const b = this.books[id];
      if (b) {
        const lines = parseCallNumber(b.callNumber);
        const short = /^\d/.test(lines[0] || '') ? lines[0] : (lines[1] || lines[0] || '');
        out[id] = { id, color: b.color, thickness: b.thickness, label: formatCallNumber(b.callNumber), short };
      }
    }
    return out;
  }

  ownedEchoes() { return Object.keys(this.data.ledger.echoes); }

  // ---------- shelf sets ----------
  ensureShelf(setId) {
    const d = this.data;
    if (d.shelves[setId]) return d.shelves[setId];
    if (setId === 'fiction' || setId === 'fiction2' || setId === 'dewey1' || setId === 'dewey2') {
      d.shelves[setId] = createShelfState({ shelf: SETS[setId].anchors, cart: SETS[setId].cart });
    } else if (setId === 'audit' || setId === 'dewey3') {
      const src = d.teacher.auditSource;
      let order = SETS[setId].order;
      let culprits = SETS[setId].culprits;
      if (setId === 'audit' && (src === 'dewey' || (src === 'custom' && d.teacher.customRecords?.length >= 8))) {
        const ids = src === 'dewey' ? DEWEY_AUDIT_IDS : d.teacher.customRecords.map((r) => r.id);
        const sameSection = src === 'dewey' ? ids : this.largestSection(ids);
        const count = Math.min(10, Math.floor((sameSection.length - 2) / 2));
        const a = makeAudit(sameSection, this.books, this.config, d.teacher.seed || 11, count);
        order = a.order;
        culprits = a.culprits;
      }
      d.shelves[setId] = createShelfState({ shelf: order, cart: [], anchors: order.filter((id) => !culprits.includes(id)), eligible: culprits });
      d.flags[`${setId}Culprits`] = culprits;
      if (setId === 'audit') d.flags.auditCulprits = culprits;
    }
    return d.shelves[setId];
  }

  largestSection(ids) {
    const groups = {};
    for (const id of ids) {
      const s = sectionOf(this.books[id].callNumber, this.config);
      (groups[s] ||= []).push(id);
    }
    return Object.values(groups).sort((a, b) => b.length - a.length)[0].slice(0, 16);
  }

  activeSetId() {
    const s = this.data.step;
    if (['fiction', 'fiction2', 'audit', 'dewey1', 'dewey2', 'dewey3'].includes(s)) return s;
    return null;
  }

  /** Award echoes for any eligible book now correctly placed. One per book, ever. */
  collectEchoes(setId) {
    const shelf = this.data.shelves[setId];
    if (!shelf) return;
    for (const id of correctlyPlaced(shelf, this.books, this.config)) this.giveEcho(setId, id);
  }

  giveEcho(setId, bookId) {
    const r = awardEcho(this.data.ledger, setId, bookId);
    if (!r.awarded) return;
    this.data.ledger = r.ledger;
    this.ui.flights.push(bookId);
    this.ui.echoPulse = true;
    play('chime');
    const n = this.ownedEchoes().length;
    this.announce(`Echo copy of ${formatCallNumber(this.books[bookId].callNumber)} arrived in the workshop. ${n} echo${n === 1 ? '' : 'es'} total.`);
    if (!this.data.flags.firstEcho) {
      this.data.flags.firstEcho = true;
      this.ui.wsMsg = 'first-echo';
    }
  }

  // ---------- events ----------
  bind() {
    this.root.addEventListener('click', (e) => {
      if (e.target.hasAttribute?.('data-modal-root')) { this.closeModal(); return; }
      const t = e.target.closest('[data-act]');
      if (!t || t.disabled || t.getAttribute('aria-disabled') === 'true') return;
      e.preventDefault();
      this.ui.fromPointer = e.detail > 0;
      this.act(t.dataset.act, t.dataset, t);
    });
    this.root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.input === 'query') { this.ui.query = t.value; this.render(); }
      if (t.dataset.input === 'csv') { this.ui.csvText = t.value; }
      if (t.dataset.input === 'newprefix') { this.ui.newPrefix = t.value; }
    });
    this.root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.input === 'field') { this.ui.field = t.value; this.render(); }
      if (t.dataset.input === 'setting') { this.data.settings[t.name] = t.checked; if (t.name === 'sound') setSound(t.checked); this.save(); this.render(); }
      if (t.dataset.input === 'newprefixsec') { this.ui.newPrefixSection = t.value; }
      if (t.dataset.input === 'tiebreak') { this.data.teacher.tieBreak = t.value; this.save(); this.render(); }
      if (t.dataset.input === 'auditsrc') { this.data.teacher.auditSource = t.value; if (!this.data.ledger.sets.audit) delete this.data.shelves.audit; this.save(); this.render(); }
      if (t.dataset.input === 'csvfile' && t.files?.[0]) {
        t.files[0].text().then((txt) => { this.ui.csvText = txt; this.previewCSV(); });
      }
      if (t.dataset.input === 'savefile' && t.files?.[0]) {
        t.files[0].text().then((txt) => this.importProgress(txt));
      }
      if (t.dataset.input === 'lab') { this.ui.lab = { ...(this.ui.lab || {}), [t.name]: t.value }; this.startLab(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.ui.modal) { this.closeModal(); return; }
        if (this.ui.held || this.ui.heldEcho) { this.ui.held = null; this.ui.heldEcho = null; this.announce('Put down.'); this.render(); }
      }
    });
  }

  act(name, ds, el) {
    const fn = this[`on_${name.replace(/-/g, '_')}`];
    if (!fn) { console.warn('No handler', name); return; }
    this.ui.lastActKey = el?.dataset?.key || null;
    fn.call(this, ds, el);
    this.save();
    this.render();
  }

  announce(text) {
    if (!this.live) return;
    this.live.textContent = '';
    setTimeout(() => { this.live.textContent = text; }, 30);
  }

  save() { writeSave(this.storage, this.data); }

  go(step) {
    if (step === 'title' && this.data.step !== 'title') this.data.resumeStep = resumable(this.data.step);
    this.data.step = step;
    this.ui.held = null;
    this.ui.heldEcho = null;
    this.ui.feedback = null;
    this.ui.highlight = [];
    this.ui.quiz = null;
    this.ui.focusMain = true;
    if (['fiction', 'fiction2', 'audit', 'dewey1', 'dewey2', 'dewey3'].includes(step)) this.ensureShelf(step);
    window.scrollTo?.(0, 0);
  }

  // ---------- navigation ----------
  on_start() {
    if (this.data.step === 'title') this.go(this.data.flags.coldDone ? 'fiction' : 'cold');
  }
  on_resume_saved() {
    const s = resumable(this.data.resumeStep || 'fiction');
    this.go(s === 'title' ? (this.data.flags.coldDone ? 'fiction' : 'cold') : s);
  }
  on_cold_next() {
    if (this.ui.cold < 2) { this.ui.cold += 1; play('page'); this.ui.focusMain = true; return; }
    this.data.flags.coldDone = true;
    this.go('fiction');
  }
  on_cold_skip() { this.data.flags.coldDone = true; this.go('fiction'); }
  on_tab(ds) { this.ui.tab = ds.tab; if (ds.tab === 'workshop') this.ui.wsSeen = this.ownedEchoes().length; }
  on_modal(ds) { this.ui.modal = ds.modal; this.ui.returnFocus = this.ui.lastActKey; if (ds.modal === 'catalog') this.data.flags.openedCatalog = true; }
  on_close_modal() { this.closeModal(); }
  closeModal() { this.ui.modal = null; this.ui.restoreKey = this.ui.returnFocus; this.render(); }
  on_toggle_sound() { this.data.settings.sound = !this.data.settings.sound; setSound(this.data.settings.sound); play('soft'); }
  on_title() { this.go('title'); }

  // ---------- shelving ----------
  on_pick(ds) {
    const id = ds.id;
    const setId = this.activeSetId();
    if (!setId || this.data.ledger.sets[setId]) return;
    const audit = setId === 'audit' || setId === 'dewey3';
    const shelf = this.data.shelves[setId];
    if (!audit && liveAnchors(shelf).includes(id)) return;
    if (this.ui.held === id) { this.ui.held = null; this.announce('Put down.'); return; }
    this.ui.held = id;
    this.ui.feedback = null;
    play('page');
    const b = this.books[id];
    this.announce(`Holding ${formatCallNumber(b.callNumber)}, ${b.title}. Choose a gap on the shelf.`);
    if (setId === 'fiction' && id === SETS.fiction.tutorialBook && !this.data.flags.coachPlaced) this.data.flags.coachPicked = true;
    this.ui.focusFirstGap = true;
  }

  on_place(ds) {
    const setId = this.activeSetId();
    const id = this.ui.held;
    if (!setId || !id) return;
    const audit = setId === 'audit' || setId === 'dewey3';
    const gap = Number(ds.gap);
    const before = this.data.shelves[setId];
    const wasEligibleCorrect = before.eligible.includes(id) && isPlacementCorrect(before, id, this.books, this.config);
    this.data.shelves[setId] = placeBook(before, id, gap);
    const shelf = this.data.shelves[setId];
    this.ui.held = null;
    this.ui.justPlaced = id;
    play('click');
    const b = this.books[id];
    const ok = shelf.eligible.includes(id) ? isPlacementCorrect(shelf, id, this.books, this.config) : null;
    if (ok !== null && !wasEligibleCorrect) this.data.stats.order[ok ? 'right' : 'wrong'] += 1;
    const had = Boolean(this.data.ledger.echoes[id]);
    // Audits give no feedback until Check Shelf, so their echoes wait too.
    if (!audit) this.collectEchoes(setId);
    else if (!(this.data.flags[`${setId}Touched`] || []).includes(id)) {
      this.data.flags[`${setId}Touched`] = [...(this.data.flags[`${setId}Touched`] || []), id];
    }
    const left = shelf.order[shelf.order.indexOf(id) - 1];
    const right = shelf.order[shelf.order.indexOf(id) + 1];
    const where = `between ${left ? formatCallNumber(this.books[left].callNumber) : 'the start'} and ${right ? formatCallNumber(this.books[right].callNumber) : 'the end'}`;
    if (ok === true && !audit) {
      this.ui.feedback = { kind: 'success', text: had ? `${formatCallNumber(b.callNumber)} is ${where}. (Its echo was already sent.)` : `${formatCallNumber(b.callNumber)} fits ${where}. An echo copy is on its way to the workshop.` };
    } else if (ok === false && !audit) {
      this.ui.feedback = { kind: 'error', text: `${formatCallNumber(b.callNumber)} is ${where}, and no echo came. Compare its label with both neighbors, or ask for a hint.` };
    } else {
      this.ui.feedback = { kind: 'info', text: `Placed ${where}.` };
    }
    this.announce(this.ui.feedback.text);
    if (setId === 'fiction' && id === SETS.fiction.tutorialBook && ok && !this.data.flags.tutorialQuiz) {
      this.data.flags.coachPlaced = true;
      this.ui.quiz = { kind: 'tutorial', ...explainQuiz(shelf, id, this.books, this.config) };
      this.ui.focusQuiz = true;
    }
    if (setId === 'fiction') this.maybeRequest();
    this.ui.restoreKey = `pick:${id}`;
  }

  maybeRequest() {
    const shelf = this.data.shelves.fiction;
    const placed = SETS.fiction.cart.filter((x) => shelf.order.includes(x)).length;
    if (placed >= 3 && !this.data.flags.lantern) this.data.flags.lantern = 'open';
  }

  on_unshelve() {
    const setId = this.activeSetId();
    const id = this.ui.held;
    if (!setId || !id || setId === 'audit' || setId === 'dewey3') return;
    this.data.shelves[setId] = returnToCart(this.data.shelves[setId], id);
    this.ui.held = null;
    this.announce('Back on the cart.');
  }

  on_hint() {
    const setId = this.activeSetId();
    if (!setId || setId === 'audit' || setId === 'dewey3') return;
    const shelf = this.data.shelves[setId];
    const id = this.ui.held || shelf.cart[0] || shelf.eligible.find((x) => !isPlacementCorrect(shelf, x, this.books, this.config));
    if (!id) { this.ui.feedback = { kind: 'info', text: 'Every book is placed. Use Check Shelf.' }; return; }
    const level = Math.min(3, (this.ui.hintLevel[id] || 0) + 1);
    this.ui.hintLevel[id] = level;
    this.data.stats.hints += 1;
    const h = hintFor(shelf, id, level, this.books, this.config);
    this.ui.highlight = h.highlight;
    this.ui.feedback = { kind: 'info', text: `Hint ${level} of 3 for ${formatCallNumber(this.books[id].callNumber)}: ${h.text}` };
    this.announce(this.ui.feedback.text);
  }

  on_check_shelf() {
    const setId = this.activeSetId();
    if (!setId) return;
    const audit = setId === 'audit' || setId === 'dewey3';
    if (setId === 'fiction' && this.data.flags.lantern === 'open') {
      this.ui.feedback = { kind: 'info', text: 'Answer the note from the patron first.' };
      return;
    }
    const shelf = this.data.shelves[setId];
    const res = checkShelf(shelf, this.books, this.config);
    if (!res.ok && audit) {
      // No hints on an audit: say how many are still wrong, never which ones.
      const left = shelf.eligible.filter((id) => !isPlacementCorrect(shelf, id, this.books, this.config)).length || 1;
      const tip = setId === 'dewey3' ? 'Compare the Dewey decimals digit by digit after the point.' : 'Read the labels left to right and look for one that breaks the A to Z run.';
      this.ui.feedback = { kind: 'error', text: `${left} book${left === 1 ? ' is' : 's are'} still out of place. ${tip}` };
      this.ui.highlight = [];
      this.ui.problem = null;
      play('soft');
      this.announce(this.ui.feedback.text);
      return;
    }
    if (!res.ok) {
      this.ui.feedback = { kind: 'error', text: res.problem.message };
      this.ui.highlight = [res.problem.bookId, res.problem.otherId].filter(Boolean);
      this.ui.problem = res.problem.bookId;
      play('soft');
      this.announce(res.problem.message);
      return;
    }
    this.ui.problem = null;
    this.ui.highlight = [];
    if (audit && !this.data.flags[`${setId}Explained`]) {
      const culprits = this.data.flags[`${setId}Culprits`];
      const target = culprits?.includes(SETS[setId].explainBook) ? SETS[setId].explainBook : culprits?.[0];
      this.ui.quiz = { kind: setId, bookId: target, ...explainQuiz(shelf, target, this.books, this.config) };
      this.ui.focusQuiz = true;
      this.ui.feedback = { kind: 'success', text: 'The shelf reads in order. One last thing: explain one placement.' };
      return;
    }
    this.completeSet(setId);
  }

  completeSet(setId) {
    if (setId === 'audit' || setId === 'dewey3') this.collectEchoes(setId);
    const r = lockSet(this.data.ledger, setId);
    this.data.ledger = r.ledger;
    play('chime');
    if (SETS[setId]?.rewardChoices) {
      this.announce('Set mastered. Choose a power kit.');
      this.go(`reward:${setId}`);
      return;
    }
    const next = { fiction2: 'audit', dewey1: 'dewey2', dewey2: 'dewey3' }[setId];
    if (next) {
      this.announce(`${SETS[setId].title} complete. Moving to ${SETS[next].title}.`);
      this.go(next);
      this.ui.feedback = { kind: 'success', text: `${SETS[setId].title} complete! Next: ${SETS[next].title}.` };
    }
  }

  on_quiz(ds) {
    const q = this.ui.quiz;
    if (!q) return;
    const opt = q.options.find((o) => o.id === ds.id);
    if (!opt) return;
    this.data.stats.explain[opt.correct ? 'right' : 'wrong'] += 1;
    if (!opt.correct) {
      q.wrong = ds.id;
      this.ui.feedback = {
        kind: 'error',
        text: opt.id === 'title' ? 'Call numbers file by author or Dewey number, not the title.'
          : opt.id === 'color' ? 'Spine colors are just covers. The label decides.'
          : q.kind === 'dewey3' ? 'Compare the decimal digits one at a time after the point, not as whole numbers.'
          : 'Look again: which letter is the first one that differs from the neighbors?',
      };
      return;
    }
    if (q.kind === 'tutorial') {
      this.data.flags.tutorialQuiz = true;
      this.ui.quiz = null;
      this.ui.feedback = { kind: 'success', text: 'Exactly. The first letter that differs decides. You have the rest of the cart.' };
    } else if (q.kind === 'audit' || q.kind === 'dewey3') {
      this.data.flags[`${q.kind}Explained`] = true;
      this.ui.quiz = null;
      this.completeSet(q.kind);
    }
  }

  // ---------- catalog requests ----------
  on_request_answer(ds) {
    const reqId = ds.req;
    const req = REQUESTS[reqId];
    const ok = ds.id === req.correct;
    this.data.stats.lookups[ok ? 'right' : 'wrong'] += 1;
    if (!ok) {
      this.ui.feedback = { kind: 'error', text: `Check the record again. ${ds.id === 'title' ? 'Fiction is shelved by author, not title.' : 'Read the availability line for each copy.'}` };
      return;
    }
    play('chime');
    if (reqId === 'lantern') {
      this.data.flags.lantern = 'done';
      this.ui.feedback = { kind: 'success', text: req.why };
    } else if (reqId === 'fern') {
      this.data.flags.fern = 'done';
      this.go('mixed:sort');
      this.ui.feedback = { kind: 'success', text: req.why };
    }
  }

  // ---------- mixed cart sorting ----------
  sortStage() {
    const stages = SETS.mixed.sortStages;
    const idx = Math.min(stages.length - 1, Math.max(0, this.data.sort.stage || 0));
    return { idx, total: stages.length, ...stages[idx] };
  }
  on_pick_sort(ds) {
    if (this.data.sort.locked) return;
    this.ui.held = this.ui.held === ds.id ? null : ds.id;
    if (this.ui.held) {
      const b = BOOKS[ds.id];
      this.announce(`Holding ${formatCallNumber(b.callNumber)}, ${b.title}. Choose a section.`);
      this.ui.focusFirstBin = true;
    }
  }
  on_bin(ds) {
    const id = this.ui.held;
    if (!id || this.data.sort.locked) return;
    const correct = sectionOf(BOOKS[id].callNumber, this.config);
    const ok = ds.bin === correct;
    const prev = this.data.sort.placed[id];
    this.data.sort.placed = { ...this.data.sort.placed, [id]: ds.bin };
    if (prev !== ds.bin) this.data.stats.section[ok ? 'right' : 'wrong'] += 1;
    this.ui.held = null;
    play('click');
    const name = this.config.sectionNames[ds.bin];
    if (ok) this.giveEcho('mixed', id);
    this.ui.feedback = ok
      ? { kind: 'success', text: `${formatCallNumber(BOOKS[id].callNumber)} goes to ${name}.` }
      : { kind: 'error', text: `${formatCallNumber(BOOKS[id].callNumber)} is in ${name}, and no echo came. Read the first line of the spine.` };
    this.announce(this.ui.feedback.text);
    this.ui.restoreKey = `pick-sort:${id}`;
  }
  on_check_sort() {
    const st = this.sortStage();
    const cart = st.cart;
    const unplaced = cart.filter((id) => !this.data.sort.placed[id]);
    if (unplaced.length) { this.ui.feedback = { kind: 'error', text: `${unplaced.length} book${unplaced.length > 1 ? 's are' : ' is'} still on the cart.` }; return; }
    const wrong = cart.find((id) => this.data.sort.placed[id] !== sectionOf(BOOKS[id].callNumber, this.config));
    if (wrong) {
      const b = BOOKS[wrong];
      const sec = sectionOf(b.callNumber, this.config);
      const first = parseCallNumber(b.callNumber)[0];
      this.ui.feedback = { kind: 'error', text: `${formatCallNumber(b.callNumber)} is not in the right section. Its first line, ${first}, means ${this.config.sectionNames[sec]}.${sec === 'biography' ? ' Biographies file by the person the book is about.' : ''}` };
      this.ui.highlight = [wrong];
      return;
    }
    this.ui.highlight = [];
    this.ui.held = null;
    play('chime');
    if (st.idx + 1 < st.total) {
      this.data.sort.stage = st.idx + 1;
      const next = this.sortStage();
      this.ui.focusMain = true;
      this.ui.feedback = { kind: 'success', text: `Round ${st.idx + 1} sorted! Next up: ${next.label}.` };
      this.announce(this.ui.feedback.text);
      return;
    }
    this.data.sort.locked = true;
    this.go('dewey1');
    this.ui.feedback = { kind: 'success', text: 'All three mixed carts sorted! Now step into the Dewey Decimal Wing: Hundreds & Tens.' };
  }

  // ---------- rewards ----------
  on_choose_kit(ds) {
    const setId = ds.set;
    const r = chooseReward(this.data.ledger, setId, ds.kit, SETS[setId].rewardChoices);
    if (!r.chosen) return;
    this.data.ledger = r.ledger;
    if (!this.data.kits.includes(ds.kit)) this.data.kits = [...this.data.kits, ds.kit];
    if (!this.data.loadout) this.data.loadout = ds.kit;
    play('chime');
    this.announce(`${KIT_BY_ID[ds.kit].name} kit added to your Stacksmith's move deck.`);
    if (setId === 'fiction') this.go('duel-intro:1');
    else if (setId === 'audit') this.go('mixed:request');
    else if (setId === 'dewey3') this.go('loadout');
  }

  // ---------- workshop ----------
  on_body(ds) {
    if (!BODY_BY_ID[ds.body]) return;
    this.data.workshop = WS.setBody(this.data.workshop, ds.body);
    this.ui.wsMsg = this.data.flags.walkHint ? null : 'walk';
    play('click');
    this.announce(`${BODY_BY_ID[ds.body].name} frame on the bench. ${BODY_BY_ID[ds.body].rule}`);
  }
  on_change_body() { this.ui.chooseBody = !this.ui.chooseBody; }
  on_pick_echo(ds) {
    this.ui.heldEcho = this.ui.heldEcho === ds.id ? null : ds.id;
    if (this.ui.heldEcho) { this.announce(`Holding echo of ${this.pieces()[ds.id]?.label}. Choose a snap point.`); this.ui.focusFirstSnap = true; }
  }
  on_snap(ds) {
    const ws = this.data.workshop;
    if (this.ui.heldEcho) {
      if (!WS.canPlace(ws, this.ui.heldEcho, ds.snap)) { this.ui.wsMsg = 'That snap point holds two pieces already.'; return; }
      this.data.workshop = WS.placePart(ws, this.ui.heldEcho, ds.snap);
      const label = BODY_BY_ID[ws.body].snaps.find((s) => s.id === ds.snap)?.label;
      this.announce(`Snapped onto ${label}.`);
      this.ui.heldEcho = null;
      play('click');
      if (WS.canWalk(this.data.workshop) && !this.data.flags.firstStep) this.ui.wsMsg = 'ready-walk';
      return;
    }
    const top = (ws.parts[ds.snap] || []).slice(-1)[0];
    if (top) { this.ui.heldEcho = top; this.announce('Picked up that piece. Choose another snap point, rotate, or remove it.'); }
  }
  on_rotate() { if (this.ui.heldEcho) { this.data.workshop = WS.rotatePart(this.data.workshop, this.ui.heldEcho); this.announce('Rotated.'); } }
  on_remove_part() { if (this.ui.heldEcho) { this.data.workshop = WS.removePart(this.data.workshop, this.ui.heldEcho); this.ui.heldEcho = null; this.announce('Back in the tray.'); } }
  on_undo_ws() { this.data.workshop = WS.undo(this.data.workshop); this.ui.heldEcho = null; this.announce('Undone.'); }
  on_test_step() {
    if (!WS.canWalk(this.data.workshop)) return;
    this.data.flags.firstStep = true;
    this.ui.walking = true;
    this.ui.wsMsg = 'walked';
    play('thunk');
    this.announce('Your Stacksmith takes two careful steps. It works.');
    setTimeout(() => { this.ui.walking = false; this.render(); }, 2600);
  }

  // ---------- loadout ----------
  on_loadout(ds) { if (this.data.kits.includes(ds.kit)) { this.data.loadout = ds.kit; this.announce(`${KIT_BY_ID[ds.kit].name} equipped.`); } }
  on_to_duel2() { this.go('duel-intro:2'); }

  // ---------- duels ----------
  on_begin_duel(ds) {
    const n = Number(ds.n);
    if (!this.data.workshop.body) { this.ui.feedback = { kind: 'error', text: 'Choose a body for your Stacksmith first.' }; return; }
    const intro = DUEL_INTRO[n];
    this.ui.duel = { n, state: createDuel({ scenario: intro.scenario, body: this.data.workshop.body, kit: this.data.loadout, script: intro.script, seed: 7 + n }), group: null, option: null, log: [], events: [] };
    this.go(`duel:${n}`);
    this.announce(`Duel begins. ${intro.body}`);
  }
  on_duel_group(ds) {
    const d = this.ui.duel;
    if (!d) return;
    d.group = ds.group;
    d.option = null;
    d.preview = null;
    const opts = listOptions(d.state).filter((o) => o.group === ds.group);
    if (opts.length === 1) {
      d.option = 0;
      const res = takeTurn(d.state, opts[0].action);
      d.preview = { label: opts[0].label, events: res.events, status: res.state.status };
      this.announce(`Preview: ${res.events.join(' ')}`);
      this.ui.focusConfirm = true;
    } else {
      this.ui.focusFirstOption = true;
    }
  }
  on_duel_option(ds) {
    const d = this.ui.duel;
    if (!d) return;
    const opts = listOptions(d.state).filter((o) => o.group === d.group);
    const o = opts[Number(ds.i)];
    if (!o) return;
    d.option = Number(ds.i);
    const res = takeTurn(d.state, o.action);
    d.preview = { label: o.label, events: res.events, status: res.state.status };
    this.announce(`Preview: ${res.events.join(' ')}`);
    this.ui.focusConfirm = true;
  }
  on_duel_cell(ds) {
    const d = this.ui.duel;
    if (!d || !d.group) return;
    const opts = listOptions(d.state).filter((o) => o.group === d.group);
    const i = opts.findIndex((o) => o.tiles.some((t) => t.x === Number(ds.x) && t.y === Number(ds.y)));
    if (i >= 0) this.on_duel_option({ i: String(i) });
  }
  on_duel_confirm() {
    const d = this.ui.duel;
    if (!d || d.option === null) return;
    const opts = listOptions(d.state).filter((o) => o.group === d.group);
    const o = opts[d.option];
    const res = takeTurn(d.state, o.action);
    d.state = res.state;
    d.events = res.events;
    d.log = [...res.events, ...d.log].slice(0, 30);
    d.group = null; d.option = null; d.preview = null;
    play(res.state.status === 'won' ? 'thunk' : 'click');
    this.announce(res.events.join(' '));
    if (res.state.status === 'won') {
      if (d.lab) return;
      this.data.duelWins = { ...this.data.duelWins, [d.n]: true };
    }
    this.ui.focusMain = true;
  }
  on_duel_retry() {
    const d = this.ui.duel;
    if (!d) return;
    if (d.lab) { this.startLab(); return; }
    this.on_begin_duel({ n: String(d.n) });
  }
  on_duel_done() {
    const d = this.ui.duel;
    this.ui.duel = null;
    if (d?.lab) { this.go('title'); return; }
    this.go(d.n === 1 ? 'end:1' : 'end:2');
  }
  on_after_end1() { this.go('fiction2'); }

  // ---------- Duel Lab (all builds) ----------
  on_lab() { this.ui.lab = this.ui.lab || { body: 'atlas-glider', kit: 'plot', scenario: 'gap', script: 'v1' }; this.ui.modal = null; this.startLab(); }
  startLab() {
    const L = this.ui.lab;
    this.ui.duel = { lab: true, n: 0, state: createDuel({ scenario: L.scenario, body: L.body, kit: L.kit, script: L.script, seed: 9 }), group: null, option: null, log: [], events: [] };
    this.data.step = 'lab';
    this.render();
  }

  // ---------- teacher ----------
  on_teacher_tab(ds) { this.ui.teacherTab = ds.tab; }
  on_csv_preview() { this.previewCSV(); }
  previewCSV() { this.ui.csv = validateCatalogCSV(this.ui.csvText || '', this.config); this.render(); }
  on_csv_use() {
    if (!this.ui.csv?.records?.length) return;
    this.data.teacher.customRecords = this.ui.csv.records;
    this.data.teacher.auditSource = 'custom';
    this.rebuildCustomBooks();
    if (!this.data.ledger.sets.audit) delete this.data.shelves.audit;
    this.ui.feedback = null;
    this.ui.csvSaved = true;
  }
  on_csv_template() { download('stacksmiths-catalog-template.csv', csvTemplate(), 'text/csv'); }
  on_export() { download('stacksmiths-progress.json', exportSave(this.data), 'application/json'); }
  importProgress(text) {
    try {
      const data = importSave(text);
      this.data = { ...freshData(), ...data };
      this.data.ledger = sanitizeLedger(this.data.ledger, new Set(Object.keys(BOOKS)), SET_IDS);
      this.data.step = resumable(this.data.step);
      this.rebuildCustomBooks();
      setSound(this.data.settings.sound);
      this.ui.modal = null;
      this.ui.notice = 'Progress imported.';
      this.save();
    } catch (e) {
      this.ui.notice = `Could not import: ${e.message}`;
    }
    this.render();
  }
  on_reset() {
    if (!globalThis.confirm || globalThis.confirm('Erase all Stacksmiths progress on this device?')) {
      const teacher = this.data.teacher;
      clearSave(this.storage);
      this.data = freshData();
      this.data.teacher = teacher;
      this.ui = { ...this.ui, modal: null, held: null, heldEcho: null, duel: null, cold: 0, feedback: null, notice: 'Progress erased. Fresh start.' };
    }
  }
  on_print() { this.ui.modal = null; this.data.step = 'print'; }
  on_add_prefix() {
    const p = (this.ui.newPrefix || '').trim().toUpperCase();
    const sec = this.ui.newPrefixSection || 'fiction';
    if (!/^[A-Z]{1,5}$/.test(p)) { this.ui.notice = 'A prefix is 1 to 5 letters, like E or SCI.'; return; }
    this.data.teacher.extraPrefixes = { ...this.data.teacher.extraPrefixes, [p]: sec };
    this.ui.notice = `${p} now maps to ${this.config.sectionNames[sec]}.`;
  }
  on_remove_prefix(ds) {
    const { [ds.p]: _, ...rest } = this.data.teacher.extraPrefixes || {};
    this.data.teacher.extraPrefixes = rest;
  }
  on_dismiss_notice() { this.ui.notice = null; }

  // ---------- render ----------
  render() {
    const active = document.activeElement;
    const key = this.ui.restoreKey || active?.dataset?.key || null;
    const sel = active && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
    this.ui.restoreKey = null;
    document.documentElement.classList.toggle('reduce-motion', Boolean(this.data.settings.reduceMotion));
    this.root.innerHTML = renderApp(this);
    this.ui.justPlaced = null;
    this.ui.echoPulse = false;
    // Focus management: keep focus on the same control, or move it sensibly.
    let target = null;
    let preventScroll = false;
    const pick = (s) => this.root.querySelector(s);
    if (this.ui.focusQuiz) { target = pick('[data-act="quiz"]'); this.ui.focusQuiz = false; }
    else if (this.ui.focusFirstGap) { target = pick('.gap'); this.ui.focusFirstGap = false; }
    else if (this.ui.focusFirstBin) { target = pick('.bin-head:not([disabled])'); this.ui.focusFirstBin = false; }
    else if (this.ui.focusFirstSnap) { target = pick('.snap.target') || pick('.snap'); this.ui.focusFirstSnap = false; }
    else if (this.ui.focusFirstOption) { target = pick('.option-list .btn'); this.ui.focusFirstOption = false; preventScroll = Boolean(this.ui.fromPointer); }
    else if (this.ui.focusConfirm) { target = pick('[data-act="duel-confirm"]'); this.ui.focusConfirm = false; preventScroll = Boolean(this.ui.fromPointer); }
    else if (this.ui.modal && !this.root.querySelector('.modal')?.contains(active)) { target = pick('.modal [data-autofocus]') || pick('.modal h2'); }
    else if (key) { target = this.root.querySelector(`[data-key="${CSS.escape(key)}"]`); }
    if (!target && this.ui.focusMain) target = pick('#main h2, #main [data-autofocus]');
    this.ui.focusMain = false;
    this.ui.fromPointer = false;
    if (target) {
      if (target.tagName === 'H2' && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll });
      if (sel && 'setSelectionRange' in target && target.dataset.key === key) { try { target.setSelectionRange(sel[0], sel[1]); } catch { /* ignore */ } }
    }
    this.flyEchoes();
  }

  flyEchoes() {
    const ids = this.ui.flights;
    this.ui.flights = [];
    if (!ids.length || this.data.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dest = this.root.querySelector('.tray') || this.root.querySelector('[data-tab="workshop"]');
    if (!dest || !dest.getClientRects().length) return;
    const d = dest.getBoundingClientRect();
    ids.forEach((id, i) => {
      const src = this.root.querySelector(`[data-book="${CSS.escape(id)}"]`);
      if (!src) return;
      const s = src.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = 'echo-flyer';
      el.style.background = this.books[id].color;
      el.style.left = `${s.left + s.width / 2 - 13}px`;
      el.style.top = `${s.top + 10}px`;
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.style.transform = `translate(${d.left + d.width / 2 - (s.left + s.width / 2)}px, ${d.top + d.height / 2 - s.top - 10}px) rotate(-20deg)`;
        el.style.opacity = '0.2';
      }));
      setTimeout(() => el.remove(), 1000 + i * 50);
    });
  }
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
}

function safeStorage() {
  try {
    const k = '__stacksmiths_probe__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return memoryStorage();
  }
}

export { STARTER_BODIES, echoCount, compareInSection };
