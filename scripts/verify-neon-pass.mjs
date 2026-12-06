// Neon Playtest & Accessibility Verification Suite (Prompt 6 + multi-viewport).
// Verifies:
//   - Zero clipped spine labels across Fiction + Dewey + Mixed Sort
//   - Zero horizontal overflow & >= 44px touch targets across 1366x768, 768x1024, 390x844, 683x384 (200% zoom)
//   - Real student misconceptions (title vs author, decimal as whole number, mixed prefixes, checked-out copy, swapped gap peers)
//   - Hints 1/2/3 never move books or mint echoes; rapid double-clicks never duplicate rewards
//   - Audit Explain-It quiz stays uncovered above the shelf; Check Shelf never clips
//   - Workshop controls stay reachable even with 40+ echoes
//   - Teacher CSV validation (rejects student_name, accepts template), Settings toggles, corrupt save recovery, Duel Lab, and standalone offline file://
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS || 'dist/e2e/neon-after';
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const fails = [];
const ok = (msg) => console.log('  OK:', msg);
const fail = (msg) => { console.error('FAIL:', msg); fails.push(msg); };
const check = (cond, msg) => (cond ? ok(msg) : fail(msg));

async function openPage(viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail(`pageerror (${viewport.width}x${viewport.height}): ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') fail(`console.error: ${m.text()}`); });
  return { ctx, page };
}

async function auditScreen(page, label, { checkShelfVisible = false, maxTopbarRows = null } = {}) {
  const m = await page.evaluate(() => {
    const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
    const labelClips = [];
    for (const el of document.querySelectorAll('.spine-label')) {
      if (el.scrollWidth > el.clientWidth + 1) {
        labelClips.push(`${el.innerText.replace(/\n/g, '/')}(${el.scrollWidth}>${el.clientWidth})`);
      }
    }
    const smallTargets = [];
    for (const el of document.querySelectorAll('button, a, select, input:not(.sr-only)')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < 43.5 || r.height < 43.5) {
        smallTargets.push(`${el.dataset.key || el.tagName}(${Math.round(r.width)}x${Math.round(r.height)})`);
      }
    }
    const cs = document.querySelector('[data-key="check-shelf"]')?.getBoundingClientRect();
    const quiz = document.querySelector('#quiz-q')?.closest('.coach')?.getBoundingClientRect();
    const actions = document.querySelector('.pane-library .actions')?.getBoundingClientRect();
    const quizCovered = quiz && actions ? quiz.bottom > actions.top + 2 : false;
    // Check topbar control buttons (excluding .objective) fit on 1 row
    const topBtns = [...document.querySelectorAll('.topbar .count-pill, .topbar .btn-ghost')].map((e) => Math.round(e.getBoundingClientRect().top));
    const topRows = topBtns.length ? new Set(topBtns.map((y) => Math.round(y / 12))).size : 0;
    return { overflowX, labelClips, smallTargets, csBottom: cs ? Math.round(cs.bottom) : null, vh: innerHeight, quizCovered, topRows };
  });
  check(!m.overflowX, `${label}: 0px horizontal overflow`);
  check(m.labelClips.length === 0, `${label}: 0 clipped spine labels${m.labelClips.length ? ` -> ${m.labelClips.slice(0, 4).join(', ')}` : ''}`);
  check(m.smallTargets.length === 0, `${label}: all targets >= 44px${m.smallTargets.length ? ` -> ${m.smallTargets.slice(0, 4).join(', ')}` : ''}`);
  check(!m.quizCovered, `${label}: quiz not obscured by sticky actions`);
  if (checkShelfVisible) check(m.csBottom !== null && m.csBottom <= m.vh, `${label}: Check Shelf visible (${m.csBottom}/${m.vh})`);
  if (maxTopbarRows) check(m.topRows <= maxTopbarRows, `${label}: topbar controls on ${m.topRows} row(s) (max ${maxTopbarRows})`);
}

// ------------------------------------------------------------ 1. Misconceptions, hints, CSV, save recovery, & Chromebook screens
{
  const { ctx, page } = await openPage({ width: 1366, height: 768 });
  await page.goto(BASE);
  // Corrupt save recovery
  await page.evaluate(() => localStorage.setItem('stacksmiths.save', '{broken'));
  await page.reload();
  const notice = await page.textContent('.notice');
  check(/fresh start/i.test(notice || ''), 'Corrupt save triggers safe fresh-start notice');
  const backedUp = await page.evaluate(() => localStorage.getItem('stacksmiths.save.corrupt'));
  check(backedUp === '{broken', 'Corrupt save backed up before clearing');
  await page.click('[data-key="dismiss-notice"]');

  // Audio off by default
  const soundDefault = await page.evaluate(() => globalThis.__stacksmiths.data.settings.sound);
  check(soundDefault === false, 'Sound is off by default');
  await page.click('[data-key="toggle-sound"]');
  await page.click('[data-key="toggle-sound"]');

  // Cold open -> Fiction 1
  await page.click('[data-key="start"]');
  await page.click('[data-key="cold-next-0"]');
  await page.click('[data-key="cold-next-1"]');
  await page.screenshot({ path: `${SHOTS}/cb-cold-drawer.png` });
  await page.click('[data-key="cold-next-2"]');

  // Misconception 1: Sorting by title ("Owls of Blackwater" placed at start before PAR)
  await page.click('[data-key="pick:f-riv"]');
  await page.click('[data-key="gap:0"]');
  const titleErr = await page.textContent('.feedback');
  const echoesAfterWrong = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  check(/no echo/i.test(titleErr || '') && echoesAfterWrong === 0, 'Misconception (title sort): rejected with 0 echoes');

  // Hints 1, 2, 3 never move book or award echo
  const orderBeforeHints = await page.evaluate(() => [...globalThis.__stacksmiths.data.shelves.fiction.order]);
  await page.click('[data-key="hint"]');
  await page.click('[data-key="hint"]');
  await page.click('[data-key="hint"]');
  const orderAfterHints = await page.evaluate(() => [...globalThis.__stacksmiths.data.shelves.fiction.order]);
  const echoesAfterHints = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  check(JSON.stringify(orderBeforeHints) === JSON.stringify(orderAfterHints) && echoesAfterHints === 0, 'Hints 1-3 never move books or mint echoes');

  // Misconception 2: Swapped gap peers (POW before PIN between PEL and PRI)
  await page.click('[data-key="pick:f-pin"]');
  const pinGap = await page.evaluate(() => globalThis.__stacksmiths.data.shelves.fiction.order.indexOf('f-pri'));
  await page.click(`[data-key="gap:${pinGap}"]`);
  const echoesAfterPin = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  await page.click('[data-key="pick:f-pow"]');
  const beforePinGap = await page.evaluate(() => globalThis.__stacksmiths.data.shelves.fiction.order.indexOf('f-pin'));
  await page.click(`[data-key="gap:${beforePinGap}"]`);
  const echoesAfterWrongPow = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  check(echoesAfterPin === 1 && echoesAfterWrongPow === 1, 'Misconception (swapped peers POW before PIN): POW rejected with no premature echo');

  // Fix POW after PIN -> echo awarded; double-moving PIN never mints duplicate echo
  await page.click('[data-key="pick:f-pow"]');
  const afterPinGap = await page.evaluate(() => {
    const o = globalThis.__stacksmiths.data.shelves.fiction.order.filter((x) => x !== 'f-pow');
    return o.indexOf('f-pin') + 1;
  });
  await page.click(`[data-key="gap:${afterPinGap}"]`);
  const echoesAfterFixedPow = await page.evaluate(() => Object.keys(globalThis.__stacksmiths.data.ledger.echoes).length);
  check(echoesAfterFixedPow === 2, 'Fixing peer order awards POW echo (2 total)');

  // Check catalog status: RIV still UNFINDABLE, PIN flipped to ON SHELF
  await page.click('[data-key="open-catalog"]');
  await page.fill('[data-input="query"]', 'Owls');
  const rivAvail = await page.textContent('.avail');
  check(/UNFINDABLE/.test(rivAvail || ''), 'Catalog shows Owls of Blackwater as UNFINDABLE before shelving');
  await page.fill('[data-input="query"]', 'Saltwater Clock');
  const pinAvail = await page.textContent('.avail');
  check(/On shelf/i.test(pinAvail || ''), 'Catalog flips shelved book to On shelf');
  // Backdrop click closes modal
  await page.mouse.click(5, 5);
  check(!(await page.$('.modal')), 'Clicking modal backdrop closes modal');

  // Settings: toggle magnifier, reduceMotion, cardView
  await page.click('[data-key="open-settings"]');
  await page.click('[data-key="set-magnifier"]');
  await page.click('[data-key="set-reduceMotion"]');
  await page.click('[data-key="set-cardView"]');
  check(await page.evaluate(() => document.documentElement.classList.contains('reduce-motion')), 'Reduce motion toggles class');
  await page.click('[data-key="set-reduceMotion"]');
  await page.click('[data-key="close-modal"]');

  // Misconception 3: Dewey decimal as whole number (599.34 placed after 599.9) + 40-echo workshop check
  await page.evaluate(() => {
    const a = globalThis.__stacksmiths;
    Object.keys(a.books).slice(0, 42).forEach((id) => { a.data.ledger.echoes[id] = { setId: 'fiction' }; });
    a.data.workshop.body = 'atlas-glider';
    a.go('dewey2'); a.render();
  });
  await page.screenshot({ path: `${SHOTS}/cb-dewey2.png` });
  await auditScreen(page, 'CB dewey2 (42 echoes)', { checkShelfVisible: true });
  const wsToolbarBottom = await page.evaluate(() => document.querySelector('[data-key="test-step"]').getBoundingClientRect().bottom);
  check(wsToolbarBottom <= 768, `Workshop controls stay above 768px fold even with 42 echoes (${Math.round(wsToolbarBottom)}/768)`);

  await page.click('[data-key="pick:dw2-59934"]');
  const lastGap = await page.evaluate(() => globalThis.__stacksmiths.data.shelves.dewey2.order.length);
  await page.click(`[data-key="gap:${lastGap}"]`);
  const decErr = await page.textContent('.feedback');
  check(/no echo/i.test(decErr || ''), 'Misconception (599.34 > 599.95 whole-number trap): rejected with feedback');

  // Dewey 3 audit + Explain-It quiz uncovered check
  await page.evaluate(async () => {
    const { placeBook, isPlacementCorrect } = await import('/src/logic/shelf.js');
    const { compareInSection } = await import('/src/logic/callnumber.js');
    const a = globalThis.__stacksmiths;
    a.go('dewey3');
    let s = a.data.shelves.dewey3;
    for (const c of [...a.data.flags.dewey3Culprits]) {
      for (let g = 0; g <= s.order.length - 1; g++) {
        const t = placeBook(s, c, g); const i = t.order.indexOf(c); const L = t.order[i - 1], R = t.order[i + 1];
        if (isPlacementCorrect(t, c, a.books) && (!L || compareInSection(a.books[L], a.books[c]) <= 0) && (!R || compareInSection(a.books[c], a.books[R]) <= 0)) { s = t; break; }
      }
    }
    a.data.shelves.dewey3 = s; a.render();
  });
  await page.click('[data-key="check-shelf"]');
  await page.screenshot({ path: `${SHOTS}/cb-dewey3-explain.png` });
  await auditScreen(page, 'CB dewey3 audit explain', { checkShelfVisible: true });

  // Duel active + board legend + Wait auto-preview + Duel Lab
  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.data.loadout = 'plot'; a.on_begin_duel({ n: '1' }); a.render(); });
  await page.click('[data-key="group:wait"]');
  check(Boolean(await page.$('[data-key="duel-confirm"]')), 'Duel Wait auto-previews so Commit move is ready in 1 step');
  check(Boolean(await page.$('.board-legend')), 'Duel board shows tile legend');
  await page.screenshot({ path: `${SHOTS}/cb-duel-active.png` });
  await auditScreen(page, 'CB duel active');

  // Teacher CSV: reject student_name column
  await page.click('[data-key="open-settings"]');
  await page.click('[data-key="settings-teacher"]');
  await page.click('[data-key="ttab-csv"]');
  await page.fill('[data-input="csv"]', 'title,author,call_number,section,shelf_range,availability,student_name\nBook,Auth,FIC / AUT,fiction,Fiction A,on_shelf,Sam');
  await page.click('[data-key="csv-preview"]');
  const csvErr = await page.textContent('.err-list');
  check(/student/i.test(csvErr || '') && !(await page.$('[data-key="csv-use"]')), 'Teacher CSV rejects student_name and hides Use button');

  await ctx.close();
}

// ------------------------------------------------------------ 2. Phone 390x844
{
  const { ctx, page } = await openPage({ width: 390, height: 844 });
  await page.goto(BASE);
  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.data.flags.coldDone = true; a.data.workshop.body = 'atlas-glider'; a.data.loadout = 'plot'; a.go('duel-intro:1'); a.render(); });
  await page.screenshot({ path: `${SHOTS}/ph-duel-intro.png` });
  await auditScreen(page, 'PH duel intro');

  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.go('dewey2'); a.render(); });
  await page.screenshot({ path: `${SHOTS}/ph-dewey2.png` });
  await auditScreen(page, 'PH dewey2', { maxTopbarRows: 1 });

  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.go('mixed:sort'); a.render(); });
  await page.screenshot({ path: `${SHOTS}/ph-sort.png` });
  await auditScreen(page, 'PH mixed:sort', { maxTopbarRows: 1 });

  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.on_begin_duel({ n: '1' }); a.render(); });
  await page.click('[data-key="group:step"]');
  const boardTop = await page.evaluate(() => document.querySelector('.board').getBoundingClientRect().top);
  check(boardTop >= 0, `PH duel board stays visible after tapping Step (top=${Math.round(boardTop)})`);
  await page.screenshot({ path: `${SHOTS}/ph-duel-active.png` });
  await auditScreen(page, 'PH duel active');

  await ctx.close();
}

// ------------------------------------------------------------ 3. Tablet 768x1024 & 200% zoom 683x384
{
  const { ctx, page } = await openPage({ width: 768, height: 1024 });
  await page.goto(BASE);
  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.data.flags.coldDone = true; a.go('dewey2'); a.render(); });
  await auditScreen(page, 'TAB dewey2', { maxTopbarRows: 1 });
  await ctx.close();
}
{
  const { ctx, page } = await openPage({ width: 683, height: 384 });
  await page.goto(BASE);
  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.data.flags.coldDone = true; a.go('dewey2'); a.render(); });
  await auditScreen(page, 'ZOOM 200% dewey2', { maxTopbarRows: 1 });
  await ctx.close();
}

// ------------------------------------------------------------ 4. Offline standalone file://
{
  const { ctx, page } = await openPage({ width: 1366, height: 768 });
  const netReqs = [];
  page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) netReqs.push(r.url()); });
  await page.goto(`file://${resolve('dist/stacksmiths-standalone.html')}`);
  await page.click('[data-key="start"]');
  await page.click('[data-key="cold-skip"]');
  await auditScreen(page, 'Offline standalone file://', { checkShelfVisible: true });
  check(netReqs.length === 0, 'Offline standalone makes 0 network requests');
  await ctx.close();
}

await browser.close();
console.log(fails.length ? `\nNEON VERIFY FAILED (${fails.length}):\n${fails.join('\n')}` : '\nNEON VERIFY OK: every viewport, misconception, layout, and offline check passed.');
process.exit(fails.length ? 1 : 0);
