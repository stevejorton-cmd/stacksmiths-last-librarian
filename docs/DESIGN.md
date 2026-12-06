# Design notes

## Learning loop

The library is the real skill and the workshop is the reward for it.
A correctly shelved book stays on the shelf and sends one "echo" copy to the
workshop. A wrong placement sends nothing. Check Shelf gives one explained
problem at a time, for example: "FIC / RIV can't go before FIC / REY. The
second letter decides: I comes after E." Hints come in three levels:

1. how to read the spine;
2. compare the labels letter by letter;
3. name the two true neighbours.

A hint never moves a book or grants an echo.

| Set | Skill | Reward choice |
|---|---|---|
| The Return Cart (Fiction P–T, 6 books) | Fiction order by author label; catalog availability (patron note) | Plot or Guard |
| The Mixed Cart (8 books, then 3 fiction) | Section sorting (FIC / GN / BIO / Dewey), multi-copy lookup | Route or Index |
| The Shelf Audit (Fiction K–L, 3 misplaced) | Find misplaced books with **no hints**, then explain one placement | Rescue or Repair |

Echo rules:

- One echo per book, ever.
- Mixed cart: non-fiction books earn their echo on a correct sort. Fiction
  books earn it when they are shelved.
- Audit: echoes are held until the shelf passes Check Shelf. Check Shelf on
  the audit reports how many books are still wrong, never which ones. The
  counter shows books moved, not books fixed.

Each set grants exactly one kit choice. In the full campaign each kit is tied
to its own assignment (see `assignment` in `roster.js`). In this first build
the three sets each offer two kits, so all six can be seen.

Call-number rules (`src/logic/callnumber.js`):

- Fiction, graphic novels and biography compare the second line letter by
  letter.
- Biography files by the subject, not the author.
- Dewey compares the digits after the point one at a time:
  599.3 < 599.34 < 599.9, and 599 < 599.1.
- When two codes are identical, either order is accepted by default. A
  librarian can switch on a title tie-break, which ignores a leading
  A / An / The.
- The prefix-to-section map is configurable in Teacher tools.

## Duel

- The board is 5×5. You win by taking the return stamp or by pushing Dog-Ear
  off the rug or into a gap.
- Every turn Dog-Ear shows a forecast, such as "Shove north" or "Step to C2".
  You choose a move, preview the exact result, then commit.
- The preview and the commit call the same function (`takeTurn`).
- Only the **body** changes rules. Parts snapped onto snap points are
  cosmetic. The UI says "Looks never change its strength."

### Bodies (10)

| Body | Tier | Rule |
|---|---|---|
| Atlas Glider | starter | Step can glide over one gap square in a straight line. |
| Dictionary Golem | starter | Ordinary shoves cannot move it; only a wound-up Slam pushes it, 1 square. |
| Bookworm Runner | expansion | Step can go 2 squares if it turns exactly one corner. |
| Folio Tortoise | campaign | After it Waits it cannot be shoved; its Shove can push sideways. |
| Pocket Reader | campaign | Can enter narrow squares nobody else can. |
| Index Spider | campaign | Can stand on ledge squares, and cannot be shoved there. |
| Accordion Serpent | campaign | Its Shove reaches a rival 2 squares away in a straight line. |
| Bookend Beetle | campaign | The rival cannot step into the Beetle's column. |
| Pop-up Hopper | campaign | Step can hop one low barrier in a straight line. |
| Catalog Crane | campaign | Takes the stamp from one square away, including diagonally. |

### Kits (6 × 2 moves): what each move does and counters

| Kit | Move | Does | Counters | Countered by | Limit |
|---|---|---|---|---|---|
| Plot | Plot Twist | Trade places with an adjacent rival | Rival on the stamp; a shove aimed at you | Staying 2 squares away | recharge 1 |
| Plot | Cliffhanger | Cancel the rival's next action | Any forecast shove or Slam | Range 2, once per duel | 1 use |
| Guard | Bookend Brace | Cannot be moved until your next turn | Shoves and Slams | Rival blocks the stamp instead; not twice in a row | no repeat |
| Guard | Book Shield | Block an adjacent square for 2 rival turns | Rival walking to block; pushes toward an edge | Rival walks around it | recharge 2 |
| Route | Quick Turn | Move up to 2 squares along open floor | A forecast shove (you leave) | Walls and gaps still block | recharge 2 |
| Route | Open Shortcut | Swing an adjacent marked shelf open into floor | A rival guarding the only way through | No marked shelf nearby | 1 use |
| Index | Call Slip | Replace the rival's next action with a step you choose | Any forecast; pull it off its post | Only one step; once per duel | 1 use |
| Index | Catalog Hold | Reserve a square for 2 rival turns | A rival heading back to guard | Not your square or the rival's | recharge 2 |
| Rescue | Bookmark Pull | Pull the rival 1 square toward you, onto floor | Rival sitting on the stamp | Anything between you; never into a gap | recharge 1 |
| Rescue | Recall | Pull a loose stamp 1 square toward you | A stamp moved out of reach | Rival standing on the stamp | 1 use |
| Repair | Mend | Turn an adjacent gap or barrier into floor | A board that forces the long way round | No gap or barrier nearby | 1 use |
| Repair | Second Draft | Recharge a spent move and take one Step | Running out of a key move | Nothing spent yet | 1 use |

No kit is a strict upgrade. Each one changes a different decision:

- **Plot:** where you stand.
- **Guard:** whether you can be moved.
- **Route:** how you path.
- **Index:** what the rival does next.
- **Rescue:** where the rival or stamp is.
- **Repair:** the board itself.

### Rival (Dog-Ear)

Dog-Ear's intents are step, lunge (step and shove), shove, wind-up/Slam
(against the Golem only) and hold. It guards the post nearest you when it is
close enough; otherwise it chases. **v2** (duel 2) also reshelves the stamp
every third turn, and the forecast always shows where.

## Validation (the 60-build requirement)

`tests/roster.test.mjs` runs every body × kit build (10 × 6 = **60**) in the
three brief scenarios. Each run is an exhaustive search 10 turns deep:

| Scenario | Board | Tests |
|---|---|---|
| contested stamp | Dog-Ear starts on the stamp; low barriers, a ledge | Pull/swap/displace answers |
| shove at a choke point | Walls force a 1-wide lane; marked shelves either side | Shove resistance, shortcuts, rerouting |
| route with a gap | A row of gap squares with one crossing | Gliding, mending, alternative paths |

Assertions:

- every build can win on every board;
- no state is ever softlocked (there is always at least Wait);
- every build has a losing line on at least one board, so Dog-Ear always
  has a counter;
- preview equals commit, and the input state is never mutated;
- every listed option is legal, and illegal actions throw;
- **no pairing differs only cosmetically**: for each kit, every pair of
  bodies produces a different search signature (win depth, loss depth, states
  reached, winning and losing lines, opening options) across the three
  boards. The same holds for every pair of kits on each body;
- the mission duels (starter bodies vs Dog-Ear v2 on the choke) are winnable
  with every kit.

The full per-build table is in [ROSTER-MATRIX.md](ROSTER-MATRIX.md).
Result: **60 of 60 builds validated; all 60 are playable in the Duel Lab.**
