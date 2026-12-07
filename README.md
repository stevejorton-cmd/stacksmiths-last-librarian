# Stacksmiths: One Night in the Library

A no-login, offline library-skills story for grades 5–8, built for Chromebooks.
Students shelve, sort, and look up books by call number across one night in the
library. Every correctly shelved book flies onto Ms. Vale's workbench and
becomes part of a book automaton ("Stacksmith") — keeping its cover color and
call number — which then defends the stacks from Chaos before sunrise.

There are no accounts, no typed student text, no telemetry, and no network calls
at runtime. Progress saves in the browser on the device only.

> Status: v2 playable build ("One Night in the Library").
> It is **not published anywhere**. Do not deploy it (including GitHub Pages)
> without Steven's explicit approval.

## Highlights

- **Build while shelving:** split-screen layout (library 60% left, workbench 40% right). Each correct placement flies that book onto the automaton.
- **Short rounds (never more than 7 books):**
  - Round 1: Section sorting — 3 books (`FIC`, `GN`, Dewey `000–999`).
  - Round 2: Fiction order (first letters, guided `FIC / RIV` + quick check) — 5 books.
  - Round 3: Fiction near-matches (`MAC`/`MAE`, `MCA`/`MCD`, `SMI`/`SMY`) — 7 books.
  - Fight 1 (Dog-Ear): 3 + 3 Fiction repair books.
  - Catalog lookup: find *Bats at Dusk* (`599.4 / FIN`).
  - Round 4: Dewey whole numbers (`000–999`) — 5 books.
  - Round 5: Dewey decimals (`599.3` < `599.34` < `599.9`) — 7 books.
  - Fight 2 (Chaos): 3 + 5 Dewey repair books.
- **50 bot types & 3,200 tested fight builds:** 10 SVG frames × 5 cores × 8 attacks × 8 defenses, plus a second learned move, a final-form upgrade, 8 trim colors, and picker-only names. Seeded 3-option choices give a class of 25 wide variety.
- **Fairness guaranteed:** every one of the 3,200 builds is verified by automated simulation (`tests/fight.test.mjs`) to win both fights with balanced action counts.
- **Printable Bot Card:** at sunrise, Ms. Vale returns and students can print a Bot Card for their finished 27-book Stacksmith.
- **Accessibility:** audio off by default, WARNING wash under 3 flashes/s (steady red glow under Reduce Motion), full keyboard play, 44px+ targets, Lexend body font, optional Large Label Lens and Card Catalog view.

## Commands

```bash
npm test              # Unit, build, fairness (all 3,200 builds), and legacy roster tests
npm run build         # Builds dist/stacksmiths-standalone.html (~1.24 MB, works offline from file://)
npm run serve         # Local static preview server (default port 8080)
npm run e2e           # Keyboard-only Playwright playthrough from title to Bot Card
npm run verify:neon   # Chromebook (1366x768, 1280x800, 200% zoom), reduced-motion & offline checks
```

## Documentation

- [Teacher one-pager](docs/TEACHER.md)
- [Design notes & fairness verification](docs/DESIGN.md)
- [Assets & licensing](docs/ASSETS.md)
- [Deferred items](docs/DEFERRED.md)
