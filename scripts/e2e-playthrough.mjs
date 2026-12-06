// End-to-end playthrough, keyboard only (focus + Enter), in a real browser.
// Plays: cold open -> shelve 6 -> tutorial quiz -> lantern note -> build
// Stacksmith -> Check Shelf -> kit -> duel 1 win -> Fern request -> sort ->
// shelve -> audit + explain -> loadout -> duel 2 win -> ending. Also checks
// layout at 1366x768, the phone tabs, reload/resume, and console errors.
//
// Optional tooling (not a project dependency):
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/serve.mjs 8080 &   then   node scripts/e2e-playthrough.mjs
// Env: BASE_URL (default http://localhost:8080/), PLAYWRIGHT_PATH, SHOTS (dir).
import { mkdirSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS || 'dist/e2e';
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const errors = [];
const log = (...a) => console.log('-', ...a);

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`console.${m.type()}: ${m.text()}`); });
  return { ctx, page };
}

const step = (page) => page.evaluate(() => globalThis.__stacksmiths.data.step);
async function press(page, key) {
  const sel = `[data-key="${key}"]`;
  await page.waitForSelector(sel, { timeout: 4000 });
  await page.focus(sel);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(40);
}
const exists = (page, key) => page.$(`[data-key="${key}"]`).then(Boolean);
async function shot(page, name) { await page.screenshot({ path: `${SHOTS}/${name}.png` }); }

// Correct gap for the held book, computed with the same pure logic the app uses.
async function correctGap(page, setId, id) {
  return page.evaluate(async ({ setId, id }) => {
    const { placeBook, isPlacementCorrect } = await import('/src/logic/shelf.js');
    const { compareInSection } = await import('/src/logic/callnumber.js');
    const app = globalThis.__stacksmiths;
    const st = app.data.shelves[setId];
    const B = app.books;
    for (let g = 0; g <= st.order.filter((x) => x !== id).length; g++) {
      const s = placeBook(st, id, g);
      const i = s.order.indexOf(id);
      const L = s.order[i - 1];
      const R = s.order[i + 1];
      if (isPlacementCorrect(s, id, B, app.config) && (!L || compareInSection(B[L], B[id], app.config) <= 0) && (!R || compareInSection(B[id], B[R], app.config) <= 0)) return g;
    }
    return -1;
  }, { setId, id });
}

async function shelveAll(page, setId, ids) {
  for (const id of ids) {
    await press(page, `pick:${id}`);
    const g = await correctGap(page, setId, id);
    if (g < 0) throw new Error(`no gap for ${id}`);
    await press(page, `gap:${g}`);
    if (await exists(page, 'quiz:letter')) { await press(page, 'quiz:letter'); log('tutorial quiz answered'); }
    if (await exists(page, 'req:lantern:hold')) {
      await shot(page, '03-lantern-request');
      await press(page, 'req:lantern:hold'); log('lantern request answered (hold)');
    }
  }
}

async function buildStacksmith(page, body) {
  await press(page, `body:${body}`);
  const snaps = await page.evaluate(() => [...document.querySelectorAll('[data-act="snap"]')].map((e) => e.dataset.snap));
  const legs = snaps.filter((s) => s.startsWith('leg'));
  for (const leg of legs) {
    const echo = await page.evaluate(() => document.querySelector('[data-act="pick-echo"]')?.dataset.id);
    if (!echo) throw new Error('no echo in tray');
    await press(page, `echo:${echo}`);
    await press(page, `snap:${leg}`);
  }
  // Decorate one more snap if an echo is left.
  const spare = await page.evaluate(() => document.querySelector('[data-act="pick-echo"]')?.dataset.id);
  const other = snaps.find((s) => !s.startsWith('leg'));
  if (spare && other) { await press(page, `echo:${spare}`); await press(page, `snap:${other}`); await press(page, 'rotate').catch(() => {}); }
  await press(page, 'test-step');
  log(`built ${body} on ${legs.length} legs, test step ok`);
}

async function playDuel(page, n) {
  await press(page, 'begin-duel');
  const line = await page.evaluate(async () => {
    const { solve } = await import('/src/logic/solver.js');
    return solve(globalThis.__stacksmiths.ui.duel.state, { maxDepth: 10, maxStates: 30000 }).winLine;
  });
  if (!line) throw new Error(`duel ${n}: no winning line from start`);
  for (const label of line) {
    const { group, i } = await page.evaluate(async (label) => {
      const { listOptions } = await import('/src/logic/duel.js');
      const all = listOptions(globalThis.__stacksmiths.ui.duel.state);
      const o = all.find((x) => x.label === label);
      return { group: o.group, i: all.filter((x) => x.group === o.group).indexOf(o) };
    }, label);
    await press(page, `group:${group}`);
    await press(page, `opt:${group}:${i}`);
    await press(page, 'duel-confirm');
  }
  const status = await page.evaluate(() => globalThis.__stacksmiths.ui.duel.state.status);
  if (status !== 'won') throw new Error(`duel ${n} status ${status}`);
  log(`duel ${n} won in ${line.length} turns: ${line.join(' / ')}`);
  await shot(page, `0${n === 1 ? 5 : 9}-duel${n}-won`);
  await press(page, 'duel-done');
}

