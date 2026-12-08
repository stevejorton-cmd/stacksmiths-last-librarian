// End-to-end playthrough, keyboard only (focus + Enter), in a real browser.
// Supports TRACK=fiction (default) or TRACK=nonfiction:
// Title 2-choice picker -> door -> desk -> 5 Empty-Cart rounds (3, 4, 5, 6, 7 books) ->
// reveal -> blueprint -> frame/core/attack/defense/name choices -> wake -> WARNING ->
// note -> Ready -> Defend 1 (Dog-Ear + 2 empty-cart repair carts) -> retreat ->
// catalog lookup -> Round 6 stocked shelf (5 books + quick check + learn) ->
// Round 7 stocked shelf (7 books + upgrade) -> dawn -> Ready -> Defend 2 (Chaos +
// 2 stocked repair shelves) -> sunrise ending -> Bot Card.
// Also checks: reload/resume mid-round, no console errors, layout at 1366x768.
//
// Env: BASE_URL (default http://localhost:8080/), PLAYWRIGHT_PATH, SHOTS (dir),
//      VIEWPORT (e.g. 1280x800), SEED (number), TRACK (fiction | nonfiction).
import { mkdirSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const TRACK = process.env.TRACK === 'nonfiction' ? 'nonfiction' : 'fiction';
const SHOTS = process.env.SHOTS || `dist/e2e/${TRACK}`;
const [VW, VH] = (process.env.VIEWPORT || '1366x768').split('x').map(Number);
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const errors = [];
const log = (...a) => console.log('-', ...a);

const ctx = await browser.newContext({ viewport: { width: VW, height: VH } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`console.${m.type()}: ${m.text()}`); });

const state = () => page.evaluate(() => {
  const a = globalThis.__stacksmiths;
  return { step: a.data.step, track: a.data.track, pending: a.data.pendingChoice, quiz: Boolean(a.ui.quiz), roundDone: Boolean(a.ui.roundDone), phase: a.ui.fight?.state.phase || null, held: a.ui.held };
});

async function press(sel) {
  const el = page.locator(sel).first();
  await el.waitFor({ state: 'attached', timeout: 4000 });
  await el.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(60);
}

const shotsTaken = new Set();
async function shot(name) {
  if (shotsTaken.has(name)) return;
  shotsTaken.add(name);
  await page.waitForTimeout(900); // let flights land
  await page.screenshot({ path: `${SHOTS}/${String(shotsTaken.size).padStart(2, '0')}-${name}.png` });
}

/** Correct gap for the held book, computed with the real shelf logic. */
const correctGap = () => page.evaluate(async () => {
  const a = globalThis.__stacksmiths;
  const { orderWithout, placeBook, isPlacementCorrect } = await import(new URL('src/logic/shelf.js', location.href).href);
  const shelf = a.data.shelves[a.activeSetId()];
  const id = a.ui.held;
  const base = orderWithout(shelf, id);
  for (let i = 0; i <= base.length; i++) if (isPlacementCorrect(placeBook(shelf, id, i), id, a.books, a.config)) return i;
  return -1;
});

async function shelveOne() {
  const ids = await page.$$eval('.cart [data-act="pick"]', (els) => els.map((e) => e.dataset.id));
  if (!ids.length) return false;
  await press(`.cart [data-act="pick"][data-id="${ids[0]}"]`);
  const gap = await correctGap();
  if (gap < 0) throw new Error(`No correct gap for ${ids[0]}`);
  await press(`[data-act="place"][data-gap="${gap}"]`);
  return true;
}

async function answerQuiz() {
  const correct = await page.evaluate(() => globalThis.__stacksmiths.ui.quiz.options.find((o) => o.correct).id);
  await press(`[data-act="quiz"][data-id="${correct}"]`);
}

await page.goto(BASE);
await page.evaluate(() => { localStorage.clear(); });
if (process.env.SEED) await page.evaluate((s) => { const a = globalThis.__stacksmiths; a.data.seed = Number(s); a.save(); }, process.env.SEED);
await page.reload();
await shot('title');

