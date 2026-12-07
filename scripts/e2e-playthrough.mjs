// End-to-end playthrough, keyboard only (focus + Enter), in a real browser.
// One Night in the Library: door -> desk -> Round 1 sort (3) -> reveal ->
// blueprint -> Round 2 fiction (5, frame + core choices, tutorial quiz) ->
// Round 3 near-matches (7, attack, defense, name + trim) -> wake -> WARNING ->
// note -> Ready -> Fight 1 (moves, 2 repair shelves) -> retreat -> catalog
// lookup -> Round 4 Dewey (5, learn a move) -> Round 5 decimals (7, upgrade) ->
// dawn -> Ready -> Fight 2 -> sunrise ending -> Bot Card.
// Also checks: reload/resume mid-round, no console errors, layout at 1366x768.
//
// Optional tooling (not a project dependency):
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/serve.mjs 8080 &   then   node scripts/e2e-playthrough.mjs
// Env: BASE_URL (default http://localhost:8080/), PLAYWRIGHT_PATH, SHOTS (dir),
//      VIEWPORT (e.g. 1280x800), SEED (number, fixes the offered options).
import { mkdirSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS || 'dist/e2e';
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
  return { step: a.data.step, pending: a.data.pendingChoice, quiz: Boolean(a.ui.quiz), roundDone: Boolean(a.ui.roundDone), phase: a.ui.fight?.state.phase || null, held: a.ui.held };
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
  await page.waitForTimeout(950); // let flights land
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

const correctBin = (id) => page.evaluate(async (bookId) => {
  const a = globalThis.__stacksmiths;
  const { sectionOf } = await import(new URL('src/logic/callnumber.js', location.href).href);
  return sectionOf(a.books[bookId].callNumber, a.config);
}, id);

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
while (guard++ < 400) {
  const s = await state();
  if (seen[seen.length - 1] !== s.step) { seen.push(s.step); }
  if (s.step === 'title') { await press('[data-act="start"], [data-act="resume-saved"]'); continue; }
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
  if (s.step === 'round:r1') {
    const ids = await page.$$eval('.cart [data-act="pick-sort"]', (els) => els.map((e) => e.dataset.id));
    if (!ids.length) { await page.waitForTimeout(100); continue; }
    await press(`.cart [data-act="pick-sort"][data-id="${ids[0]}"]`);
    const bin = await correctBin(ids[0]);
    await press(`[data-act="bin"][data-bin="${bin}"]`);
    if (ids.length === 2) await shot('round-r1');
    continue;
  }
  if (s.step.startsWith('round:')) {
    if (s.quiz) { await shot(`quiz-${s.step.split(':')[1]}`); await answerQuiz(); continue; }
    if (s.roundDone) { await shot(`done-${s.step.split(':')[1]}`); await press('[data-act="continue"]'); continue; }
    const before = await page.$$eval('.cart [data-act="pick"]', (els) => els.length);
    if (before === 3) await shot(`mid-${s.step.split(':')[1]}`);
    if (!reloaded && s.step === 'round:r3' && before === 4) {
      await page.reload();
      reloaded = true;
      const r = await state();
      if (r.step !== 'round:r3') errors.push(`after reload expected round:r3, got ${r.step}`);
      const left = await page.$$eval('.cart [data-act="pick"]', (els) => els.length);
      if (left !== 4) errors.push(`after reload expected 4 books on the cart, got ${left}`);
      log('reload + resume ok:', r.step, left, 'books left');
      continue;
    }
    if (!(await shelveOne())) await page.waitForTimeout(100);
    continue;
  }
  if (s.step === 'lookup') {
    await shot('lookup');
    await press('[data-act="modal"][data-modal="catalog"]');
    await page.keyboard.type('bats');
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

const final = await page.evaluate(() => {
  const a = globalThis.__stacksmiths;
  return { step: a.data.step, build: a.data.build, stats: a.data.stats };
});
log('steps:', seen.join(' > '));
log('final:', final.step, final.build.name, final.build.frame, final.build.core, final.build.attacks, final.build.defenses, 'upgrade', final.build.upgrade);
if (final.step !== 'card') errors.push(`did not reach the Bot Card (at ${final.step})`);
const parts = Object.values(final.build.parts).filter(Boolean).length;
log('parts built:', parts);
if (parts !== 27) errors.push(`expected 27 parts, got ${parts}`);
await browser.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS: full night played by keyboard at ${VW}x${VH}; ${shotsTaken.size} screenshots in ${SHOTS}`);