async function checkFits(page, name) {
  const r = await page.evaluate(() => {
    const b = document.querySelector('[data-key="check-shelf"]')?.getBoundingClientRect();
    return { bottom: b?.bottom, vh: innerHeight, scrollH: document.documentElement.scrollHeight };
  });
  const ok = r.bottom !== undefined && r.bottom <= r.vh && r.scrollH <= r.vh;
  log(`${name}: Check Shelf bottom ${Math.round(r.bottom)} / viewport ${r.vh} -> ${ok ? 'visible without scrolling' : 'NOT VISIBLE'}`);
  if (!ok) errors.push(`${name}: Check Shelf not visible without scrolling`);
}

// ------------------------------------------------------------ full mission
{
  const { page, ctx } = await newPage({ width: 1366, height: 768 });
  await page.goto(BASE);
  await shot(page, '00-title');
  await press(page, 'start');
  for (let i = 0; i < 3; i++) await press(page, `cold-next-${i}`);
  if (await step(page) !== 'fiction') throw new Error('expected fiction after cold open');
  await shot(page, '01-fiction-start');
  await checkFits(page, '1366x768 fiction');
  await shelveAll(page, 'fiction', ['f-riv', 'f-pin', 'f-san']);
  // Reload mid-mission: progress must survive.
  await page.reload();
  const placedAfterReload = await page.evaluate(() => globalThis.__stacksmiths.data.shelves.fiction.order.length);
  log(`reload mid-mission: step=${await step(page)}, shelf has ${placedAfterReload} books`);
  if (await step(page) !== 'fiction' || placedAfterReload !== 14) errors.push('resume after reload failed');
  await shelveAll(page, 'fiction', ['f-tan', 'f-pac', 'f-pek', 'f-pow', 'f-ree', 'f-she', 'f-tuc']);
  await checkFits(page, '1366x768 full shelf');
  await press(page, 'pick:f-riv');
  await checkFits(page, '1366x768 full shelf, holding a book');
  await page.keyboard.press('Escape');
  await buildStacksmith(page, 'atlas-glider');
  await shot(page, '02-shelf-done-workshop');
  await press(page, 'check-shelf');
  if (await step(page) !== 'reward:fiction') throw new Error(`check shelf -> ${await step(page)}`);
  await shot(page, '04-reward');
  await press(page, 'choose-kit:plot');
  await playDuel(page, 1);
  await shot(page, '06-end1');
  await press(page, 'after-end1');

  // Fiction Wing Level 2: Near-Matches (10 books)
  if (await step(page) !== 'fiction2') throw new Error(`expected fiction2, got ${await step(page)}`);
  const f2Cart = await page.evaluate(() => [...globalThis.__stacksmiths.data.shelves.fiction2.cart]);
  await shelveAll(page, 'fiction2', f2Cart);
  await press(page, 'check-shelf');

  // Fiction Wing Level 3: No-Hint Fiction Audit (10 misplaced)
  if (await step(page) !== 'audit') throw new Error(`expected audit, got ${await step(page)}`);
  const hintBtn = await page.$('[data-key="hint"]');
  log(`audit shelf: hint button ${hintBtn ? 'PRESENT (should not be)' : 'absent'}`);
  if (hintBtn) errors.push('audit shows a hint button');
  const culprits = await page.evaluate(() => globalThis.__stacksmiths.data.flags.auditCulprits);
  await press(page, 'check-shelf');
  const auditMsg = await page.evaluate(() => globalThis.__stacksmiths.ui.feedback?.text || '');
  if (/FIC \//.test(auditMsg)) errors.push(`audit check names a book: ${auditMsg}`);
  const echoesBefore = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  await shelveAll(page, 'audit', culprits);
  const echoesAfter = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  log(`audit: check before fixing says "${auditMsg}"; echoes during fixing ${echoesBefore} -> ${echoesAfter}`);
  if (echoesAfter !== echoesBefore) errors.push('audit leaked correctness through early echoes');
  await press(page, 'check-shelf');
  await shot(page, '09a-audit-explain');
  await press(page, 'quiz:letter');
  await press(page, 'choose-kit:route');

  // Dewey Wing Entrance: Fern catalog lookup + 3-stage Section Sort (3 -> 5 -> 7 books)
  if (await step(page) !== 'mixed:request') throw new Error(`expected mixed:request, got ${await step(page)}`);
  await press(page, 'req-catalog-fern');
  await page.fill('[data-input="query"]', 'Nasser');
  await page.waitForTimeout(100);
  await shot(page, '07-catalog-nasser');
  await page.keyboard.press('Escape');
  await press(page, 'req:fern:copy1');
  if (await step(page) !== 'mixed:sort') throw new Error(`fern -> ${await step(page)}`);
  const sortStages = await page.evaluate(async () => {
    const { SETS, BOOKS } = await import('/src/data/books.js');
    const { sectionOf } = await import('/src/logic/callnumber.js');
    return SETS.mixed.sortStages.map((st) => st.cart.map((id) => [id, sectionOf(BOOKS[id].callNumber)]));
  });
  for (let s = 0; s < sortStages.length; s++) {
    for (const [id, bin] of sortStages[s]) { await press(page, `pick-sort:${id}`); await press(page, `bin:${bin}`); }
    if (s === 0) await shot(page, '08-sorted');
    await press(page, 'check-sort');
  }

  // Dewey Wing Level 1: Hundreds & Tens (10)
  if (await step(page) !== 'dewey1') throw new Error(`expected dewey1, got ${await step(page)}`);
  const d1Cart = await page.evaluate(() => [...globalThis.__stacksmiths.data.shelves.dewey1.cart]);
  await shelveAll(page, 'dewey1', d1Cart);
  await press(page, 'check-shelf');

  // Dewey Wing Level 2: Decimal Traps (10)
  if (await step(page) !== 'dewey2') throw new Error(`expected dewey2, got ${await step(page)}`);
  const d2Cart = await page.evaluate(() => [...globalThis.__stacksmiths.data.shelves.dewey2.cart]);
  await shelveAll(page, 'dewey2', d2Cart);
  await press(page, 'check-shelf');

  // Dewey Wing Level 3: Dewey Audit (10 misplaced, no hints)
  if (await step(page) !== 'dewey3') throw new Error(`expected dewey3, got ${await step(page)}`);
  if (await page.$('[data-key="hint"]')) errors.push('dewey3 audit shows a hint button');
  const d3Culprits = await page.evaluate(() => globalThis.__stacksmiths.data.flags.dewey3Culprits);
  await shelveAll(page, 'dewey3', d3Culprits);
  await press(page, 'check-shelf');
  await press(page, 'quiz:letter');
  await press(page, 'choose-kit:rescue');

  if (await step(page) !== 'loadout') throw new Error(`expected loadout, got ${await step(page)}`);
  await press(page, 'loadout:route');
  await shot(page, '09b-loadout');
  await press(page, 'to-duel2');
  await playDuel(page, 2);
  await shot(page, '10-ending');
  const d = await page.evaluate(() => { const a = globalThis.__stacksmiths; return { step: a.data.step, echoes: Object.keys(a.data.ledger.echoes).length, kits: a.data.kits, sets: a.data.ledger.sets, stats: a.data.stats }; });
  log(`final: ${JSON.stringify(d)}`);
  if (d.step !== 'end:2') errors.push(`ended at ${d.step}`);
  // Reload at the end: no duplicate rewards.
  await page.reload();
  const d2 = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  if (d2 !== d.echoes) errors.push('echo count changed after reload');
  await ctx.close();
}

// ------------------------------------------------------------ phone tabs
{
  const { page, ctx } = await newPage({ width: 390, height: 844 });
  await page.goto(BASE);
  await press(page, 'start');
  await press(page, 'cold-skip');
  const tabs = await page.$$('[data-act="tab"]');
  log(`390px: ${tabs.length} tabs`);
  if (tabs.length !== 2) errors.push('phone layout lacks Library/Workshop tabs');
  await press(page, 'pick:f-riv');
  await press(page, `gap:${await correctGap(page, 'fiction', 'f-riv')}`);
  await shot(page, '11-phone-library');
  await press(page, 'tab-workshop');
  await shot(page, '12-phone-workshop');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (overflow) errors.push('390px: horizontal overflow');
  await ctx.close();
}

// ------------------------------------------------------------ 200% zoom (683x384 CSS px)
{
  const { page, ctx } = await newPage({ width: 683, height: 384 });
  await page.goto(BASE);
  await press(page, 'start');
  await press(page, 'cold-skip');
  await shot(page, '13-zoom200');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (overflow) errors.push('200% zoom: horizontal overflow');
  await ctx.close();
}

await browser.close();
console.log(errors.length ? `\nPROBLEMS (${errors.length}):\n${errors.join('\n')}` : '\nE2E OK: full mission completed with no errors.');
process.exit(errors.length ? 1 : 0);