let guard = 0;
let reloaded = false;
const seen = [];
while (guard++ < 500) {
  const s = await state();
  if (seen[seen.length - 1] !== s.step) { seen.push(s.step); }
  if (s.step === 'title') { await press(`[data-key="start-${TRACK}"]`); continue; }
  if (s.step.startsWith('intro:')) { await shot(s.step.replace(':', '-')); await press('[data-act="next"]'); continue; }
  if (s.pending) {
    await shot(`choice-${s.pending.kind}`);
    if (s.pending.kind === 'name') {
      await press('[data-act="reroll-name"]');
      await press('.name-btn >> nth=1');
      await press('[data-act="pick-trim"] >> nth=2');
      await press('[data-act="confirm-name"]');
    } else {
      await press('.choice-card >> nth=1');
    }
    continue;
  }
  if (s.step.startsWith('beat:')) {
    await shot(s.step.replace(':', '-'));
    if (s.step === 'beat:warning') {
      const anim = await page.$eval('.alarm-wash', (el) => getComputedStyle(el).animationName);
      if (anim !== 'alarm-pulse') errors.push(`alarm wash not animating (${anim})`);
    }
    await press('[data-act="next"]');
    continue;
  }
  if (s.step.startsWith('round:')) {
    if (s.quiz) { await shot(`quiz-${s.step.split(':')[1]}`); await answerQuiz(); continue; }
    if (s.roundDone) { await shot(`done-${s.step.split(':')[1]}`); await press('[data-act="continue"]'); continue; }
    const before = await page.$$eval('.cart [data-act="pick"]', (els) => els.length);
    if (s.step === 'round:r1' && before === 3) await shot('round-r1-empty');
    if (s.step === 'round:r6' && before === 5) await shot('round-r6-stocked');
    if (before === 2 && (s.step === 'round:r1' || s.step === 'round:r5' || s.step === 'round:r7')) await shot(`mid-${s.step.split(':')[1]}`);
    if (!reloaded && s.step === 'round:r5' && before === 4) {
      await page.reload();
      reloaded = true;
      const r = await state();
      if (r.step !== 'round:r5' || r.track !== TRACK) errors.push(`after reload expected round:r5/${TRACK}, got ${r.step}/${r.track}`);
      const left = await page.$$eval('.cart [data-act="pick"]', (els) => els.length);
      if (left !== 4) errors.push(`after reload expected 4 books on the pile, got ${left}`);
      log('reload + resume ok:', r.step, r.track, left, 'books left');
      continue;
    }
    if (!(await shelveOne())) await page.waitForTimeout(100);
    continue;
  }
  if (s.step === 'lookup') {
    await shot('lookup');
    await press('[data-act="modal"][data-modal="catalog"]');
    await page.keyboard.type(TRACK === 'nonfiction' ? 'bats' : 'clockmaker');
    await page.waitForTimeout(150);
    await shot('catalog');
    await press('[data-act="close-modal"]');
    await press('[data-act="request-answer"][data-id="right"]');
    continue;
  }
  if (s.step.startsWith('ready:')) {
    await shot(s.step.replace(':', '-'));
    if (s.step === 'ready:2') await press('[data-act="swap"][data-kind="attack"][aria-pressed="false"]');
    await press('[data-act="begin-fight"]');
    continue;
  }
  if (s.step.startsWith('fight:')) {
    const n = s.step.split(':')[1];
    if (s.phase === 'won') { await shot(`fight${n}-won`); await press('[data-act="fight-done"]'); continue; }
    if (s.phase === 'repair') {
      await shot(`fight${n}-repair`);
      if (!(await shelveOne())) await page.waitForTimeout(100);
      continue;
    }
    await shot(`fight${n}`);
    const a = await page.evaluate(async () => {
      const { suggestAction } = await import(new URL('src/logic/fight.js', location.href).href);
      return suggestAction(globalThis.__stacksmiths.ui.fight.state);
    });
    await press(`[data-act="move"][data-type="${a.type}"][data-id="${a.id}"]`);
    await page.waitForFunction(() => !globalThis.__stacksmiths.ui.animating, { timeout: 6000 });
    continue;
  }
  if (s.step === 'end') { await shot('sunrise-end'); await press('[data-act="card"]'); continue; }
  if (s.step === 'card') { await shot('bot-card'); break; }
  throw new Error(`Unhandled step ${s.step}`);
}

const final = await page.evaluate(async () => {
  const a = globalThis.__stacksmiths;
  const { totalBooksBuilt } = await import(new URL('src/logic/build.js', location.href).href);
  return { step: a.data.step, track: a.data.track, build: a.data.build, stats: a.data.stats, totalBooks: totalBooksBuilt(a.data.build) };
});
log('track:', final.track, 'steps:', seen.join(' > '));
log('final:', final.step, final.build.name, final.build.frame, final.build.core, final.build.attacks, final.build.defenses, 'upgrade', final.build.upgrade);
if (final.step !== 'card') errors.push(`did not reach the Bot Card (at ${final.step})`);
if (final.track !== TRACK) errors.push(`expected track ${TRACK}, got ${final.track}`);
const parts = Object.values(final.build.parts).filter(Boolean).length;
log('parts built:', parts, 'total books organized:', final.totalBooks);
if (parts !== 27) errors.push(`expected 27 SVG parts, got ${parts}`);
if (final.totalBooks !== 37) errors.push(`expected 37 total books organized, got ${final.totalBooks}`);
await browser.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS (${TRACK}): full night played by keyboard at ${VW}x${VH}; ${shotsTaken.size} screenshots in ${SHOTS}`);
