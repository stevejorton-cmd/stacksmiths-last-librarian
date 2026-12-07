# Teacher one-pager

**What it is:** a ~30-minute, no-login, offline library-skills story for grades 5–8, built for Chromebooks.

- **One Night in the Library:** a student comes back after hours for a forgotten backpack, straightens up a small cart, and discovers every correctly shelved book flies onto Ms. Vale's workbench to build a book automaton ("Stacksmith").
- **Skills practiced** (never more than 7 books per round):
  1. Section sorting (`FIC`, `GN`, Dewey `000–999`) — 3 books.
  2. Fiction call-number order (first letters, guided first book `FIC / RIV`, quick explanation check) — 5 books.
  3. Fiction near-matches (`MAC`/`MAE`, `MCA`/`MCD`, `SMI`/`SMY`) — 7 books.
  4. Fight 1 repair shelves (Fiction K–L) — 3 + 3 books.
  5. Catalog lookup (find where Chaos hid *Bats at Dusk*, `599.4 / FIN`).
  6. Dewey whole numbers (`000–999`) — 5 books.
  7. Dewey decimals (`599.3` vs `599.34` vs `599.9`, digit by digit) — 7 books.
  8. Fight 2 repair shelves (Dewey whole numbers and decimals) — 3 + 5 books.
- **Variety & fairness:** 50 bot types (10 frames × 5 cores) and 3,200 fight builds (10 frames × 5 cores × 8 attacks × 8 defenses). Each student is shown 3 seeded options per choice, so a class of up to 25 walks away with different bots. Every one of the 3,200 builds is automatically tested to win both fights with similar effort; looks and trim never change strength.
- **Bot Card:** at sunrise Ms. Vale returns and the student gets a printable Bot Card showing their automaton, fighting style, moves, serial number, and all 27 books built into it.

**Privacy:** no login, no typed student names (bot names are chosen from a picker), and zero network requests at runtime. Progress saves in the browser on that device only, with JSON export/import if a student switches Chromebooks.

**Running it**

- Open `dist/stacksmiths-standalone.html`. It is a single self-contained file (~1.24 MB) that works offline directly from a Chromebook's Downloads folder (`file://`).
- Or host the folder on a static server **only after approval**.

**Accessibility notes**

- Sound effects are **off by default**; all cues also appear as text.
- The midnight **WARNING** red wash pulses at 0.5 flashes/second (well below the 3/s seizure threshold) and turns into a steady red glow plus banner when Reduce Motion is enabled (either in Settings or the OS).
- Full keyboard play (`Tab`, `Enter`/`Space`, `Esc`), 44px+ targets, Lexend body font, optional Large Label Lens, and optional Card Catalog view.

**Teacher tools** (title screen or Settings → Teacher tools):

| Tab | What you can do |
|---|---|
| Shelving rules | Add local prefixes (e.g., `E` → Fiction) and choose whether identical call numbers accept either order (default) or break ties by title (ignoring A, An, The). |
| Your catalog (CSV) | Download the template, preview and import up to 200 catalog records from your real library. Imported records appear in the student Catalog search tool. Files with student or patron columns are rejected. |
| Progress | View this device's counts (section choices, shelf order, lookups, explanations, hints, repair books, rounds, fights, current Stacksmith). Export/import JSON or erase progress. |
| Printables | Print a 90-second cut-out spine-label paper activity, or open this student's printable Bot Card. |
| Fight Lab | Test any of the 3,200 fight builds against Fight 1 (Dog-Ear) or Fight 2 (Chaos), with optional auto-complete for repair shelves. |

**What to watch for**

- Sorting Fiction by book title instead of the author letters on line 2 (`FIC / RIV` guided step and explanation check).
- Reading Dewey decimals as whole numbers (`599.34` placed after `599.9` instead of between `599.32` and `599.4`).
- Confusing Fiction vs Nonfiction when an author name appears in a Dewey lookup (*Bats at Dusk*, `599.4 / FIN`).

**Discussion prompts**

- "Which letter decided where `FIC / RIV` went — and why didn't the title matter?"
- "Why does `599.34` sit *before* `599.9` even though 34 is bigger than 9?"
- "How did your Stacksmith's moves answer Dog-Ear's and Chaos's forecasts?"
