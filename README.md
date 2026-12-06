# Stacksmiths: The Last Librarian

A short library-skills mission for grades 5–8. Students shelve, sort and
look up books by call number. Each book shelved correctly sends an "echo"
copy to a workshop, where students build a small automaton out of books.
The automaton then faces a rival in a turn-based duel on a 5×5 board.

There are no accounts, no telemetry and no network calls at runtime. Progress
is saved in the browser on the device only.

> Status: first playable build (Prompt 0 + Prompt 5, milestones 1–4).
> It is **not published anywhere**. Please do not deploy it, including to
> GitHub Pages, until Steven approves.

## What is playable

| Area | In the mission | In the Duel Lab (Teacher tools, or after the ending) |
|---|---|---|
| Bodies | 2 starter bodies (Atlas Glider, Dictionary Golem) | all 10 |
| Kits | 6 offered, 3 owned per run (one choice per completed set), 1 equipped | all 6 |
| Builds | 2 × 6 = 12 reachable; a student owns up to 2 × 3 per run | **all 60** (10 × 6) |
| Duel boards | gap board (Dog-Ear v1), choke board (Dog-Ear v2 reshelves the stamp) | gap, choke, contested × v1/v2 |

Mission flow (30 book placements per wing, 60 total across both rounds):

1. Cold open (3 panels; can be skipped).
2. **Fiction Wing — Level 1 (The Return Cart)**: shelve 10 returns on
   Fiction P–T, including a guided first book (`FIC / RIV`), a "why did it
   go there?" check, and a patron note answered from the catalog.
3. Workshop: choose a body, snap echoes onto the legs, then take a test step.
4. Check Shelf → choose a kit (Plot or Guard) → **Duel 1**.
5. **Fiction Wing — Level 2 (Near-Match Shelves)**: shelve 10 tricky
   near-matches (`MAB`/`MAC`/`MAD`/`MAE`, `MCA`/`MCB`/`MCC`/`MCD`, `SMI`/`SMU`/`SMY`, `SAL`/`SAM`/`SAN`/`SAU`).
6. **Fiction Wing — Level 3 (Fiction Shelf Audit, no hints)**: find and fix
   10 misplaced books, explain one placement → choose Route or Index.
7. **Dewey Wing — Entrance**: catalog lookup (two copies, only one on
   shelf), then 3 progressive section-sorting rounds (**3 books → 5 books →
   7 books**) introducing Fiction, Graphic Novels, Nonfiction, and Biography.
8. **Dewey Wing — Level 1 (Hundreds & Tens)**: shelve 10 nonfiction books
   across 000–999.
9. **Dewey Wing — Level 2 (Decimal Traps)**: shelve 10 books in the 599s
   comparing decimals digit by digit (`599.3` < `599.32` < `599.34`).
10. **Dewey Wing — Level 3 (Dewey Shelf Audit, no hints)**: find and fix 10
    misplaced Dewey books, explain one placement → choose Rescue or Repair.
11. Loadout (3 kits, 1 slot) → **Duel 2** → ending.

## Run it

```bash
npm run serve            # http://localhost:8080 (static server, no deps)
npm test                 # unit tests + 60-build roster validation (~1 min)
npm run build            # dist/stacksmiths-standalone.html (one file, works offline from file://)
npm run roster-report    # regenerates docs/ROSTER-MATRIX.md
```

Node 18+ is the only requirement. `npm run build` fetches esbuild through
`npx` at build time only; nothing from npm ships in the output.

Optional browser check (Playwright is not a project dependency):

```bash
npm i --no-save playwright && npx playwright install chromium
npm run serve &  node scripts/e2e-playthrough.mjs   # screenshots in dist/e2e/
```

That script plays the whole mission **keyboard only**. It also reloads
mid-mission, checks that Check Shelf is visible at 1366×768 with a full shelf,
and checks the 390px phone tabs and 200% zoom.

## Files

```
index.html              entry (dev); dist/ has the single-file build
styles/main.css         all styles; design tokens at the top
src/main.js             boots the App
src/logic/              pure, DOM-free, unit-tested
  callnumber.js         parse/compare call numbers, configurable section map
  shelf.js              shelf state, placement, Check Shelf, hints, audits, quiz
  rewards.js            echo + kit ledger (one echo per book, one choice per set)
  workshop.js           snap points, stacking, undo, walk check
  catalog.js            search, "where to go", teacher CSV import/validation
  save.js               versioned local save, recovery, import/export
  duel.js               data-driven duel engine (preview == commit)
  solver.js             exhaustive search used by the validation suite
  rng.js                seeded RNG (mulberry32)
src/data/               content: books, sets, roster (bodies/kits), scenarios, story
src/ui/                 app controller, views (HTML strings), icons, audio, resume
tests/                  node:test suites (logic + roster)
scripts/                serve, build, e2e playthrough, roster report
assets/                 art (WebP), fonts (Lexend, Fraunces; OFL)
docs/                   design notes, roster matrix, teacher guide, deferred list
```

### Architecture notes for future agents

- **Logic and UI are separate.** Everything in `src/logic` is pure and runs in
  Node. The UI calls those functions and re-renders from one state object.
  Keep it that way: new rules go in `src/logic` and get a test.
- **Content is data.** Bodies and kits live in `src/data/roster.js`. Each body
  is a set of `rules` flags plus 6 snap points; each kit has 2 moves with
  `target / range / limit / effect / does / counters / counteredBy`. Adding a
  body or kit means adding data, adding any new flag/effect to `duel.js`, and
  then running `npm test`. The suite fails if a build cannot win, can
  softlock, has no losing line, or plays identically to another build.
- **Preview uses the commit path.** The duel preview calls `takeTurn` on a
  copy of the state, the same function that commits the move. Do not write a
  separate preview function.
- **Rewards are a ledger.** `awardEcho` and `chooseReward` are the only ways
  to grant anything. Hints never call them. The ledger is sanitized on load.
- **Saves are allow-listed** (`save.js` `ALLOWED`). If you add a top-level
  field to `app.data`, add it to that list, or it will not survive a reload.
- Every clickable thing is a real `<button>` with `data-act`. `App.act()`
  dispatches it to `on_<act>` (dashes become underscores). Focus is restored
  by `data-key` after each render.
- Text never lives in images. All instructions and labels are live HTML.

## House rules followed

These follow the FPS interactives conventions:

- No emojis anywhere; icons are inline SVG.
- The word "game" is not used in student-facing text.
- Sound is off by default.
- No logins and no student data. The CSV import rejects any file with
  student or patron columns.
- Accessibility:
  - pick up → choose → place works by mouse, touch or keyboard;
  - all targets are at least 44px;
  - a polite live region announces events;
  - reduced motion is supported (the OS setting or a toggle);
  - a label magnifier is available;
  - layouts are checked at 1366×768, at 200% zoom, and as phone/tablet tabs.
- Fonts are Lexend (text) and Fraunces (titles only), both self-hosted.

See [docs/DESIGN.md](docs/DESIGN.md), [docs/ROSTER-MATRIX.md](docs/ROSTER-MATRIX.md),
[docs/TEACHER.md](docs/TEACHER.md), [docs/DEFERRED.md](docs/DEFERRED.md) and
[docs/ASSETS.md](docs/ASSETS.md).
