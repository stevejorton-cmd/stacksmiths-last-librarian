// App controller for "One Night in the Library": one state object, pure logic
// modules underneath, a render pass on every change, and local autosave.
// No network calls.

import { BOOKS, SETS, REQUESTS, STORY_SETS, DEWEY_AUDIT_IDS, catalogRecords } from '../data/books.js';
import { FRAMES, CORES, ATTACKS, DEFENSES, TRIM_BY_ID, ATTACK_BY_ID, DEFENSE_BY_ID } from '../data/automaton.js';
import { FIGHT_TEXT, fightText } from '../data/story.js';
import { makeConfig, sectionOf, formatCallNumber, parseCallNumber, compareInSection } from '../logic/callnumber.js';
import {
  createShelfState, placeBook, returnToCart, checkShelf, hintFor, isPlacementCorrect, explainQuiz, liveAnchors, correctlyPlaced,
  orderWithout, targetNeighbors, makeAudit,
} from '../logic/shelf.js';
import {
  ROUNDS, ROUND_ORDER, ALL_PARTS, PART_NAMES, roundSetId, createBuild, assignPart, partsBuilt, isBookCredited, choiceDue, makeOffers, learnOffers, upgradeOffers, nameOffers, sanitizeBuild,
} from '../logic/build.js';
import { FIGHTS, fightRepairsFor, ALL_BASE_PARTS, createFight, takeTurn, repairBook, finishRepair, suggestAction } from '../logic/fight.js';
import { loadSave, writeSave, clearSave, exportSave, importSave, memoryStorage } from '../logic/save.js';
import { validateCatalogCSV, csvTemplate } from '../logic/catalog.js';
import { setSound, play } from './audio.js';
import { renderApp } from './views.js';
import { resumable } from './resume.js';
import { playTurnFX, playFightEntranceFX, playBeatFX, flyPartArc, celebrateBench, pickBattleStartingPose, syncArenaGroundContact, startDuelSpotIdleLoop, stopDuelSpotIdleLoop, STANCE_POOL } from './fx.js';
import { isSpeaking, stopSpeech, speakText, extractPageSpeech } from './speech.js';
import { downloadBotCardPNG } from './cardexport.js';
import { compareStripHTML } from './html.js';
import { spineSpriteFor } from './sprites.js';
import { bindGamepad } from './gamepad.js';

/** Linear steps that advance with a single "next" button. */
export const STEP_NEXT = {
  'intro:0': 'intro:1',
  'intro:1': 'round:r1',
  'beat:reveal': 'beat:blueprint',
  'beat:blueprint': 'round:r2',
  'beat:wake': 'beat:warning',
  'beat:warning': 'beat:note',
  'beat:note': 'ready:1',
  'beat:retreat': 'lookup',
  'beat:dawn': 'ready:2',
};

/** Which finished round shows (locked) behind a story beat. */
export const BEAT_BACKDROP = {
  'beat:reveal': 'r1', 'beat:blueprint': 'r1', 'beat:wake': 'r5', 'beat:warning': 'r5', 'beat:note': 'r5', 'beat:retreat': 'r5', 'beat:dawn': 'r7',
};

const KNOWN_STEPS = new Set([
  'title', 'intro:0', 'intro:1', 'round:r1', 'round:r2', 'round:r3', 'round:r4', 'round:r5', 'round:r6', 'round:r7', 'lookup', 'ready:1', 'ready:2', 'end', 'card', 'audit',
  ...Object.keys(BEAT_BACKDROP),
]);

function freshData() {
  return {
    track: 'fiction',
    step: 'title',
    shelves: {},
    sort: { placed: {} },
    build: createBuild(),
    seed: null,
    stats: { section: { right: 0, wrong: 0 }, order: { right: 0, wrong: 0 }, hints: 0, lookups: { right: 0, wrong: 0 }, explain: { right: 0, wrong: 0 }, repairs: 0, audits: 0 },
    settings: { sound: false, reduceMotion: false, magnifier: false, cardView: false, readAloud: false, fastCombat: false, combatSpeed: 'normal' },
    flags: {},
    fights: {},
    teacher: { tieBreak: 'none', extraPrefixes: {}, customRecords: null },
    resumeStep: null,
    pendingChoice: null,
    made: {},
    nameRoll: 0,
  };
}

function newSeed() {
  return 1 + Math.floor(Math.random() * 2147483000);
}

export class App {
  constructor(root, live, storage) {
    this.root = root;
    this.live = live;
    this.storage = storage || safeStorage();
    const { data, notice } = loadSave(this.storage);
    this.data = this.normalize(data);
    this.ui = {
      notice, held: null, drag: null, hintLevel: {}, feedback: null, modal: null, query: '', field: 'any', flights: [], fight: null, quiz: null,
      csv: null, teacherTab: 'settings', teacherTrack: null, highlight: [], mood: null, snapped: null, arriving: [], nameSel: null, animating: false, animToken: 0,
      introToken: 0, introCleanup: null, pendingIntro: null, pendingBeat: null, speaking: false, autoRead: false, audit: null,
    };
    setSound(this.data.settings.sound);
    this.extraBooks = {};
    this.rebuildCustomBooks();
    this.prepareStep();
    this.bind();
    this.render();
  }

  normalize(data) {
    const fresh = freshData();
    const d = data ? { ...fresh, ...data } : fresh;
    d.track = d.track === 'nonfiction' ? 'nonfiction' : 'fiction';
    d.settings = { ...fresh.settings, ...(d.settings || {}) };
    d.teacher = { ...fresh.teacher, ...(d.teacher || {}) };
    d.stats = { ...fresh.stats, ...(d.stats || {}) };
    if (!Number.isInteger(d.stats.audits)) d.stats.audits = 0;
    d.flags = { ...(d.flags || {}) };
    delete d.flags.fromV1;
    d.build = sanitizeBuild(d.build, new Set(Object.keys(BOOKS)));
    if (!Number.isInteger(d.seed) || d.seed < 1) d.seed = newSeed();
    d.made = d.made && typeof d.made === 'object' ? d.made : {};
    d.fights = d.fights && typeof d.fights === 'object' ? d.fights : {};
    d.nameRoll = Number.isInteger(d.nameRoll) ? d.nameRoll : 0;
    d.sort = { placed: { ...(d.sort?.placed || {}) } };
    const pc = d.pendingChoice;
    d.pendingChoice = pc && ROUNDS[pc.round] && Object.values(ROUNDS[pc.round].choices).includes(pc.kind) ? { round: pc.round, kind: pc.kind } : null;
    d.step = resumable(d.step);
    if (!KNOWN_STEPS.has(d.step)) d.step = 'title';
    if (d.resumeStep && !KNOWN_STEPS.has(resumable(d.resumeStep))) d.resumeStep = null;
    return d;
  }

  // ---------- derived ----------
  get config() {
    return makeConfig({ tieBreak: this.data.teacher.tieBreak, sections: this.data.teacher.extraPrefixes || {} });
  }
  get books() { return { ...BOOKS, ...this.extraBooks }; }
  get offers() { return makeOffers(this.data.seed); }

  rebuildCustomBooks() {
    this.extraBooks = {};
    for (const r of this.data.teacher.customRecords || []) {
      this.extraBooks[r.id] = { ...r, color: '#4a5560', thickness: 2, blurb: '' };
    }
  }

  catalog() {
    const overrides = {};
    for (const setId of STORY_SETS) {
      const sh = this.data.shelves[setId];
      if (!sh || !SETS[setId]?.cart) continue;
      for (const id of SETS[setId].cart) if (isPlacementCorrect(sh, id, BOOKS, this.config)) overrides[id] = 'on_shelf';
    }
    const custom = (this.data.teacher.customRecords || []).map((r) => ({ ...r }));
    return [...catalogRecords(overrides), ...custom];
  }

  roundId(step = this.data.step) {
    const m = /^round:(r\d)$/.exec(step);
    return m ? m[1] : null;
  }

  setIdForRound(r = this.roundId()) {
    return r ? roundSetId(r, this.data.track) : null;
  }

  /** The shelf set the student is working on right now (round, repair, or bonus audit). */
  activeSetId() {
    if (this.data.step === 'audit' && this.ui.audit) return '__audit__';
    const r = this.roundId();
    if (r && ROUNDS[r].kind === 'shelf') return this.setIdForRound(r);
    const f = this.ui.fight;
    if (f && /^fight:|^lab$/.test(this.data.step) && f.state.phase === 'repair') return f.state.repair.set;
    return null;
  }

