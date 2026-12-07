# Deferred (not in the v2 story)

These pieces are intentionally left out of the v2 "One Night in the Library"
story flow. Several legacy v1 logic modules stay in the repository (covered by
existing tests) in case a future pass wants them back.

## Legacy v1 modules kept in repo (not imported by the v2 UI)
- **5×5 board duel (`src/logic/duel.js`, `src/logic/roster.js`, `src/logic/scenarios.js`, `tests/roster.test.mjs`, `scripts/roster-report.mjs`, `docs/ROSTER-MATRIX.md`)**: replaced in v2 by the forecast-and-repair fights (`src/logic/fight.js`) with 3,200 tested builds.
- **Manual workshop tray & snap points (`src/logic/workshop.js`, `src/logic/rewards.js`)**: replaced in v2 by automatic build-as-you-shelve (`src/logic/build.js`), where each correct book flies onto the bot on the workbench.
- **Shelf audits (`SETS.audit`, `SETS.dewey3`, `makeAudit`)**: kept in `src/data/books.js` and `src/logic/shelf.js` for possible future expansion, not part of the one-night story.
- **Earlier v1 catalog notes (Fern / Lantern requests)**: replaced by the single torn-page lookup ("Bats at Dusk", `599.4 / FIN`) in the story.
- **Unused v1 art (`assets/art/duel-arena.webp`, `assets/art/workshop-bench.webp`)**: kept in the repo, not embedded into the standalone HTML bundle.

## Interaction & platform
- **Drag and drop.** Pick up → choose gap → place works by click, tap and keyboard.
- **Phone layout.** v2 is designed for Chromebooks (1366×768, 1280×800, plus 200% zoom). Narrow screens degrade gracefully, without a dedicated phone tab bar.
- Real Chromebook hardware playtest (trackpad, touch, low-end CPU) and a full screen-reader pass (ChromeVox, NVDA).

## Polish & process
- Extra sound design beyond the synthesized Web Audio cues (sound stays off by default).
- Localization.
- Steven's approval before any publishing or deployment, including GitHub Pages.
