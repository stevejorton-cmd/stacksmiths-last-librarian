// Chromebook + accessibility verification for "One Night in the Library".
// Verifies, at 1366x768, 1280x800 and 683x384 (1366x768 at 200% zoom):
//   - no horizontal overflow, no clipped spine labels, every target >= 44px
//   - Check Shelf / Continue stays on screen in every round, holding a book or not
//   - the quiz is never hidden behind the sticky action bar
//   - choice overlays, beats, Ready card, fights (moves + repair shelf), ending, Bot Card
// Plus: the WARNING wash pulses at <= 3 flashes/s and is a steady glow under
// reduced motion (OS setting and in-app setting), sound is off by default,
// corrupt saves recover, CSV rejects student columns, names are picked (no text
// box), the word "game" never appears, the Fight Lab wins, and the standalone
// file works offline from file:// with zero network requests.
//
//   node scripts/serve.mjs 8080 &  npm run build  then  node scripts/verify-neon-pass.mjs
// Env: BASE_URL, PLAYWRIGHT_PATH, SHOTS.
import { mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS || 'dist/e2e/verify';
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const fails = [];
let oks = 0;
const ok = () => { oks += 1; };
const fail = (msg) => { console.error('FAIL:', msg); fails.push(msg); };
const check = (cond, msg) => (cond ? ok(msg) : fail(msg));

async function openPage(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail(`pageerror (${viewport.width}x${viewport.height}): ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') fail(`console.${m.type()}: ${m.text()}`); });
  return { ctx, page };
}

async function audit(page, label, { actionsVisible = false } = {}) {
  const m = await page.evaluate(() => {
    const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
    const labelClips = [];
    for (const el of document.querySelectorAll('.spine-label')) {
      if (el.scrollWidth > el.clientWidth + 1) labelClips.push(`${el.innerText.replace(/\n/g, '/')}(${el.scrollWidth}>${el.clientWidth})`);
    }
    const small = [];
    for (const el of document.querySelectorAll('button, a, select, input:not(.sr-only)')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || el.closest('[inert]')) continue;
      if (r.width < 43.5 || r.height < 43.5) small.push(`${el.dataset.key || el.tagName}(${Math.round(r.width)}x${Math.round(r.height)})`);
    }
    const act = document.querySelector('[data-key="check-shelf"], [data-key="continue"], [data-key="begin-fight"]')?.getBoundingClientRect();
    const quiz = document.querySelector('#quiz-q')?.closest('.coach')?.getBoundingClientRect();
    const bar = document.querySelector('.actions')?.getBoundingClientRect();
    const words = /\bgames?\b/i.test(document.body.innerText);
    const fightWords = /\bfights?\b|\bfighting\b/i.test(document.body.innerText);
    const attackWords = /\battacks?\b/i.test(document.body.innerText);
    return { overflowX, labelClips, small, actBottom: act ? Math.round(act.bottom) : null, vh: innerHeight, quizCovered: Boolean(quiz && bar && quiz.bottom > bar.top + 2), words, fightWords, attackWords };
  });
  check(!m.overflowX, `${label}: horizontal overflow`);
  check(m.labelClips.length === 0, `${label}: clipped spine labels ${m.labelClips.slice(0, 4).join(', ')}`);
  check(m.small.length === 0, `${label}: targets under 44px ${m.small.slice(0, 5).join(', ')}`);
  check(!m.quizCovered, `${label}: quiz hidden behind the action bar`);
  check(!m.words, `${label}: the word "game" appears`);
  check(!m.fightWords, `${label}: the word "fight" appears`);
  check(!m.attackWords, `${label}: the word "attack" appears`);
  if (actionsVisible) check(m.actBottom !== null && m.actBottom <= m.vh, `${label}: main action off screen (${m.actBottom}/${m.vh})`);
}

/** Jump straight to a step with a believable build (parts from all earlier rounds). */
async function jump(page, step, { pending = null, through = null } = {}) {
  await page.evaluate(async ({ step, pending, through }) => {
    const a = globalThis.__stacksmiths;
    const B = await import(new URL('src/logic/build.js', location.href).href);
    const { SETS } = await import(new URL('src/data/books.js', location.href).href);
    const o = a.offers;
    let b = { ...B.createBuild(), frame: o.frame[0], core: o.core[0], attacks: [o.attack[0]], defenses: [o.defense[0]], name: a.nameChoices()[0], trim: 'copper' };
    const upto = through ? B.ROUND_ORDER.indexOf(through) : B.ROUND_ORDER.length - 1;
    for (const r of B.ROUND_ORDER.slice(0, upto + 1)) for (const id of SETS[B.ROUNDS[r].set].cart) b = B.assignPart(b, r, id).build;
    if (!through || B.ROUND_ORDER.indexOf(through) >= 3) b.attacks = [o.attack[0], o.attack[1]];
    if (!through) b.upgrade = o.attack[0];
    a.data.build = b;
    for (const k of ['r2:frame', 'r2:core', 'r3:attack', 'r3:defense', 'r3:name', 'r5:learn', 'r6:upgrade']) a.data.made[k] = true;
    a.data.flags.started = true;
    a.data.flags.coachPicked = true;
    a.data.flags.coachPlaced = true;
    a.ui.fight = null;
    a.go(step);
    a.data.pendingChoice = pending;
    a.render();
  }, { step, pending, through });
  await page.waitForTimeout(80);
}

const roundBefore = { r2: 'r1', r3: 'r2', r5: 'r3', r6: 'r5' };

// ------------------------------------------------------------ 1. Screens at every Chromebook size
for (const vp of [{ width: 1366, height: 768 }, { width: 1280, height: 800 }, { width: 683, height: 384 }]) {
  const tag = `${vp.width}x${vp.height}`;
  const narrow = vp.width < 900;
  const { ctx, page } = await openPage(vp);
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  if (vp.width === 1366) {
    check(await page.evaluate(() => globalThis.__stacksmiths.data.settings.sound === false), 'Sound is off by default');
  }
  await audit(page, `${tag} title`);
  await page.click('[data-key="start"]');
  await audit(page, `${tag} intro 0`);
  await page.click('[data-key="intro-next-0"]');
  await audit(page, `${tag} intro 1`);

  // Round 1 holding a book
  await jump(page, 'round:r1');
  await page.evaluate(() => { const a = globalThis.__stacksmiths; a.data.build = { ...a.data.build, parts: {}, bookSlot: {}, frame: null, core: null, attacks: [], defenses: [], name: null }; a.data.made = {}; a.render(); });
  await page.click('.cart [data-act="pick-sort"] >> nth=0');
  await audit(page, `${tag} round 1 holding`);
  if (!narrow) await page.screenshot({ path: `${SHOTS}/${tag}-r1.png` });

  for (const r of ['r2', 'r3', 'r5', 'r6']) {
    await jump(page, `round:${r}`, { through: roundBefore[r] });
    await audit(page, `${tag} round ${r}`, { actionsVisible: !narrow });
    await page.click('.cart [data-act="pick"] >> nth=0');
    await audit(page, `${tag} round ${r} holding`, { actionsVisible: !narrow });
    if (!narrow) {
      const shelfVisible = await page.evaluate(() => {
        const barTop = document.querySelector('.pane-library .actions')?.getBoundingClientRect().top ?? innerHeight;
        return [...document.querySelectorAll('.gap, .shelf-row .spine')].every((el) => el.getBoundingClientRect().bottom <= barTop + 1);
      });
      check(shelfVisible, `${tag} round ${r}: every gap and spine visible above actions while holding a book`);
      await page.screenshot({ path: `${SHOTS}/${tag}-${r}-holding.png` });
    }
  }
  // Tutorial quiz (Round 2) must not hide behind the action bar
  await page.evaluate(async () => {
    const a = globalThis.__stacksmiths;
    const { explainQuiz } = await import(new URL('src/logic/shelf.js', location.href).href);
    a.go('round:r2');
    const sh = a.data.shelves.fic5;
    a.ui.quiz = { kind: 'tutorial', ...explainQuiz({ ...sh, order: [...sh.order, sh.cart[0]], cart: sh.cart.slice(1) }, sh.cart[0], a.books, a.config) };
    a.render();
  });
  await audit(page, `${tag} round 2 quiz`, { actionsVisible: !narrow });

  // Choice overlays
  for (const [round, kind] of [['r2', 'frame'], ['r2', 'core'], ['r3', 'attack'], ['r3', 'defense'], ['r5', 'learn'], ['r6', 'upgrade'], ['r3', 'name']]) {
    await jump(page, `round:${round}`, { pending: { round, kind }, through: kind === 'name' ? 'r3' : roundBefore[round] });
    check(await page.$('.overlay'), `${tag} ${kind} overlay shows`);
    if (kind === 'name') check(!(await page.$('.overlay input[type="text"], .overlay textarea')), 'Names are picked, never typed');
    await audit(page, `${tag} choice ${kind}`);
    const fits = await page.evaluate(() => { const c = document.querySelector('.overlay-card').getBoundingClientRect(); return c.bottom <= innerHeight + 1; });
    if (!narrow) check(fits, `${tag} choice ${kind}: card fits on screen`);
    if (!narrow && (kind === 'frame' || kind === 'name')) await page.screenshot({ path: `${SHOTS}/${tag}-choice-${kind}.png` });
  }

  // Beats
  for (const key of ['reveal', 'blueprint', 'wake', 'warning', 'note', 'retreat', 'dawn']) {
    await jump(page, `beat:${key}`, { through: { reveal: 'r1', blueprint: 'r1', wake: 'r3', warning: 'r3', note: 'r3', retreat: 'r3', dawn: null }[key] });
    await audit(page, `${tag} beat ${key}`);
  }

  // Lookup, Ready, fights
  await jump(page, 'lookup', { through: 'r3' });
  await audit(page, `${tag} lookup`);
  await jump(page, 'ready:1', { through: 'r3' });
  check(Boolean(await page.$('.ready .foe-thumb svg.foe-dogear')), `${tag} ready 1 renders animated Dog-Ear SVG`);
  await audit(page, `${tag} ready 1`, { actionsVisible: !narrow });
  await page.click('[data-key="begin-fight"]');
  check(Boolean(await page.$('.stage .foe-dogear')) && !(await page.$('.chaos-img')), `${tag} fight 1 uses transparent Dog-Ear SVG rig`);
  await audit(page, `${tag} fight 1`);
  if (!narrow) {
    const movesOnScreen = await page.evaluate(() => [...document.querySelectorAll('.move-card')].every((c) => c.getBoundingClientRect().bottom <= innerHeight));
    check(movesOnScreen, `${tag} fight 1: every move card on screen`);
  }
  let sawAnimatedVfx = false;
  for (let i = 0; i < 12; i++) {
    const phase = await page.evaluate(() => globalThis.__stacksmiths.ui.fight.state.phase);
    if (phase !== 'choose') break;
    const a = await page.evaluate(async () => (await import(new URL('src/logic/fight.js', location.href).href)).suggestAction(globalThis.__stacksmiths.ui.fight.state));
    await page.click(`[data-act="move"][data-type="${a.type}"][data-id="${a.id}"]`);
    if (!sawAnimatedVfx) {
      await page.waitForTimeout(320);
      sawAnimatedVfx = await page.evaluate(() => Boolean(document.querySelector('.arena-vfx > *')) || globalThis.__stacksmiths.ui.animating);
    }
    await page.waitForFunction(() => !globalThis.__stacksmiths.ui.animating, { timeout: 6000 });
  }
  check(sawAnimatedVfx, `${tag} fight 1 plays choreographed combat animations`);
  check(await page.evaluate(() => globalThis.__stacksmiths.ui.fight.state.phase === 'repair'), `${tag} fight 1 reaches a repair shelf`);
  await audit(page, `${tag} fight 1 repair`, { actionsVisible: !narrow });
  await page.click('.cart [data-act="pick"] >> nth=0');
  await audit(page, `${tag} fight 1 repair holding`, { actionsVisible: !narrow });
  if (!narrow) {
    const repairShelfVisible = await page.evaluate(() => {
      const barTop = document.querySelector('.fight-panel .actions')?.getBoundingClientRect().top ?? innerHeight;
      return [...document.querySelectorAll('.gap, .shelf-row .spine')].every((el) => el.getBoundingClientRect().bottom <= barTop + 1);
    });
    check(repairShelfVisible, `${tag} fight repair: every gap and spine visible above actions while holding a book`);
    await page.screenshot({ path: `${SHOTS}/${tag}-repair-holding.png` });
  }

  await jump(page, 'ready:2');
  check(Boolean(await page.$('.ready .foe-thumb svg.foe-chaos')), `${tag} ready 2 renders animated Chaos whirlwind SVG`);
  await page.click('[data-key="begin-fight"]');
  check(Boolean(await page.$('.stage .foe-chaos')) && !(await page.$('.chaos-img')), `${tag} fight 2 uses transparent Chaos whirlwind SVG rig`);
  await audit(page, `${tag} fight 2`);
  if (!narrow) await page.screenshot({ path: `${SHOTS}/${tag}-fight2.png` });

  await jump(page, 'end');
  await audit(page, `${tag} ending`);
  await jump(page, 'card');
  await audit(page, `${tag} Bot Card`);
  await ctx.close();
}

// ------------------------------------------------------------ 2. WARNING: flash rate and reduced motion
{
  const { ctx, page } = await openPage({ width: 1366, height: 768 });
  await page.goto(BASE);
  await jump(page, 'beat:warning', { through: 'r3' });
  const a = await page.$eval('.alarm-wash', (el) => { const cs = getComputedStyle(el); return { name: cs.animationName, dur: parseFloat(cs.animationDuration), dir: cs.animationDirection }; });
  const flashesPerSecond = a.dir === 'alternate' ? 1 / (2 * a.dur) : 1 / a.dur;
  check(a.name === 'alarm-pulse', `Warning wash animates (${a.name})`);
  check(flashesPerSecond <= 3, `Warning wash flashes ${flashesPerSecond}/s (must be under 3)`);
  check(Boolean(await page.$('.warning-banner')), 'Warning banner shows');
  await page.screenshot({ path: `${SHOTS}/warning.png` });
  // in-app Reduce motion setting
  await page.evaluate(() => { const app = globalThis.__stacksmiths; app.data.settings.reduceMotion = true; app.render(); });
  const inApp = await page.$eval('.alarm-wash', (el) => ({ name: getComputedStyle(el).animationName, op: Number(getComputedStyle(el).opacity) }));
  check(inApp.name === 'none' && inApp.op > 0.5, `Reduce motion setting: steady red glow (${inApp.name}, ${inApp.op})`);
  // Under Reduce Motion, fight moves resolve synchronously without animation lock
  await jump(page, 'ready:1', { through: 'r3' });
  await page.click('[data-key="begin-fight"]');
  const beforeTurn = await page.evaluate(() => globalThis.__stacksmiths.ui.fight.state.turn);
  await page.click('[data-act="move"] >> nth=0');
  const afterRm = await page.evaluate(() => ({ animating: globalThis.__stacksmiths.ui.animating, turn: globalThis.__stacksmiths.ui.fight.state.turn }));
  check(!afterRm.animating && afterRm.turn > beforeTurn, 'Reduce motion setting: fight move resolves immediately');
  await ctx.close();
  const r = await openPage({ width: 1366, height: 768 }, { reducedMotion: 'reduce' });
  await r.page.goto(BASE);
  await jump(r.page, 'beat:warning', { through: 'r3' });
  const os = await r.page.$eval('.alarm-wash', (el) => getComputedStyle(el).animationName);
  check(os === 'none', `OS reduced motion: steady red glow (${os})`);
  check(Boolean(await r.page.$('.warning-banner')), 'OS reduced motion: banner still shows');
  await r.page.screenshot({ path: `${SHOTS}/warning-reduced-motion.png` });
  await r.ctx.close();
}

// ------------------------------------------------------------ 3. Save recovery, CSV, Fight Lab, SVG integrity
{
  const { ctx, page } = await openPage({ width: 1366, height: 768 });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.setItem('stacksmiths.save', '{broken'));
  await page.reload();
  check(/fresh start/i.test((await page.textContent('.notice')) || ''), 'Corrupt save gives a fresh-start notice');
  await page.click('[data-key="dismiss-notice"]');

  // Verify every frame x core x gear & foe SVG has zero NaN / undefined / null
  const svgAudit = await page.evaluate(async () => {
    const { renderBot } = await import(new URL('src/ui/botsvg.js', location.href).href);
    const { renderFoe } = await import(new URL('src/ui/foesvg.js', location.href).href);
    const { FRAMES, CORES, ATTACKS, DEFENSES } = await import(new URL('src/data/automaton.js', location.href).href);
    const { ALL_PARTS } = await import(new URL('src/logic/build.js', location.href).href);
    const { BOOKS } = await import(new URL('src/data/books.js', location.href).href);
    const { NOTEBOOK } = await import(new URL('src/data/story.js', location.href).href);
    const bookIds = Object.keys(BOOKS);
    const parts = {};
    ALL_PARTS.forEach((s, i) => { parts[s] = bookIds[i % bookIds.length]; });
    const bad = [];
    for (let i = 0; i < FRAMES.length; i++) {
      const f = FRAMES[i];
      const c = CORES[i % CORES.length];
      const atk = ATTACKS[i % ATTACKS.length];
      const def = DEFENSES[i % DEFENSES.length];
      const svg = renderBot({ frame: f.id, core: c.id, trim: 'brass', attacks: [atk.id], defenses: [def.id], upgrade: atk.id, parts, books: BOOKS, mood: 'awake', id: `chk-${f.id}` });
      if (/NaN|undefined|null/.test(svg)) bad.push(`${f.id}/${c.id}`);
    }
    for (const n of [1, 2]) {
      for (const mood of ['idle', 'hit', 'beaten']) {
        const svg = renderFoe(n, { mood, forecast: 'scatter', id: `f-${n}-${mood}` });
        if (/NaN|undefined|null/.test(svg)) bad.push(`foe-${n}-${mood}`);
      }
    }
    return { bad, titlesLie: /titles lie/i.test(NOTEBOOK.firstBook) };
  });
  check(svgAudit.bad.length === 0, `All 10 2.5D frames, gear & foe SVGs render cleanly (${svgAudit.bad.join(', ')})`);
  check(!svgAudit.titlesLie, 'Notebook copy omits "Titles lie"');

  await page.click('[data-key="open-teacher"]');
  await page.click('[data-key="ttab-csv"]');
  await page.fill('[data-input="csv"]', 'title,author,call_number,section,shelf_range,availability,student_name\nBook,Auth,FIC / AUT,fiction,Fiction A,on_shelf,Sam');
  await page.click('[data-key="csv-preview"]');
  check(/student|patron/i.test((await page.textContent('.err-list')) || ''), 'CSV with a student column is rejected');
  await page.click('[data-key="ttab-lab"]');
  await page.click('[data-key="lab-open"]');
  await page.evaluate(() => { globalThis.__stacksmiths.data.settings.reduceMotion = true; globalThis.__stacksmiths.render(); });
  let won = false;
  for (let i = 0; i < 40 && !won; i++) {
    won = await page.evaluate(() => globalThis.__stacksmiths.ui.fight?.state.phase === 'won');
    if (won) break;
    if (await page.$('[data-key="lab-repair"]')) await page.click('[data-key="lab-repair"]');
    else await page.click('[data-key="lab-auto"]');
    await page.waitForFunction(() => !globalThis.__stacksmiths.ui.animating, { timeout: 6000 });
  }
  check(won, 'Fight Lab: suggested moves win');
  await audit(page, 'Fight Lab');
  await ctx.close();
}

// ------------------------------------------------------------ 4. Standalone file works offline from file://
{
  const file = resolve('dist/stacksmiths-standalone.html');
  if (!existsSync(file)) fail('dist/stacksmiths-standalone.html missing (run npm run build)');
  else {
    const { ctx, page } = await openPage({ width: 1366, height: 768 });
    const remote = [];
    page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) remote.push(r.url()); });
    await page.goto(`file://${file}`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const heroOk = await page.$eval('.hero', (img) => img.complete && img.naturalWidth > 0);
    check(heroOk, 'Standalone: art loads from inside the file');
    await page.click('[data-key="start"]');
    await page.click('[data-key="skip-intro"]');
    check(await page.evaluate(() => globalThis.__stacksmiths.data.step === 'round:r1'), 'Standalone: story starts');
    const benchBg = await page.$eval('.pane-bench', (el) => getComputedStyle(el).backgroundImage);
    check(/url\("data:/.test(benchBg), `Standalone: bench art is embedded (${benchBg.slice(0, 40)})`);
    check(remote.length === 0, `Standalone: zero network requests ${remote.slice(0, 3).join(', ')}`);
    await ctx.close();
  }
}

// ------------------------------------------------------------ 5. No spoilers, Round 1 UX, whole-bin click & drag-and-drop
{
  const { ctx, page } = await openPage({ width: 1366, height: 768 });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('[data-key="start"]');
  await page.click('[data-key="skip-intro"]');

  // Round 1 must not spoil the Reveal beat
  const r1Pill = (await page.textContent('.count-pill')) || '';
  const r1Bench = (await page.textContent('.pane-bench')) || '';
  const r1Coach = (await page.textContent('.coach')) || '';
  check(/0 of 3 sorted/i.test(r1Pill), `Round 1 pill says sorted, not built (${r1Pill})`);
  check(!/Next correct book becomes/i.test(r1Bench), 'Round 1 bench hides next-part spoiler');
  check(!(await page.$('.pane-bench .ghost-line')), 'Round 1 bench has no ghost outline before reveal');
  check(/Click a book.*drag/i.test(r1Coach), 'Round 1 shows click-or-drag start prompt');

  // Holding a book in Round 1 says section bin (never "gap"), and whole bin body is clickable
  await page.click('.cart [data-id="m-mon"]');
  const r1Lens = (await page.textContent('.lens')) || '';
  check(/section bin/i.test(r1Lens) && !/\bgap\b/i.test(r1Lens), `Round 1 lens mentions section bin, not gap (${r1Lens})`);
  await page.click('[data-drop-bin="fiction"] .bin-books');
  check(await page.evaluate(() => globalThis.__stacksmiths.data.sort.placed['m-mon'] === 'fiction'), 'Round 1: clicking empty bin body drops held book');

  // Real mouse drag helper (moves pointer smoothly like a real Chromebook trackpad drag)
  const mouseDrag = async (srcSel, dstFn) => {
    const s = await page.locator(srcSel).boundingBox();
    await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
    await page.mouse.down();
    await page.mouse.move(s.x + s.width / 2 + 8, s.y + s.height / 2 + 8, { steps: 3 });
    await page.waitForTimeout(60);
    const d = await dstFn();
    await page.mouse.move(d.x, d.y, { steps: 8 });
    await page.waitForTimeout(40);
    await page.mouse.up();
    await page.waitForTimeout(80);
  };

  // Real drag-and-drop on Round 1 (remaining two books)
  await mouseDrag('.cart [data-id="m-oka"]', async () => {
    const r = await page.locator('[data-drop-bin="graphic"] .bin-books').boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  check(await page.evaluate(() => globalThis.__stacksmiths.data.sort.placed['m-oka'] === 'graphic'), 'Round 1: drag-and-drop into bin works');
  await mouseDrag('.cart [data-id="m-ald"]', async () => {
    const r = await page.locator('[data-drop-bin="nonfiction"]').boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  check(await page.evaluate(() => globalThis.__stacksmiths.data.step === 'beat:reveal'), 'Round 1 completes into beat:reveal');
  const revBench = (await page.textContent('.pane-bench')) || '';
  check(!/Stacksmith/i.test(revBench), 'beat:reveal workbench does not spoil "Stacksmith" before blueprints');

  // Reveal advances directly into Blueprints BEFORE Round 2
  await page.click('[data-act="next"]');
  check(await page.evaluate(() => globalThis.__stacksmiths.data.step === 'beat:blueprint'), 'beat:reveal advances to beat:blueprint before Round 2');
  await page.click('[data-act="next"]');
  check(await page.evaluate(() => globalThis.__stacksmiths.data.step === 'round:r2'), 'beat:blueprint advances to round:r2');

  // Real drag-and-drop on Round 2 shelf (drag FIC / RIV into wrong spot first to test misplaced-book nudge, then right spot)
  await mouseDrag('.cart [data-id="f-riv"]', async () => {
    const r = await page.locator('.shelf-row .spine[data-book="f-pel"]').boundingBox();
    return { x: r.x + 10, y: r.y + r.height / 2 };
  });
  const wrongFb = (await page.textContent('.feedback.error')) || '';
  check(/Click it on the shelf.*drag it/i.test(wrongFb), `Misplaced book nudges click-or-drag (${wrongFb})`);
  // Now drag the misplaced book right off the shelf between REY and ROB
  await mouseDrag('.shelf-row .spine[data-book="f-riv"]', async () => {
    const r1 = await page.locator('.shelf-row .spine[data-book="f-rey"]').boundingBox();
    const r2 = await page.locator('.shelf-row .spine[data-book="f-rob"]').boundingBox();
    return { x: (r1.x + r1.width + r2.x) / 2, y: r1.y + r1.height / 2 };
  });
  const rivOk = await page.evaluate(() => {
    const a = globalThis.__stacksmiths;
    const ord = a.data.shelves.fic5.order;
    return ord.indexOf('f-rey') < ord.indexOf('f-riv') && ord.indexOf('f-riv') < ord.indexOf('f-rob');
  });
  check(rivOk, 'Round 2: drag-and-drop snaps shelf book between REY and ROB');

  // Pre-Chaos choice overlays (Round 2 frame/core, Round 3 attack/defense) must not mention Chaos, Ready for the fight, or repair shelves
  for (const [round, kind] of [['r2', 'frame'], ['r2', 'core'], ['r3', 'attack'], ['r3', 'defense']]) {
    await jump(page, `round:${round}`, { pending: { round, kind }, through: round === 'r2' ? 'r1' : 'r2' });
    const txt = (await page.textContent('.overlay-card')) || '';
    check(!/\bChaos\b/i.test(txt), `${round}:${kind} overlay has no Chaos spoiler`);
    check(!/Ready to defend|Ready for the fight|repair shel/i.test(txt), `${round}:${kind} overlay has no defense/repair spoiler`);
  }
  await ctx.close();
}

// ------------------------------------------------------------ 6. 5-Pillar Upgrade: lens deciding mark, telegraph, audit, PNG export, read-aloud, lesson jumper
{
  for (const vp of [{ width: 1366, height: 768 }, { width: 683, height: 384 }]) {
    const tag = `${vp.width}x${vp.height}`;
    const { ctx, page } = await openPage(vp);
    await page.goto(BASE);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    if (vp.width === 1366) {
      check(await page.evaluate(() => globalThis.__stacksmiths.data.settings.readAloud === false), 'Read aloud is off by default');
    }

    // Teacher Lesson Jumper: jump directly to Round 5 (Dewey Decimal Traps)
    await page.click('[data-key="open-teacher"]');
    await page.click('[data-key="ttab-jump"]');
    await audit(page, `${tag} teacher lesson jump`);
    await page.click('[data-key="jump:round:r6"]');
    check(await page.evaluate(() => globalThis.__stacksmiths.data.step === 'round:r6'), `${tag} Lesson jump reaches Round 5`);

    // Deciding-mark highlighter inside Magnifier Lens on gap hover/focus
    await page.click('.cart [data-act="pick"] >> nth=0');
    await page.hover('.gap[data-gap="2"]');
    const hasMark = await page.evaluate(() => Boolean(document.querySelector('.lens-compare .decide-char')));
    check(hasMark, `${tag} Magnifier Lens highlights deciding mark on gap hover`);

    // On-stage forecast telegraph in Defend 1
    await page.click('[data-key="open-settings"]');
    await page.click('[data-key="settings-teacher"]');
    await page.click('[data-key="ttab-jump"]');
    await page.click('[data-key="jump:ready:1"]');
    await page.click('[data-key="begin-fight"]');
    const teleText = (await page.textContent('.foe-telegraph')) || '';
    check(/Next:\s*(Scatter|Shove|Tangle)/i.test(teleText), `${tag} On-stage enemy forecast telegraph displays (${teleText.trim()})`);
    await audit(page, `${tag} telegraph arena`);

    // Bonus Shelf Audit: open via Lesson Jump, verify Fiction & Dewey, solve to unlock Starlight Gold trim
    await page.click('[data-key="open-settings"]');
    await page.click('[data-key="settings-teacher"]');
    await page.click('[data-key="ttab-jump"]');
    await page.click('[data-key="jump:audit"]');
    await audit(page, `${tag} bonus audit fiction`);
    await page.click('[data-key="audit-dew"]');
    await audit(page, `${tag} bonus audit dewey`);
    // Solve the active Dewey audit cleanly using true anchor placement logic
    await page.evaluate(async () => {
      const a = globalThis.__stacksmiths;
      const { isPlacementCorrect, orderWithout, placeBook } = await import(new URL('src/logic/shelf.js', location.href).href);
      for (let guard = 0; guard < 16 && !a.ui.audit.done; guard++) {
        const sh = a.ui.audit.state;
        const bad = sh.order.find((id) => !isPlacementCorrect(sh, id, a.books, a.config));
        if (!bad) break;
        const base = orderWithout(sh, bad);
        let gap = -1;
        for (let i = 0; i <= base.length; i++) {
          if (isPlacementCorrect(placeBook(sh, bad, i), bad, a.books, a.config)) { gap = i; break; }
        }
        if (gap < 0) break;
        a.ui.held = bad;
        a.act('place', { gap: String(gap) }, null);
      }
    });
    check(await page.evaluate(() => globalThis.__stacksmiths.ui.audit.done && globalThis.__stacksmiths.data.stats.audits >= 1), `${tag} Bonus Shelf Audit solves & unlocks Starlight Gold`);
    await audit(page, `${tag} bonus audit cleared`);

    // Equip Starlight Gold trim & open Collectible Bot Card with PNG download button
    await page.click('[data-key="audit-trim:starlight"]');
    check(await page.evaluate(() => globalThis.__stacksmiths.data.build.trim === 'starlight'), `${tag} Unlocked Starlight Gold trim equips live`);
    await page.click('[data-key="audit-card"]');
    check(Boolean(await page.$('[data-key="card-download"]')), `${tag} Bot Card renders Save card as PNG button`);
    await audit(page, `${tag} bot card with bonus trims`);
    await ctx.close();
  }
}

// ------------------------------------------------------------ 7. Section 9 Studio Face-Off QA Gate (10-Rule Architecture)
{
  const { ctx, page } = await openPage({ width: 1366, height: 768 });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Open Defend 1 (Dog-Ear) via Teacher Lesson Jump -> Ready 1 -> Begin Defend 1
  await jump(page, 'ready:1', { through: 'r3' });
  await page.click('[data-key="begin-fight"]');
  await page.evaluate(() => globalThis.__stacksmiths.cancelFightIntro());
  await page.waitForTimeout(120);

  // Rule #1 & #2: Baked shadows hidden; Contact AO shadow (multiply, z:3) + Fighter (z:4) + Foreground grip (z:5)
  const grounding = await page.evaluate(() => {
    const botShadow = document.querySelector('.stage .bot .bot-shadow');
    const sigil = document.querySelector('.stage .bot .conjure-sigil');
    const foeShadow = document.querySelector('.stage .foe .foe-shadow');
    const floorShadow = document.querySelector('.stage .bot-shadow-floor');
    const wrap = document.querySelector('.stage .bot-wrap');
    const grip = document.querySelector('.stage .bot-grip');
    return {
      botShadowHidden: !botShadow || getComputedStyle(botShadow).display === 'none',
      sigilHidden: !sigil || getComputedStyle(sigil).display === 'none',
      foeShadowHidden: !foeShadow || getComputedStyle(foeShadow).display === 'none',
      shadowBlend: floorShadow ? getComputedStyle(floorShadow).mixBlendMode : '',
      zShadow: floorShadow ? Number(getComputedStyle(floorShadow).zIndex) : 0,
      zWrap: wrap ? Number(getComputedStyle(wrap).zIndex) : 0,
      zGrip: grip ? Number(getComputedStyle(grip).zIndex) : 0,
      botFace: wrap?.dataset.spriteFace,
      foeFace: document.querySelector('.stage .foe-wrap')?.dataset.spriteFace,
      stance: document.querySelector('.stage .bot-stage')?.dataset.stance,
    };
  });
  check(grounding.botShadowHidden && grounding.sigilHidden && grounding.foeShadowHidden, 'Face-off QA Rule #1: baked SVG shadows & alcove sigil suppressed inside combat hall');
  check(grounding.shadowBlend === 'multiply', `Face-off QA Rule #2: Contact AO shadow uses mix-blend-mode: multiply (${grounding.shadowBlend})`);
  check(grounding.zShadow === 3 && grounding.zWrap === 4 && grounding.zGrip === 5, `Face-off QA Z-stack: shadow(3) < fighter(4) < grip(5) (got ${grounding.zShadow}/${grounding.zWrap}/${grounding.zGrip})`);
  check(grounding.botFace === '1' && grounding.foeFace === '1', `Face-off QA Rule #4: fighters face each other (${grounding.botFace}/${grounding.foeFace})`);
  check(['ready', 'crouch', 'guard', 'poise', 'flare'].includes(grounding.stance), `Face-off QA Rule #6: valid shuffle-bag starting stance (${grounding.stance})`);

  // Rule #3 & #5: Foot-lock invariance across 3-frame idle loop (0 -> 1 -> 2) <= 1px bottom delta
  const footLock = await page.evaluate(() => {
    const botStage = document.querySelector('.stage .bot-stage');
    const foeStage = document.querySelector('.stage .foe-stage');
    const botBottoms = [];
    const foeBottoms = [];
    for (const f of ['0', '1', '2']) {
      botStage.dataset.idleFrame = f;
      foeStage.dataset.idleFrame = f;
      const bLeg = botStage.querySelector('.bot-legs-layer');
      const fLeg = foeStage.querySelector('.foe-leg-l');
      botBottoms.push(bLeg.getBoundingClientRect().bottom);
      foeBottoms.push(fLeg.getBoundingClientRect().bottom);
    }
    return {
      botDelta: Math.max(...botBottoms) - Math.min(...botBottoms),
      foeDelta: Math.max(...foeBottoms) - Math.min(...foeBottoms),
    };
  });
  check(footLock.botDelta <= 1.0, `Face-off QA Rule #3/#5: Stacksmith 3-frame idle foot bottom delta <= 1px (${footLock.botDelta.toFixed(2)}px)`);
  check(footLock.foeDelta <= 1.0, `Face-off QA Rule #3/#5: Dog-Ear 3-frame idle foot bottom delta <= 1px (${footLock.foeDelta.toFixed(2)}px)`);

  // Rule #10: 3-tier speed toggle (1x -> 2x -> Turbo) & Turbo instant turn resolution
  const speedLabels = [];
  speedLabels.push((await page.textContent('[data-key="toggle-speed"]')).trim());
  await page.click('[data-key="toggle-speed"]');
  speedLabels.push((await page.textContent('[data-key="toggle-speed"]')).trim());
  await page.click('[data-key="toggle-speed"]');
  speedLabels.push((await page.textContent('[data-key="toggle-speed"]')).trim());
  check(speedLabels.join(',') === '1×,2×,Turbo', `Face-off QA Rule #10: 3-tier speed pill cycles 1× -> 2× -> Turbo (${speedLabels.join(',')})`);
  const beforeTurbo = await page.evaluate(() => globalThis.__stacksmiths.ui.fight.state.turn);
  await page.click('[data-act="move"] >> nth=0');
  const afterTurbo = await page.evaluate(() => ({ animating: globalThis.__stacksmiths.ui.animating, turn: globalThis.__stacksmiths.ui.fight.state.turn }));
  check(!afterTurbo.animating && afterTurbo.turn > beforeTurbo, 'Face-off QA Rule #10: Turbo mode resolves turn immediately');
  await page.click('[data-key="toggle-speed"]'); // cycle back to 1x

  // Rule #7: Boss Dominance Guardrail — Chaos (Defend 2) height / hero height >= 1.20 across ALL 5 hero stances (incl. flare)
  await jump(page, 'ready:2');
  await page.click('[data-key="begin-fight"]');
  await page.evaluate(() => globalThis.__stacksmiths.cancelFightIntro());
  await page.waitForTimeout(120);
  const ratios = await page.evaluate(async () => {
    const botStage = document.querySelector('.stage .bot-stage');
    const foeSvg = document.querySelector('.stage .foe-stage.is-major-boss .foe-wrap svg');
    const botSvg = document.querySelector('.stage .bot-wrap svg');
    if (!botStage || !foeSvg || !botSvg) return null;
    botSvg.style.transition = 'none';
    const out = {};
    for (const st of ['ready', 'crouch', 'guard', 'poise', 'flare']) {
      botStage.dataset.stance = st;
      void botSvg.offsetHeight;
      const fh = foeSvg.getBoundingClientRect().height;
      const bh = botSvg.getBoundingClientRect().height;
      out[st] = Number((fh / bh).toFixed(3));
    }
    return out;
  });
  check(Boolean(ratios), 'Face-off QA Rule #7: Defend 2 renders Chaos with .is-major-boss');
  if (ratios) {
    for (const [st, r] of Object.entries(ratios)) {
      check(r >= 1.2, `Face-off QA Rule #7: Chaos towers over hero in '${st}' stance (${r}x >= 1.20x)`);
    }
  }

  // Boss Phase II escalation (<= 50% HP) & Automaton Victory Flourish
  const p2Ok = await page.evaluate(() => {
    const a = globalThis.__stacksmiths;
    a.ui.fight.state = { ...a.ui.fight.state, hp: Math.floor(a.ui.fight.state.maxHp / 2) };
    a.render();
    return Boolean(document.querySelector('.stage.is-phase2 .foe-stage.is-phase2') && document.querySelector('.arena-moonbeams'));
  });
  check(p2Ok, 'Face-off QA: Chaos <= 50% HP activates Phase II Midnight Vortex visual escalation + moonbeams');
  const vicOk = await page.evaluate(() => {
    const a = globalThis.__stacksmiths;
    a.ui.fight.state = { ...a.ui.fight.state, hp: 0, phase: 'won' };
    a.render();
    return Boolean(document.querySelector('.bot-stage.is-victory[data-combat-pose="victory"]'));
  });
  check(vicOk, 'Face-off QA: Automaton holds Victory Flourish pose when Chaos unravels');

  // Spoiler-safe Stacksmith Field Guide: hidden on fresh Title, unlocked after Sunrise / in Teacher Tools
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();
  check(!(await page.$('[data-key="title-guide"]')), 'Field Guide stays hidden on fresh Title screen (zero Chaos spoilers)');
  await jump(page, 'end');
  await page.click('[data-key="end-guide"]');
  const guideStats = await page.evaluate(() => ({
    bots: document.querySelectorAll('.guide-card:not(.guide-foe)').length,
    foes: document.querySelectorAll('.guide-card.guide-foe').length,
  }));
  check(guideStats.bots === 10 && guideStats.foes === 2, `Field Guide shows all 10 book automatons + 2 Chaos creatures (${guideStats.bots}/${guideStats.foes})`);
  await page.click('[data-key="guide-pose"]');
  await page.click('[data-key="guide-phase2"]');
  check(Boolean(await page.$('.guide-card.guide-foe.is-phase2')), 'Field Guide interactive stance & Phase II preview toggle works');
  await audit(page, '1366x768 Field Guide modal');
  await page.click('[data-key="close-modal"]');
  await ctx.close();

  // Rule #10: OS prefers-reduced-motion: reduce disables standing idle sway loops cleanly
  const rm = await openPage({ width: 1366, height: 768 }, { reducedMotion: 'reduce' });
  await rm.page.goto(BASE);
  await jump(rm.page, 'ready:1', { through: 'r3' });
  await rm.page.click('[data-key="begin-fight"]');
  await rm.page.waitForTimeout(180);
  const rmAnim = await rm.page.evaluate(() => {
    const rig = document.querySelector('.stage .bot-body-rig');
    return rig ? getComputedStyle(rig).animationName : 'missing';
  });
  check(rmAnim === 'none', `Face-off QA Rule #10: prefers-reduced-motion disables standing sway (${rmAnim})`);
  await rm.ctx.close();
}

await browser.close();
if (fails.length) { console.error(`\n${fails.length} FAILED, ${oks} passed`); process.exit(1); }
console.log(`PASS: ${oks} checks`);