  getShelf(setId) {
    if (setId === '__audit__') return this.ui.audit?.state || null;
    return this.data.shelves[setId] || null;
  }

  setShelf(setId, state) {
    if (setId === '__audit__') {
      if (this.ui.audit) this.ui.audit.state = state;
      return;
    }
    this.data.shelves[setId] = state;
  }

  ensureShelf(setId, fresh = false) {
    const d = this.data;
    const set = SETS[setId];
    if (!set) return null;
    if (fresh) delete d.shelves[setId];
    const existing = d.shelves[setId];
    const validExisting = existing
      && Array.isArray(existing.eligible)
      && existing.eligible.length === set.cart.length
      && existing.eligible.every((id) => BOOKS[id]);
    if (!validExisting) {
      d.shelves[setId] = createShelfState({ shelf: set.anchors, cart: set.cart });
    }
    return d.shelves[setId];
  }

  setComplete(setId) {
    const sh = this.getShelf(setId);
    return Boolean(sh) && sh.cart.length === 0 && sh.eligible.every((id) => isPlacementCorrect(sh, id, this.books, this.config));
  }

  /** Slots built so far, in build order. */
  builtSlots() { return ALL_PARTS.filter((s) => this.data.build.parts[s]); }

  isAwake() { return Boolean(this.data.made['r5:name']); }

  prepareStep() {
    const r = this.roundId();
    if (r && ROUNDS[r].kind === 'shelf') this.ensureShelf(this.setIdForRound(r));
    const back = BEAT_BACKDROP[this.data.step];
    if (back && ROUNDS[back].kind === 'shelf') this.ensureShelf(this.setIdForRound(back));
  }

