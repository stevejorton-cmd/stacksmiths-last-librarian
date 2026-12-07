# Design notes (v2: One Night in the Library)

## Core loop: build while shelving

The screen splits into the **library** (left, 60%) and **Ms. Vale's workbench** (right, 40%). Every correctly placed book stays on the shelf and flies across the screen onto the brass frame as the next part of the student's book automaton ("Stacksmith"), keeping its cover color and short call-number label.

- A wrong placement makes the bot tilt its head ("hmm") and gives specific feedback — nothing is lost and no part is taken away.
- Hints come in three levels (how to read the spine → compare digit/letter by digit/letter → highlight the two true neighbors). Hints never move books or award parts.
- Check Shelf explains one misplacement at a time by naming the deciding letter or digit.

## Story arc & round sizes

The story runs across one night, from 10:05 PM to sunrise (6:45 AM), gradually warming the room tint and topbar clock. No round ever asks for more than 7 books at once:

| Step | Books | Skill | Parts built | Choices |
|---|---|---|---|---|
| Round 1 (`sort3`) | 3 | Section sorting (`FIC`, `GN`, `000–999`), click or drag-and-drop | Feet + base (3, hidden until Reveal) | — |
| *Beats: Reveal → Blueprints* | — | Books fly to the bench; Ms. Vale's Stacksmith blueprint slides out | — | — |
| Round 2 (`fic5`) | 5 | Fiction order (first letters), guided `FIC / RIV` + quick check | Legs, body, core, back (5) | Frame (after 2), Core (after 4) |
| Round 3 (`near7`) | 7 | Fiction near-matches (`MAC`/`MAE`, `MCA`/`MCD`, `SMI`/`SMY`) | Arms, hands, neck, head, lamp eyes (7) | Strike move (after 2), Defense (after 4), Name + Trim (after 7) |
| *Beats: Wake → WARNING → Note* | — | Bot wakes (eyes track pointer), red alarm (< 3 flashes/s; steady glow under reduced motion), note drops from chest | — | — |
| Ready 1 → **Fight 1: Dog-Ear** | 3 + 3 repairs | Forecast reading + Fiction K–L repair shelves | Snaps fallen parts back on | Swap among offered options on Ready card |
| *Beat: Retreat* → **Lookup** | — | Catalog search for *Bats at Dusk* (`599.4 / FIN`) | — | — |
| Round 4 (`dewey5`) | 5 | Dewey whole numbers (`000–999`) | Shoulder armor, chest, knee guards (5) | Learn a 2nd attack or 2nd defense (after 3) |
| Round 5 (`decimal7`) | 7 | Dewey decimals digit by digit (`599.3` < `599.34` < `599.9`) | Page-wings, crest, ribbons, tail, halo (7) | Final form: power up 1 known move (after 7) |
| *Beat: Dawn* → Ready 2 → **Fight 2: Chaos** | 3 + 5 repairs | Forecast reading + Dewey whole & decimal repair shelves | Snaps fallen parts back on | Swap among offered options on Ready card |
| **Sunrise & Bot Card** | — | Ms. Vale returns; printable Bot Card | All 27 books recorded | — |

## Variety & fairness

- **50 bot types:** 10 distinct SVG frames × 5 glowing cores (`src/data/automaton.js`, `src/ui/botsvg.js`).
- **64 fighting styles:** 8 attacks × 8 defenses.
- **3,200 base fight builds:** 10 × 5 × 8 × 8, plus a 2nd move in Round 4 and a move upgrade in Round 5, plus 8 trim colors and picker-only names (`NAME_FIRST × NAME_LAST`).
- **Seeded 3-option offers:** each student gets a random seed (`src/logic/build.js`) that draws 3 distinct choices per step, so a class of 25 students ends up with varied automatons (and reloads keep the same offers).
- **No typed student text:** names are chosen from 3 generated options with a reroll button, never typed.
- **Looks never change strength:** trim color, name, and which book colors landed in which slot are purely visual.

## Fight design & verification

Fights (`src/logic/fight.js`) are deterministic, forecast-driven, and impossible to lose:

- Chaos cycles a balanced 6-move script (2 **Scatter**, 2 **Shove**, 2 **Tangle**) and always forecasts its next move.
- Outer parts fall onto the floor first; `CORE_PARTS` (`core`, `torso`, `base`, `back`) never fall off.
- Two planned Chaos surges per fight trigger repair shelves (Fight 1: 3 + 3 Fiction books; Fight 2: 3 + 5 Dewey books), so every student gets the exact same shelving practice regardless of build. Fixing a repair shelf snaps parts back on and charges the Core's Power Move.
- `tests/fight.test.mjs` simulates **all 3,200 builds** across both fights:
  - Every build wins Fight 1 in **4–8 actions** and Fight 2 in **5–11 actions**.
  - Every frame, core, attack, and defense option has a mean action count within **1.0 action** of the overall mean.
  - Every build runs exactly 2 repair shelves (6 books in Fight 1, 8 books in Fight 2) and never loses a core part.
  - A broad sample of upgraded 3-move builds is also verified to win both fights.

## Call-number rules (`src/logic/callnumber.js`)

- Fiction, graphic novels, and biography compare line 2 letter by letter.
- Dewey compares whole numbers, then decimal digits one at a time (`599 < 599.1 < 599.3 < 599.34 < 599.9`).
- Identical call numbers accept either order by default; teachers can enable title tie-break (ignoring leading *A / An / The*) and add custom prefixes in Teacher tools.

## Saves & schema

- Saves use `SCHEMA_VERSION = 2` (`src/logic/save.js`), stripping unknown keys and backing up/recovering corrupt JSON automatically.
- Older v1 saves migrate cleanly to schema 2, preserving accessibility settings and teacher prefix/tie-break rules while showing a fresh-start notice.
- Reloading during a live fight safely resumes on that fight's `ready:n` card (`src/ui/resume.js`).