  // ---------- events ----------
  bind() {
    this.root.addEventListener('click', (e) => {
      if (e.target.hasAttribute?.('data-modal-root')) { this.closeModal(); return; }
      const t = e.target.closest('[data-act]');
      if (!t || t.disabled || t.getAttribute('aria-disabled') === 'true') {
        const emptySpot = e.target.closest?.('.shelf-empty-prompt');
        if (emptySpot && !this.ui.held) {
          this.ui.feedback = { kind: 'info', text: 'Pick a book from the pile above first, then click the empty cart \u2014 or drag a book straight down.' };
          this.announce(this.ui.feedback.text);
          this.render();
        }
        return;
      }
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
      if (t.dataset.input === 'setting') {
        this.data.settings[t.name] = t.checked;
        if (t.name === 'sound') setSound(t.checked);
        if (t.name === 'readAloud' && !t.checked) { stopSpeech(); this.ui.speaking = false; }
        this.save();
        this.render();
      }
      if (t.dataset.input === 'newprefixsec') { this.ui.newPrefixSection = t.value; }
      if (t.dataset.input === 'tiebreak') { this.data.teacher.tieBreak = t.value; this.save(); this.render(); }
      if (t.dataset.input === 'csvfile' && t.files?.[0]) {
        t.files[0].text().then((txt) => { this.ui.csvText = txt; this.previewCSV(); });
      }
      if (t.dataset.input === 'savefile' && t.files?.[0]) {
        t.files[0].text().then((txt) => this.importProgress(txt));
      }
      if (t.dataset.input === 'lab') { this.ui.lab = { ...(this.ui.lab || {}), [t.name]: t.value }; this.startLab(); }
    });
    // Drag-and-drop alongside click-to-place for both Round 1 bins and shelf gaps.
    let overEl = null;
    const setOver = (el) => {
      if (overEl === el) return;
      if (overEl) overEl.classList.remove('drag-over');
      overEl = el;
      if (overEl) overEl.classList.add('drag-over');
    };
    const resolveShelfGap = (e) => {
      const direct = e.target.closest?.('.gap');
      if (direct) return direct;
      const spine = e.target.closest?.('.shelf-row .spine');
      if (spine) {
        const r = spine.getBoundingClientRect();
        const side = e.clientX < r.left + r.width / 2 ? spine.previousElementSibling : spine.nextElementSibling;
        if (side?.classList?.contains('gap')) return side;
      }
      const box = e.target.closest?.('.bookcase');
      if (!box) return null;
      const gaps = [...box.querySelectorAll('.gap')];
      let best = null;
      let bestDist = Infinity;
      for (const g of gaps) {
        const r = g.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) * 2;
        const d = dx * dx + dy * dy;
        if (d < bestDist) { bestDist = d; best = g; }
      }
      return best;
    };
    this.root.addEventListener('dragstart', (e) => {
      const spine = e.target.closest?.('.spine[draggable="true"]');
      if (!spine) return;
      const id = spine.dataset.id;
      const act = spine.dataset.act;
      if (!id || (act !== 'pick' && act !== 'pick-sort')) return;
      const kind = act === 'pick-sort' ? 'sort' : 'shelf';
      this.ui.drag = { id, kind };
      spine.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
      }
      // Open drop targets right after the browser snapshots the drag ghost.
      setTimeout(() => {
        if (this.ui.drag?.id !== id) return;
        if (this.ui.held !== id) {
          this.ui.held = id;
          this.ui.feedback = null;
          const sid = this.activeSetId();
          if (kind === 'shelf' && sid && SETS[sid]?.tutorialBook === id) this.data.flags.coachPicked = true;
          this.ui.fromPointer = true;
          this.render();
        }
      }, 0);
    });
    this.root.addEventListener('dragover', (e) => {
      if (!this.ui.drag) return;
      if (this.ui.drag.kind === 'sort') {
        const binEl = e.target.closest?.('[data-drop-bin]');
        if (binEl) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; setOver(binEl); }
        else setOver(null);
      } else {
        const gapEl = resolveShelfGap(e);
        const cartEl = !gapEl ? e.target.closest?.('[data-drop-cart]') : null;
        if (gapEl || cartEl) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; setOver(gapEl || cartEl); }
        else setOver(null);
      }
    });
    this.root.addEventListener('drop', (e) => {
      if (!this.ui.drag) return;
      const drag = this.ui.drag;
      this.ui.drag = null;
      setOver(null);
      this.ui.held = drag.id;
      this.ui.fromPointer = true;
      if (drag.kind === 'sort') {
        const binEl = e.target.closest?.('[data-drop-bin]');
        if (binEl) { e.preventDefault(); this.act('bin', { bin: binEl.dataset.dropBin }, binEl); }
      } else {
        const gapEl = resolveShelfGap(e);
        if (gapEl) { e.preventDefault(); this.act('place', { gap: gapEl.dataset.gap }, gapEl); }
        else if (e.target.closest?.('[data-drop-cart]')) { e.preventDefault(); this.act('unshelve', {}, null); }
      }
    });
    this.root.addEventListener('dragend', () => {
      this.ui.drag = null;
      setOver(null);
      for (const el of this.root.querySelectorAll('.spine.dragging')) el.classList.remove('dragging');
    });

    // Unified touch & stylus pointer dragging (iPads & touch Chromebooks)
    let tdrag = null;
    const clearTouchDrag = () => {
      if (!tdrag) return;
      tdrag.ghost?.remove();
      setOver(null);
      tdrag = null;
    };
    const resolveAtPoint = (x, y, kind) => {
      const el = document.elementFromPoint(x, y);
      if (!el) return null;
      if (kind === 'sort') return el.closest?.('[data-drop-bin]') || null;
      const direct = el.closest?.('.gap');
      if (direct) return direct;
      const spine = el.closest?.('.shelf-row .spine');
      if (spine) {
        const r = spine.getBoundingClientRect();
        const side = x < r.left + r.width / 2 ? spine.previousElementSibling : spine.nextElementSibling;
        if (side?.classList?.contains('gap')) return side;
      }
      const cartEl = el.closest?.('[data-drop-cart]');
      if (cartEl) return cartEl;
      const box = el.closest?.('.bookcase');
      if (!box) return null;
      let best = null;
      let bestDist = Infinity;
      for (const g of box.querySelectorAll('.gap')) {
        const r = g.getBoundingClientRect();
        const d = (x - (r.left + r.width / 2)) ** 2 + ((y - (r.top + r.height / 2)) * 2) ** 2;
        if (d < bestDist) { bestDist = d; best = g; }
      }
      return best;
    };
    this.root.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      const spine = e.target.closest?.('.spine[draggable="true"]');
      if (!spine) return;
      const id = spine.dataset.id;
      const act = spine.dataset.act;
      if (!id || (act !== 'pick' && act !== 'pick-sort')) return;
      tdrag = { id, act, kind: act === 'pick-sort' ? 'sort' : 'shelf', pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, active: false, ghost: null };
    });
    document.addEventListener('pointermove', (e) => {
      if (!tdrag || e.pointerId !== tdrag.pointerId) return;
      if (!tdrag.active) {
        if (Math.hypot(e.clientX - tdrag.sx, e.clientY - tdrag.sy) < 10) return;
        tdrag.active = true;
        if (this.ui.held !== tdrag.id) {
          this.ui.held = tdrag.id;
          this.ui.feedback = null;
          const sid = this.activeSetId();
          if (tdrag.kind === 'shelf' && sid && SETS[sid]?.tutorialBook === tdrag.id) this.data.flags.coachPicked = true;
          this.ui.fromPointer = true;
          this.render();
        }
        const b = this.books[tdrag.id];
        const g = document.createElement('div');
        g.className = 'touch-ghost';
        g.setAttribute('aria-hidden', 'true');
        g.innerHTML = `<img src="${spineSpriteFor(b)}" alt="" draggable="false"><span>${formatCallNumber(b?.callNumber)}</span>`;
        document.body.appendChild(g);
        tdrag.ghost = g;
      }
      e.preventDefault();
      if (tdrag.ghost) {
        tdrag.ghost.style.left = `${e.clientX}px`;
        tdrag.ghost.style.top = `${e.clientY - 26}px`;
      }
      const target = resolveAtPoint(e.clientX, e.clientY, tdrag.kind);
      setOver(target);
      if (target?.classList?.contains('gap')) updateGapCompare(target);
    }, { passive: false });
    document.addEventListener('pointerup', (e) => {
      if (!tdrag || e.pointerId !== tdrag.pointerId) return;
      const d = tdrag;
      if (!d.active) { clearTouchDrag(); return; }
      const target = resolveAtPoint(e.clientX, e.clientY, d.kind);
      clearTouchDrag();
      this.ui.held = d.id;
      this.ui.fromPointer = true;
      if (d.kind === 'sort') {
        if (target?.dataset?.dropBin) this.act('bin', { bin: target.dataset.dropBin }, target);
      } else if (target?.classList?.contains('gap')) {
        this.act('place', { gap: target.dataset.gap }, target);
      } else if (target?.dataset?.dropCart) {
        this.act('unshelve', {}, null);
      }
    });
    document.addEventListener('pointercancel', clearTouchDrag);

    // Live deciding-letter / Dewey-digit preview inside the Magnifier Lens on gap hover or focus
    const updateGapCompare = (gapEl) => {
      const slot = this.root.querySelector('.lens-compare-slot');
      const setId = this.activeSetId();
      if (!slot || !setId || !this.ui.held) return;
      const shelf = this.getShelf(setId);
      if (!shelf) return;
      const gap = Number(gapEl?.dataset?.gap);
      if (!Number.isInteger(gap)) return;
      const base = orderWithout(shelf, this.ui.held);
      const L = base[gap - 1] ? this.books[base[gap - 1]] : null;
      const R = base[gap] ? this.books[base[gap]] : null;
      slot.innerHTML = compareStripHTML(L, this.books[this.ui.held], R);
    };
    this.root.addEventListener('mouseover', (e) => {
      const gapEl = e.target.closest?.('.gap[data-gap]');
      if (gapEl) updateGapCompare(gapEl);
    });
    this.root.addEventListener('focusin', (e) => {
      const gapEl = e.target.closest?.('.gap[data-gap]');
      if (gapEl) updateGapCompare(gapEl);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.ui.modal) { this.closeModal(); return; }
        if (this.ui.held) { this.ui.held = null; this.announce('Put down.'); this.render(); }
      }
    });
    // Lamp eyes follow the pointer (and keyboard focus). CSS vars on <html>
    // survive re-renders; the SVG pupils read them.
    let raf = 0;
    const look = (x, y) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const bot = this.root.querySelector('.bot-stage .bot, .bench .bot');
        if (!bot) return;
        const r = bot.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height * 0.3;
        const ex = Math.max(-1, Math.min(1, (x - cx) / (r.width * 0.9)));
        const ey = Math.max(-1, Math.min(1, (y - cy) / (r.height * 0.9)));
        document.documentElement.style.setProperty('--ex', ex.toFixed(3));
        document.documentElement.style.setProperty('--ey', ey.toFixed(3));
      });
    };
    document.addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
    document.addEventListener('focusin', (e) => {
      const r = e.target?.getBoundingClientRect?.();
      if (r && r.width) look(r.left + r.width / 2, r.top + r.height / 2);
    });
    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        syncArenaGroundContact(this.root);
      });
    }, { passive: true });
    bindGamepad(this);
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
    stopSpeech();
    this.ui.speaking = false;
    this.cancelFightIntro();
    this.ui.pendingIntro = null;
    this.ui.pendingBeat = ['beat:reveal', 'beat:warning', 'beat:wake', 'end'].includes(step) ? step : null;
    this.ui.autoRead = Boolean(this.data.settings.readAloud);
    this.ui.animToken += 1;
    this.ui.animating = false;
    this.ui.held = null;
    this.ui.drag = null;
    this.ui.feedback = null;
    this.ui.highlight = [];
    this.ui.problem = null;
    this.ui.quiz = null;
    this.ui.focusMain = true;
    this.ui.roundDone = false;
    this.prepareStep();
    if (step === 'beat:warning') play('alarm');
    window.scrollTo?.(0, 0);
  }

  // ---------- navigation ----------
  on_start(ds) {
    const track = ds?.track === 'nonfiction' ? 'nonfiction' : 'fiction';
    const settings = { ...this.data.settings };
    const teacher = { ...this.data.teacher };
    const prevAudits = this.data.stats.audits || 0;
    const prevSeed = this.data.flags.started ? newSeed() : (this.data.seed || newSeed());
    this.data = freshData();
    this.data.track = track;
    this.data.seed = prevSeed;
    this.data.settings = settings;
    this.data.teacher = teacher;
    this.data.stats.audits = prevAudits;
    this.data.flags.started = true;
    this.ui = {
      ...this.ui, modal: null, held: null, fight: null, audit: null, feedback: null, quiz: null,
      hintLevel: {}, arriving: [], snapped: null, animating: false, animToken: this.ui.animToken + 1,
      pendingIntro: null, pendingBeat: null, speaking: false, notice: null,
    };
    this.go('intro:0');
  }
  on_start_over() {
    this.cancelFightIntro();
    stopSpeech();
    const settings = { ...this.data.settings };
    const teacher = { ...this.data.teacher };
    const prevAudits = this.data.stats.audits || 0;
    this.data = freshData();
    this.data.seed = newSeed();
    this.data.settings = settings;
    this.data.teacher = teacher;
    this.data.stats.audits = prevAudits;
    this.data.flags.started = false;
    this.ui = {
      ...this.ui, modal: null, held: null, fight: null, audit: null, feedback: null, quiz: null,
      hintLevel: {}, arriving: [], snapped: null, animating: false, animToken: this.ui.animToken + 1,
      pendingIntro: null, pendingBeat: null, speaking: false, notice: null,
    };
    this.go('title');
  }
  on_resume_saved() {
    const s = resumable(this.data.resumeStep || 'intro:0');
    this.go(s === 'title' ? 'intro:0' : s);
  }
  on_next() {
    const next = STEP_NEXT[this.data.step];
    if (!next) return;
    play('page');
    this.go(next);
  }
  on_skip_intro() { this.go('round:r1'); }
  on_modal(ds) { stopSpeech(); this.ui.speaking = false; this.ui.modal = ds.modal; this.ui.returnFocus = this.ui.lastActKey; if (ds.modal === 'catalog') this.data.flags.openedCatalog = true; }
  on_close_modal() { this.closeModal(); }
  on_guide_pose() {
    const cur = this.ui.guideStance || STANCE_POOL[0];
    const next = STANCE_POOL[(STANCE_POOL.indexOf(cur) + 1) % STANCE_POOL.length];
    this.ui.guideStance = next;
    play('snap');
    this.announce(`Field Guide stance: ${next}.`);
  }
  on_guide_phase2() {
    this.ui.guidePhase2 = !this.ui.guidePhase2;
    play(this.ui.guidePhase2 ? 'phase2' : 'soft');
    this.announce(`Chaos creatures preview: ${this.ui.guidePhase2 ? 'Phase II' : 'Phase I'}.`);
  }
  closeModal() { stopSpeech(); this.ui.speaking = false; this.ui.modal = null; this.ui.restoreKey = this.ui.returnFocus; this.render(); }
  on_toggle_sound() { this.data.settings.sound = !this.data.settings.sound; setSound(this.data.settings.sound); play('soft'); }
  on_speak() {
    if (this.ui.speaking || isSpeaking()) {
      stopSpeech();
      this.ui.speaking = false;
      return;
    }
    const text = extractPageSpeech(this.root);
    if (!text) return;
    this.ui.speaking = speakText(text, {
      onEnd: () => {
        if (this.ui.speaking) { this.ui.speaking = false; this.render(); }
      },
    });
  }
  on_title() { this.ui.fight = null; this.ui.audit = null; this.go('title'); }
  on_dismiss_notice() { this.ui.notice = null; }

  // ---------- shelving (empty carts, stocked shelves, repairs, and bonus audits) ----------
  on_pick(ds) {
    const setId = this.activeSetId();
    if (!setId || this.data.pendingChoice) return;
    const shelf = this.getShelf(setId);
    if (!shelf) return;
    const isAudit = setId === '__audit__';
    if (!isAudit && liveAnchors(shelf).includes(ds.id)) return;
    if (isAudit ? this.ui.audit?.done : this.ui.roundDone) return;
    if (this.ui.held === ds.id) { this.ui.held = null; this.announce('Put down.'); return; }
    this.ui.held = ds.id;
    this.ui.feedback = null;
    play('page');
    const b = this.books[ds.id];
    const isEmpty = !isAudit && shelf.order.length === 0;
    this.announce(isEmpty
      ? `Holding ${formatCallNumber(b.callNumber)}, ${b.title}. Place it on the empty sorting cart.`
      : `Holding ${formatCallNumber(b.callNumber)}, ${b.title}. Choose a gap.`);
    if (SETS[setId]?.tutorialBook === ds.id) this.data.flags.coachPicked = true;
    this.ui.focusFirstGap = true;
  }

  on_place(ds) {
    const setId = this.activeSetId();
    const id = this.ui.held;
    if (!setId || !id) return;
    const before = this.getShelf(setId);
    if (!before) return;
    const isAudit = setId === '__audit__';
    const wasCorrect = before.order.includes(id) && isPlacementCorrect(before, id, this.books, this.config);
    this.setShelf(setId, placeBook(before, id, Number(ds.gap)));
    const shelf = this.getShelf(setId);
    this.ui.held = null;
    this.ui.justPlaced = id;
    play('bookSlide');
    const b = this.books[id];
    const ok = isPlacementCorrect(shelf, id, this.books, this.config);
    if (!wasCorrect) this.data.stats.order[ok ? 'right' : 'wrong'] += 1;
    const i = shelf.order.indexOf(id);
    const left = shelf.order[i - 1];
    const right = shelf.order[i + 1];
    const isEmptyStart = !isAudit && Boolean(SETS[setId]?.emptyStart);
    const surface = isEmptyStart ? 'cart' : 'shelf';
    const where = !left && !right
      ? `first on the empty ${surface}`
      : `between ${left ? formatCallNumber(this.books[left].callNumber) : 'the start'} and ${right ? formatCallNumber(this.books[right].callNumber) : 'the end'}`;
    const repair = this.ui.fight?.state.phase === 'repair';
    const r = this.roundId();
    if (isAudit) {
      if (ok) {
        this.ui.feedback = { kind: 'success', text: `${formatCallNumber(b.callNumber)} fits ${where}. Keep scanning for any other misplaced books.` };
      } else {
        this.ui.feedback = { kind: 'error', text: `${formatCallNumber(b.callNumber)} is ${where}. Check the deciding mark or ask for a hint.` };
        this.ui.mood = 'hmm';
      }
      this.announce(this.ui.feedback.text);
      this.ui.restoreKey = `pick:${id}`;
      this.progressAudit();
      return;
    }
    if (ok) {
      if (repair) {
        this.ui.feedback = { kind: 'success', text: `${formatCallNumber(b.callNumber)} fits ${where}. A part snaps back on.` };
      } else if (r === 'r1') {
        this.ui.feedback = { kind: 'success', text: `${formatCallNumber(b.callNumber)} fits ${where}.` };
      } else if (ROUNDS[r]?.chargeLabel && partsBuilt(this.data.build, r) < ROUNDS[r].count - 1) {
        this.ui.feedback = { kind: 'success', text: `${formatCallNumber(b.callNumber)} fits ${where}. Golden light charges the ${ROUNDS[r].chargeLabel}.` };
      } else {
        this.ui.feedback = { kind: 'success', text: `${formatCallNumber(b.callNumber)} fits ${where}. It drifts to the reading alcove.` };
      }
    } else {
      this.ui.feedback = { kind: 'error', text: `${formatCallNumber(b.callNumber)} is ${where}. Click it on the ${surface} (or drag it) to move it, or ask for a hint.` };
      this.ui.mood = 'hmm';
    }
    this.announce(this.ui.feedback.text);
    if (SETS[setId]?.tutorialBook === id && ok && !this.data.flags.tutorialQuiz) {
      this.data.flags.coachPlaced = true;
      this.ui.quiz = { kind: 'tutorial', ...explainQuiz(shelf, id, this.books, this.config) };
      this.ui.focusQuiz = true;
    }
    this.ui.restoreKey = `pick:${id}`;
    if (repair) this.progressRepair(setId);
    else this.progressRound(setId);
  }

  progressAudit() {
    const a = this.ui.audit;
    if (!a || a.done) return;
    const res = checkShelf(a.state, this.books, this.config);
    if (!res.ok) return;
    a.done = true;
    this.ui.highlight = [];
    this.ui.problem = null;
    this.data.stats.audits = (this.data.stats.audits || 0) + 1;
    const count = this.data.stats.audits;
    let unlock = '';
    if (count === 1) unlock = ' You unlocked Starlight Gold trim for your Stacksmith!';
    else if (count === 2) unlock = ' You unlocked Moonlit Plum trim for your Stacksmith!';
    this.ui.feedback = { kind: 'success', text: `Shelf audit #${count} complete! Every book reads in order.${unlock}` };
    this.ui.mood = 'celebrate';
    play('fanfare');
    this.announce(this.ui.feedback.text);
    if (!this.reducedMotion()) setTimeout(() => celebrateBench(this.root), 40);
  }

  /** Give the next part (or crest/halo charge) of a round to a correct book and queue its flight. */
  givePart(roundId, bookId) {
    const r = assignPart(this.data.build, roundId, bookId);
    if (!r.slot && !r.charged) return null;
    this.data.build = r.build;
    const targetSlot = r.slot || r.chargeSlot || 'core';
    this.ui.flights.push({ bookId, slot: targetSlot, charged: Boolean(r.charged), color: this.books[bookId].color, label: formatCallNumber(this.books[bookId].callNumber) });
    return r;
  }

  progressRound(setId) {
    const r = this.roundId();
    if (!r) return;
    const shelf = this.data.shelves[setId];
    // Round 1 keeps the reading alcove quiet until all 3 books are ordered on the empty cart,
    // then all 3 lift off together for the big magical reveal!
    if (r === 'r1') {
      if (!this.setComplete(setId)) return;
      for (const id of shelf.order) this.givePart('r1', id);
      play('chime');
      this.go('beat:reveal');
      this.announce('All three books are in order! They glow with golden light, drift into the reading alcove, and bind together over the round rug as feet and a base.');
      return;
    }
    const fresh = correctlyPlaced(shelf, this.books, this.config).filter((id) => !isBookCredited(this.data.build, id));
    let chargedAny = false;
    for (const id of fresh) {
      const res = this.givePart(r, id);
      if (res?.slot) this.announce(`${PART_NAMES[res.slot]} built from ${formatCallNumber(this.books[id].callNumber)}.`);
      else if (res?.charged) {
        chargedAny = true;
        this.announce(`${ROUNDS[r].chargeLabel || 'Final form'} charged (${partsBuilt(this.data.build, r)} of ${ROUNDS[r].count}).`);
      }
    }
    if (fresh.length) play('harp');
    if (chargedAny && !this.reducedMotion()) setTimeout(() => celebrateBench(this.root), 120);
    this.refreshChoice();
    this.afterProgress();
  }

  refreshChoice() {
    const r = this.roundId();
    if (!r || this.data.pendingChoice) return;
    const kind = choiceDue(this.data.build, r, partsBuilt(this.data.build, r), this.data.made);
    if (kind) {
      this.data.pendingChoice = { round: r, kind };
      this.ui.held = null;
      this.ui.focusOverlay = true;
      if (kind === 'name') this.ui.nameSel = null;
    }
  }

  afterProgress() {
    const r = this.roundId();
    if (!r || this.data.pendingChoice) return;
    const set = this.setIdForRound(r);
    if (!this.setComplete(set)) return;
    play('chime');
    const next = ROUNDS[r].next;
    if (next.startsWith('round:')) {
      this.ui.roundDone = true;
      this.ui.feedback = { kind: 'success', text: `${SETS[set].title} complete! Every book is in its place.` };
      this.ui.focusContinue = true;
      this.announce(this.ui.feedback.text);
      return;
    }
    this.go(next);
  }

  on_continue() {
    const r = this.roundId();
    if (!r || !this.setComplete(this.setIdForRound(r)) || this.data.pendingChoice) return;
    this.go(ROUNDS[r].next);
  }

  on_unshelve() {
    const setId = this.activeSetId();
    const id = this.ui.held;
    if (!setId || !id) return;
    if (setId === '__audit__') {
      this.ui.held = null;
      this.announce('Put down.');
      return;
    }
    this.setShelf(setId, returnToCart(this.getShelf(setId), id));
    this.ui.held = null;
    this.announce('Back on the cart.');
  }

  on_hint() {
    const setId = this.activeSetId();
    if (!setId) return;
    const shelf = this.getShelf(setId);
    if (!shelf) return;
    const id = this.ui.held
      || shelf.cart[0]
      || shelf.eligible.find((x) => !isPlacementCorrect(shelf, x, this.books, this.config))
      || shelf.order.find((x) => !isPlacementCorrect(shelf, x, this.books, this.config));
    if (!id) { this.ui.feedback = { kind: 'info', text: 'Every book is in its place.' }; return; }
    const level = Math.min(3, (this.ui.hintLevel[id] || 0) + 1);
    this.ui.hintLevel[id] = level;
    this.data.stats.hints += 1;
    const h = hintFor(shelf, id, level, this.books, this.config);
    this.ui.highlight = h.highlight;
    let compare = '';
    if (level >= 3) {
      const { left, right } = targetNeighbors(shelf, id, this.books, this.config);
      compare = compareStripHTML(left ? this.books[left] : null, this.books[id], right ? this.books[right] : null);
    }
    this.ui.feedback = { kind: 'info', text: `Hint ${level} of 3 for ${formatCallNumber(this.books[id].callNumber)}: ${h.text}`, compare };
    this.announce(this.ui.feedback.text);
  }

  on_check_shelf() {
    const setId = this.activeSetId();
    if (!setId) return;
    const shelf = this.getShelf(setId);
    if (!shelf) return;
    const res = checkShelf(shelf, this.books, this.config);
    if (!res.ok) {
      const nudge = res.problem.type === 'order' ? ' Click the outlined book on the shelf (or drag it) to move it.' : '';
      const msg = `${res.problem.message}${nudge}`;
      const compare = res.problem.type === 'order' && res.problem.otherId && res.problem.bookId
        ? compareStripHTML(this.books[res.problem.otherId], this.books[res.problem.bookId], null)
        : '';
      this.ui.feedback = { kind: 'error', text: msg, compare };
      this.ui.highlight = [res.problem.bookId, res.problem.otherId].filter(Boolean);
      this.ui.problem = res.problem.bookId;
      play('soft');
      this.announce(msg);
      return;
    }
    this.ui.problem = null;
    this.ui.highlight = [];
    if (setId === '__audit__') {
      this.progressAudit();
      return;
    }
    this.ui.feedback = { kind: 'success', text: 'The shelf reads in order.' };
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
            : 'Look again: which letter is the first one that differs from the neighbors?',
      };
      return;
    }
    this.data.flags.tutorialQuiz = true;
    this.ui.quiz = null;
    this.ui.feedback = { kind: 'success', text: 'Exactly. The first letter that differs decides. Shelve the rest of the cart.' };
  }

  // ---------- build choices ----------
  choiceOptions(kind = this.data.pendingChoice?.kind) {
    const o = this.offers;
    if (kind === 'frame') return o.frame.map((id) => ({ type: 'frame', id }));
    if (kind === 'core') return o.core.map((id) => ({ type: 'core', id }));
    if (kind === 'attack') return o.attack.map((id) => ({ type: 'attack', id }));
    if (kind === 'defense') return o.defense.map((id) => ({ type: 'defense', id }));
    if (kind === 'learn') return learnOffers(this.data.seed, this.data.build);
    if (kind === 'upgrade') return upgradeOffers(this.data.build);
    return [];
  }

  on_choose(ds) {
    const pc = this.data.pendingChoice;
    if (!pc || pc.kind === 'name') return;
    const opt = this.choiceOptions(pc.kind).find((x) => x.id === ds.id && x.type === ds.type);
    if (!opt) return;
    const b = { ...this.data.build, attacks: [...this.data.build.attacks], defenses: [...this.data.build.defenses] };
    let text = '';
    if (pc.kind === 'frame') { b.frame = opt.id; text = `${FRAMES.find((f) => f.id === opt.id).name} frame chosen. Watch the bench.`; }
    if (pc.kind === 'core') { b.core = opt.id; text = `${CORES.find((c) => c.id === opt.id).name} installed.`; }
    if (pc.kind === 'attack') { b.attacks = [opt.id]; text = `Strike move learned: ${ATTACK_BY_ID[opt.id].name}.`; }
    if (pc.kind === 'defense') { b.defenses = [opt.id]; text = `Defense learned: ${DEFENSE_BY_ID[opt.id].name}.`; }
    if (pc.kind === 'learn') {
      if (opt.type === 'attack' && !b.attacks.includes(opt.id)) b.attacks.push(opt.id);
      if (opt.type === 'defense' && !b.defenses.includes(opt.id)) b.defenses.push(opt.id);
      text = `New move learned: ${(opt.type === 'attack' ? ATTACK_BY_ID : DEFENSE_BY_ID)[opt.id].name}.`;
    }
    if (pc.kind === 'upgrade') {
      b.upgrade = opt.id;
      const m = ATTACK_BY_ID[opt.id] || DEFENSE_BY_ID[opt.id];
      text = `${m.name} powers up into ${m.up}!`;
    }
    this.data.build = b;
    this.completeChoice(pc, text);
  }

  completeChoice(pc, text) {
    this.data.made = { ...this.data.made, [`${pc.round}:${pc.kind}`]: true };
    this.data.pendingChoice = null;
    play('clink');
    this.ui.mood = 'celebrate';
    this.ui.feedback = { kind: 'success', text };
    this.announce(text);
    this.ui.focusMain = true;
    this.refreshChoice();
    this.afterProgress();
    if (!this.reducedMotion()) setTimeout(() => celebrateBench(this.root), 40);
  }

  nameChoices() { return nameOffers(this.data.seed, this.data.nameRoll); }
  on_pick_name(ds) { if (this.nameChoices().includes(ds.name)) { this.ui.nameSel = ds.name; this.announce(`${ds.name} selected.`); } }
  on_reroll_name() { this.data.nameRoll += 1; this.ui.nameSel = null; this.announce(`New names: ${this.nameChoices().join(', ')}.`); this.ui.restoreKey = 'reroll-name'; }
  on_pick_trim(ds) { if (TRIM_BY_ID[ds.trim]) { this.data.build = { ...this.data.build, trim: ds.trim }; this.announce(`${TRIM_BY_ID[ds.trim].name} trim.`); } }
  on_confirm_name() {
    const pc = this.data.pendingChoice;
    if (!pc || pc.kind !== 'name') return;
    const name = this.ui.nameSel && this.nameChoices().includes(this.ui.nameSel) ? this.ui.nameSel : this.nameChoices()[0];
    this.data.build = { ...this.data.build, name };
    this.completeChoice(pc, `Your Stacksmith is named ${name}.`);
  }

  // ---------- catalog lookup ----------
  on_request_answer(ds) {
    const req = REQUESTS[ds.req];
    if (!req) return;
    const ok = ds.id === req.correct;
    this.data.stats.lookups[ok ? 'right' : 'wrong'] += 1;
    if (!ok) {
      let msg = 'Check the record again. Read every line of the call number carefully.';
      if (ds.id === 'fic') msg = 'Check the record again. Nonfiction files by Dewey number, not by author.';
      else if (ds.id === 'whole') msg = 'Check the record again. Read every digit of the call number, including after the point.';
      else if (ds.id === 'title') msg = 'Check the record again. Fiction files by the author\u2019s last name, not the title.';
      else if (ds.id === 'first') msg = 'Check the record again. Fiction uses the author\u2019s last name, not their first name.';
      this.ui.feedback = { kind: 'error', text: msg };
      this.ui.mood = 'hmm';
      return;
    }
    play('chime');
    this.go('round:r6');
    this.ui.feedback = { kind: 'success', text: req.why };
  }

  // ---------- ready card ----------
  on_swap(ds) {
    const kind = ds.kind;
    const list = this.offers[kind];
    if (!list || !list.includes(ds.id)) return;
    const b = { ...this.data.build, attacks: [...this.data.build.attacks], defenses: [...this.data.build.defenses] };
    if (kind === 'frame') b.frame = ds.id;
    if (kind === 'core') b.core = ds.id;
    if (kind === 'attack' || kind === 'defense') {
      const key = kind === 'attack' ? 'attacks' : 'defenses';
      const old = b[key][0];
      const j = b[key].indexOf(ds.id);
      if (j > 0) b[key][j] = old;
      b[key][0] = ds.id;
      if (b.upgrade === old && j < 0) b.upgrade = ds.id;
    }
    this.data.build = b;
    this.ui.mood = 'celebrate';
    play('click');
    this.announce('Build changed.');
    this.ui.restoreKey = `swap:${kind}:${ds.id}`;
    if (!this.reducedMotion()) setTimeout(() => celebrateBench(this.root), 40);
  }

  // ---------- fights ----------
  combatSpeed() {
    const s = this.data.settings.combatSpeed;
    if (s === 'normal' || s === 'quick' || s === 'turbo') return s;
    return this.data.settings.fastCombat ? 'quick' : 'normal';
  }

  on_begin_fight(ds) {
    const n = Number(ds.n);
    const cfg = FIGHTS[n];
    if (!cfg) return;
    const track = this.data.track;
    for (const r of fightRepairsFor(n, track)) delete this.data.shelves[r.set];
    const parts = this.builtSlots();
    this.ui.fight = {
      n,
      state: createFight({ build: this.data.build, fight: n, parts: parts.length ? parts : ALL_BASE_PARTS, seed: newSeed(), track }),
      log: [],
      events: [],
      botStance: pickBattleStartingPose(`bot:${this.data.build.frame || 'default'}`),
      foeStance: pickBattleStartingPose(`foe:${n}`),
    };
    this.go(`fight:${n}`);
    this.ui.pendingIntro = n;
    this.announce(`Defend the library! ${fightText(n, track).name} is about to ${this.ui.fight.state.next}.`);
  }

  on_replay_intro() {
    const f = this.ui.fight;
    if (!f || f.state.phase !== 'choose' || this.ui.animating) return;
    if (this.reducedMotion()) {
      this.ui.feedback = { kind: 'info', text: 'Reduce Motion is on. Turn it off in Settings to watch the animated entrance.' };
      this.announce(this.ui.feedback.text);
      return;
    }
    this.ui.feedback = null;
    this.ui.pendingIntro = f.n;
  }

  on_toggle_speed() {
    const order = ['normal', 'quick', 'turbo'];
    const cur = this.combatSpeed();
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.data.settings.combatSpeed = next;
    this.data.settings.fastCombat = next !== 'normal';
    play('soft');
    const label = next === 'turbo' ? 'Turbo instant' : next === 'quick' ? '2x quick' : '1x normal';
    this.announce(`Animation speed ${label}.`);
  }

  on_move(ds) {
    const f = this.ui.fight;
    if (!f || f.state.phase !== 'choose' || this.ui.animating) return;
    this.cancelFightIntro();
    const action = { type: ds.type, id: ds.id };
    const prevState = f.state;
    const res = takeTurn(prevState, action);
    if (res.events[0]?.t === 'error') { this.ui.feedback = { kind: 'error', text: res.events[0].text }; return; }

    const commitTurn = (instant) => {
      f.state = res.state;
      f.events = res.events;
      f.log = [...res.events.map((e) => e.text), ...f.log].slice(0, 24);
      const b = f.lab ? f.build : this.data.build;
      f.botStance = pickBattleStartingPose(`bot:${b.frame || 'default'}`);
      f.foeStance = pickBattleStartingPose(`foe:${f.n}`);
      this.ui.feedback = null;
      const lost = res.events.some((e) => e.t === 'lost');
      if (instant) {
        this.ui.mood = lost ? 'hit' : res.events.some((e) => e.t === 'hit') ? 'attack' : null;
        play(res.state.phase === 'won' ? 'chime' : lost ? 'hit' : 'click');
      } else {
        this.ui.mood = res.state.phase === 'won' ? 'happy' : null;
      }
      if (res.state.phase === 'repair') {
        this.ensureShelf(res.state.repair.set, true);
        this.ui.focusMain = true;
      }
      if (res.state.phase === 'won') {
        if (!f.lab) this.data.fights = { ...this.data.fights, [f.n]: { won: true, moves: res.state.turn } };
        this.ui.focusMain = true;
      } else {
        this.ui.restoreKey = `move:${ds.type}:${ds.id}`;
      }
      this.announce(res.events.map((e) => e.text).join(' '));
    };

    const speed = this.combatSpeed();
    if (this.reducedMotion() || ds._instant || speed === 'turbo') {
      commitTurn(true);
      return;
    }

    // Choreographed 2-beat animated turn: lock move buttons, run FX after
    // act() finishes rendering, then commit the deterministic fight state.
    const token = ++this.ui.animToken;
    this.ui.animating = true;
    this.ui.feedback = null;
    this.ui.restoreKey = `move:${ds.type}:${ds.id}`;
    const build = f.lab ? f.build : this.data.build;
    const foeName = FIGHT_TEXT[f.n]?.name || 'Chaos';
    const isAlive = () => this.ui.animToken === token && this.ui.fight === f;

    Promise.resolve().then(async () => {
      try {
        await playTurnFX({
          root: this.root,
          prevState,
          nextState: res.state,
          action,
          events: res.events,
          books: this.books,
          partBooks: build.parts || {},
          frameId: build.frame,
          build,
          foeName,
          speed,
          fast: speed === 'quick',
          isAlive,
          onSfx: play,
        });
      } finally {
        if (isAlive()) {
          this.ui.animating = false;
          commitTurn(false);
          this.save();
          this.render();
        }
      }
    });
  }

  progressRepair(setId) {
    const f = this.ui.fight;
    if (!f || f.state.phase !== 'repair') return;
    f.repaired = f.repaired || {};
    const shelf = this.data.shelves[setId];
    const fresh = correctlyPlaced(shelf, this.books, this.config).filter((id) => !f.repaired[`${setId}:${id}`]);
    for (const id of fresh) {
      f.repaired[`${setId}:${id}`] = true;
      const r = repairBook(f.state);
      f.state = r.state;
      if (r.part) {
        const pb = this.data.build.parts[r.part] || null;
        this.ui.flights.push({ bookId: id, slot: r.part, color: (pb && this.books[pb]?.color) || this.books[id].color, label: formatCallNumber(this.books[id].callNumber) });
      }
      this.data.stats.repairs += 1;
    }
    if (fresh.length) play('harp');
    if (this.setComplete(setId)) {
      f.state = finishRepair(f.state);
      this.ui.feedback = { kind: 'success', text: 'Repair complete! Every part is back on, and your Power Move is charged.' };
      this.ui.mood = 'happy';
      this.ui.focusMain = true;
      play('chime');
      this.announce(this.ui.feedback.text);
    }
  }

  on_fight_done() {
    const f = this.ui.fight;
    if (!f || f.state.phase !== 'won') return;
    this.ui.fight = null;
    if (f.lab) { this.go('title'); return; }
    this.go(f.n === 1 ? 'beat:retreat' : 'end');
  }

  // ---------- Fight Lab (teacher: every build) ----------
  on_lab() {
    this.ui.lab = this.ui.lab || { frame: FRAMES[0].id, core: CORES[0].id, attack: ATTACKS[0].id, defense: DEFENSES[0].id, fight: '1' };
    this.ui.modal = null;
    this.startLab();
  }
  labBuild() {
    const L = this.ui.lab;
    const ids = STORY_SETS.flatMap((s) => SETS[s].cart);
    const parts = {};
    ALL_BASE_PARTS.forEach((slot, i) => { parts[slot] = ids[i % ids.length]; });
    return { frame: L.frame, core: L.core, attacks: [L.attack], defenses: [L.defense], upgrade: null, trim: 'brass', name: 'Lab Model', parts };
  }
  startLab() {
    const n = Number(this.ui.lab.fight) === 2 ? 2 : 1;
    const build = this.labBuild();
    this.cancelFightIntro();
    this.ui.animToken += 1;
    this.ui.animating = false;
    this.ui.fight = {
      lab: true,
      n,
      build,
      state: createFight({ build, fight: n, parts: ALL_BASE_PARTS, seed: newSeed(), track: this.data.track }),
      log: [],
      events: [],
      botStance: pickBattleStartingPose(`bot:${build.frame || 'default'}`),
      foeStance: pickBattleStartingPose(`foe:${n}`),
    };
    this.data.step = 'lab';
    this.ui.focusMain = true;
    this.ui.pendingIntro = n;
    this.render();
  }
  on_lab_auto() {
    const f = this.ui.fight;
    if (!f?.lab || this.ui.animating) return;
    if (f.state.phase === 'repair') { this.on_lab_repair(); return; }
    const a = suggestAction(f.state);
    if (a) this.on_move({ type: a.type, id: a.id });
  }
  on_lab_repair() {
    const f = this.ui.fight;
    if (!f?.lab || f.state.phase !== 'repair') return;
    for (let i = 0; i < f.state.repair.size; i++) f.state = repairBook(f.state).state;
    f.state = finishRepair(f.state);
    f.log = ['Repair shelf auto-completed (Defense Lab).', ...f.log];
  }
  on_lab_reset() { if (this.ui.fight?.lab) this.startLab(); }

  // ---------- ending, keepsake card & bonus shelf audit ----------
  on_card() { this.go('card'); }
  on_back_end() { this.go('end'); }

  bonusTrimUnlocked(id) {
    const t = TRIM_BY_ID[id];
    if (!t) return false;
    if (!t.bonus) return true;
    const n = this.data.stats.audits || 0;
    if (id === 'starlight') return n >= 1;
    if (id === 'velvet') return n >= 2;
    return false;
  }

  on_pick_card_trim(ds) {
    if (!this.bonusTrimUnlocked(ds.trim)) return;
    this.data.build = { ...this.data.build, trim: ds.trim };
    play('harp');
    this.ui.feedback = { kind: 'success', text: `Trim switched to ${TRIM_BY_ID[ds.trim].name}.` };
    this.announce(this.ui.feedback.text);
  }

  on_download_card() {
    const svgEl = this.root.querySelector('.card-bot svg');
    if (!svgEl) return;
    this.ui.feedback = { kind: 'info', text: 'Preparing your Collectible Bot Card PNG…' };
    downloadBotCardPNG({ svgEl, build: this.data.build, books: this.books })
      .then((fileName) => {
        play('chime');
        this.ui.feedback = { kind: 'success', text: `Saved ${fileName} to your device.` };
        this.announce(this.ui.feedback.text);
        this.render();
      })
      .catch(() => {
        this.ui.feedback = { kind: 'error', text: 'Could not save PNG on this browser. You can still use Print my Bot Card.' };
        this.announce(this.ui.feedback.text);
        this.render();
      });
  }

  startAudit(kind = 'fiction') {
    const isDewey = kind === 'dewey';
    const pool = isDewey
      ? DEWEY_AUDIT_IDS
      : ['a-kae', 'a-kan', 'a-kea', 'a-kel', 'a-ken', 'a-kim', 'a-kno', 'a-kow', 'a-kra', 'a-lan', 'a-lev'];
    const seed = newSeed();
    const { order, culprits } = makeAudit(pool, this.books, this.config, seed, 3);
    const state = createShelfState({
      shelf: order,
      cart: [],
      anchors: order.filter((id) => !culprits.includes(id)),
      eligible: culprits,
    });
    this.ui.audit = { kind: isDewey ? 'dewey' : 'fiction', state, culprits, done: false, seed };
    this.ui.hintLevel = {};
    this.go('audit');
    play('page');
  }

  on_start_audit(ds) {
    const def = this.data.track === 'nonfiction' ? 'dewey' : 'fiction';
    this.startAudit(ds?.kind ? (ds.kind === 'dewey' ? 'dewey' : 'fiction') : def);
  }
  on_audit_kind(ds) { this.startAudit(ds?.kind === 'dewey' ? 'dewey' : 'fiction'); }
  on_next_audit() { this.startAudit(this.ui.audit?.kind || (this.data.track === 'nonfiction' ? 'dewey' : 'fiction')); }

  // ---------- teacher ----------
  on_teacher_tab(ds) { this.ui.teacherTab = ds.tab; }
  on_teacher_track(ds) { this.ui.teacherTrack = ds.track === 'nonfiction' ? 'nonfiction' : 'fiction'; }

  on_teacher_jump(ds) {
    const targets = ['round:r1', 'round:r2', 'round:r3', 'round:r4', 'round:r5', 'ready:1', 'lookup', 'round:r6', 'round:r7', 'ready:2', 'audit'];
    const idx = targets.indexOf(ds.target);
    if (idx < 0) return;
    const track = ds.track === 'nonfiction' || ds.track === 'fiction'
      ? ds.track
      : (this.ui.teacherTrack || this.data.track || 'fiction');
    const settings = { ...this.data.settings };
    const teacher = { ...this.data.teacher };
    const seed = this.data.seed || newSeed();
    const prevAudits = this.data.stats.audits || 0;
    const d = freshData();
    d.track = track;
    d.settings = settings;
    d.teacher = teacher;
    d.seed = seed;
    d.stats.audits = prevAudits;
    d.flags.started = true;
    const o = makeOffers(seed);
    const completeRound = (r) => {
      const set = SETS[roundSetId(r, track)];
      const allIds = [...set.anchors, ...set.cart].sort((a, b) => compareInSection(BOOKS[a], BOOKS[b], this.config));
      d.shelves[set.id] = createShelfState({ shelf: allIds, cart: [], anchors: set.anchors, eligible: set.cart });
      for (const id of set.cart) {
        const res = assignPart(d.build, r, id);
        if (res.slot || res.charged) d.build = res.build;
      }
      if (r === 'r6') {
        d.flags.coachPicked = true;
        d.flags.coachPlaced = true;
        d.flags.tutorialQuiz = true;
      }
    };
    if (idx >= 1) { completeRound('r1'); }
    if (idx >= 2) { completeRound('r2'); d.build.frame = o.frame[0]; d.build.core = o.core[0]; d.made['r2:frame'] = true; d.made['r2:core'] = true; }
    if (idx >= 3) { completeRound('r3'); d.build.attacks = [o.attack[0]]; d.build.defenses = [o.defense[0]]; d.made['r3:attack'] = true; d.made['r3:defense'] = true; }
    if (idx >= 4) { completeRound('r4'); }
    if (idx >= 5) { completeRound('r5'); d.build.name = nameOffers(seed, 0)[0]; d.made['r5:name'] = true; }
    if (idx >= 6) { d.fights[1] = { won: true, moves: 6 }; }
    if (idx >= 8) {
      completeRound('r6');
      const extra = learnOffers(seed, d.build)[0];
      if (extra?.type === 'attack') d.build.attacks.push(extra.id);
      else if (extra?.type === 'defense') d.build.defenses.push(extra.id);
      d.made['r6:learn'] = true;
    }
    if (idx >= 9) { completeRound('r7'); d.build.upgrade = d.build.attacks[0]; d.made['r7:upgrade'] = true; }
    if (idx >= 10) { d.fights[2] = { won: true, moves: 8 }; }
    this.data = this.normalize(d);
    this.ui.modal = null;
    this.ui.fight = null;
    this.ui.audit = null;
    this.ui.hintLevel = {};
    if (ds.target === 'audit') {
      this.startAudit(track === 'nonfiction' ? 'dewey' : 'fiction');
    } else {
      this.go(ds.target);
      play('page');
    }
  }

  on_csv_preview() { this.previewCSV(); }
  previewCSV() { this.ui.csv = validateCatalogCSV(this.ui.csvText || '', this.config); this.render(); }
  on_csv_use() {
    if (!this.ui.csv?.records?.length) return;
    this.data.teacher.customRecords = this.ui.csv.records;
    this.rebuildCustomBooks();
    this.ui.csvSaved = true;
  }
  on_csv_template() { download('stacksmiths-catalog-template.csv', csvTemplate(), 'text/csv'); }
  on_export() { download('stacksmiths-progress.json', exportSave(this.data), 'application/json'); }
  importProgress(text) {
    try {
      const data = importSave(text);
      this.data = this.normalize(data);
      this.rebuildCustomBooks();
      setSound(this.data.settings.sound);
      this.prepareStep();
      this.cancelFightIntro();
      stopSpeech();
      this.ui.pendingIntro = null;
      this.ui.pendingBeat = null;
      this.ui.speaking = false;
      this.ui.audit = null;
      this.ui.animToken += 1;
      this.ui.animating = false;
      this.ui.modal = null;
      this.ui.fight = null;
      this.ui.notice = data.flags?.fromV1 ? 'That file is from the old version. Settings were imported; the story starts fresh.' : 'Progress imported.';
      this.save();
    } catch (e) {
      this.ui.notice = `Could not import: ${e.message}`;
    }
    this.render();
  }
  on_reset() {
    if (!globalThis.confirm || globalThis.confirm('Erase all Stacksmiths progress on this device?')) {
      this.cancelFightIntro();
      stopSpeech();
      const { teacher, settings } = this.data;
      clearSave(this.storage);
      this.data = freshData();
      this.data.seed = newSeed();
      this.data.teacher = teacher;
      this.data.settings = settings;
      this.ui = {
        ...this.ui, modal: null, held: null, fight: null, audit: null, feedback: null, quiz: null,
        animating: false, animToken: this.ui.animToken + 1, pendingIntro: null, pendingBeat: null, speaking: false, notice: 'Progress erased. Fresh start.',
      };
    }
  }
  on_print() { this.ui.modal = null; this.data.step = 'print'; }
  on_print_card() { this.ui.modal = null; if (this.data.build.frame) this.go('card'); }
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

  // ---------- render ----------
  render() {
    const active = document.activeElement;
    const key = this.ui.restoreKey || active?.dataset?.key || null;
    const sel = active && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
    this.ui.restoreKey = null;
    const reduce = this.reducedMotion();
    document.documentElement.classList.toggle('reduce-motion', Boolean(this.data.settings.reduceMotion));
    const flights = this.ui.flights;
    const introFight = this.ui.pendingIntro;
    const pendingBeat = this.ui.pendingBeat;
    const autoRead = this.ui.autoRead;
    this.ui.flights = [];
    this.ui.pendingIntro = null;
    this.ui.pendingBeat = null;
    this.ui.autoRead = false;
    this.cancelFightIntro();
    stopDuelSpotIdleLoop('all');
    this.ui.arriving = reduce ? [] : flights.filter((f) => !f.charged).map((f) => f.slot);
    this.ui.snapped = reduce && flights.length && !flights[flights.length - 1].charged ? flights[flights.length - 1].slot : null;
    this.root.innerHTML = renderApp(this);
    this.ui.justPlaced = null;
    this.ui.mood = null;
    this.ui.arriving = [];
    this.ui.snapped = null;
    // Focus management: keep focus on the same control, or move it sensibly.
    let target = null;
    let preventScroll = false;
    const pick = (s) => this.root.querySelector(s);
    if (this.ui.focusOverlay && pick('.overlay')) { target = pick('.overlay [data-autofocus]') || pick('.overlay h2'); this.ui.focusOverlay = false; this.ui.focusMain = false; }
    else if (this.ui.focusQuiz) { target = pick('[data-act="quiz"]'); this.ui.focusQuiz = false; }
    else if (this.ui.focusContinue) { target = pick('[data-act="continue"]'); this.ui.focusContinue = false; }
    else if (this.ui.focusFirstGap) { target = pick('.gap'); this.ui.focusFirstGap = false; }
    else if (this.ui.focusFirstBin) { target = pick('.bin-head:not([disabled])'); this.ui.focusFirstBin = false; }
    else if (this.ui.modal && !this.root.querySelector('.modal')?.contains(active)) { target = pick('.modal [data-autofocus]') || pick('.modal h2'); }
    else if (key && !this.ui.focusMain) { target = this.root.querySelector(`[data-key="${CSS.escape(key)}"]`); preventScroll = Boolean(this.ui.fromPointer); }
    if (!target && this.ui.focusMain) target = pick('.overlay [data-autofocus], .overlay h2') || pick('#main [data-autofocus], #main h2');
    if (!target && key) target = this.root.querySelector(`[data-key="${CSS.escape(key)}"]`);
    this.ui.focusMain = false;
    this.ui.fromPointer = false;
    if (target) {
      if (target.tagName === 'H2' && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll });
      if (sel && 'setSelectionRange' in target && target.dataset.key === key) { try { target.setSelectionRange(sel[0], sel[1]); } catch { /* ignore */ } }
    }
    const liveFight = this.ui.fight && (/^fight:|^lab$/.test(this.data.step));
    if (liveFight) {
      const f = this.ui.fight;
      const b = f.lab ? f.build : this.data.build;
      const disableLoop = reduce || this.combatSpeed() === 'turbo' || f.state.phase !== 'choose' || this.ui.animating;
      requestAnimationFrame(() => {
        syncArenaGroundContact(this.root);
        startDuelSpotIdleLoop(this.root, { frameId: b.frame, fightNum: f.n, disabled: disableLoop });
      });
    }
    if (!reduce) {
      this.flyParts(flights);
      if (introFight && this.combatSpeed() !== 'turbo') this.runFightIntro(introFight);
      if (pendingBeat) requestAnimationFrame(() => playBeatFX({ root: this.root, step: pendingBeat, onSfx: play }));
    }
    if (autoRead && this.data.settings.readAloud) {
      requestAnimationFrame(() => {
        const text = extractPageSpeech(this.root);
        if (!text) return;
        const started = speakText(text, {
          onEnd: () => {
            if (this.ui.speaking) { this.ui.speaking = false; this.render(); }
          },
        });
        if (started) {
          this.ui.speaking = true;
          const btn = this.root.querySelector('[data-act="speak"]');
          if (btn) btn.setAttribute('aria-pressed', 'true');
        }
      });
    }
  }

  reducedMotion() {
    return Boolean(this.data.settings.reduceMotion) || Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }

  cancelFightIntro() {
    this.ui.introToken = (this.ui.introToken || 0) + 1;
    const fn = this.ui.introCleanup;
    this.ui.introCleanup = null;
    if (fn) { try { fn(); } catch { /* ignore */ } }
  }

  runFightIntro(fightNum) {
    this.cancelFightIntro();
    const token = this.ui.introToken;
    const f = this.ui.fight;
    if (!f || f.state.phase !== 'choose' || this.ui.animating) return;
    const isAlive = () => this.ui.introToken === token && this.ui.fight === f && f.state.phase === 'choose' && !this.ui.animating;
    requestAnimationFrame(() => {
      if (!isAlive()) return;
      playFightEntranceFX({
        root: this.root,
        fightNum,
        isAlive,
        onSfx: play,
        onCleanup: (fn) => { if (this.ui.introToken === token) this.ui.introCleanup = fn; },
      }).finally(() => {
        if (this.ui.introToken === token) this.ui.introCleanup = null;
      });
    });
  }

  /** Fly each correctly shelved book in a glowing parabolic arc to its slot on the bot. */
  flyParts(flights) {
    flights.forEach((f, i) => {
      const dest = this.root.querySelector(`.bot [data-slot="${CSS.escape(f.slot)}"]`)
        || this.root.querySelector('.bot [data-slot="core"]')
        || this.root.querySelector('.bench .bot');
      const src = this.root.querySelector(`[data-book="${CSS.escape(f.bookId)}"]`);
      const land = () => {
        const el = this.root.querySelector(`.bot [data-slot="${CSS.escape(f.slot)}"]`);
        if (el && !f.charged) { el.classList.remove('arriving'); el.classList.add('snap-in'); }
        if (i === flights.length - 1) play('clink');
      };
      if (!dest || !src || !src.getClientRects().length || !dest.getClientRects().length) { land(); return; }
      flyPartArc({ srcEl: src, destEl: dest, book: this.books[f.bookId], color: f.color, label: f.label, delay: i * 130, onLand: land });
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
