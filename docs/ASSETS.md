# Assets and licensing

| Asset | Source | License |
|---|---|---|
| `assets/art/library-room.webp`, `library-door.webp`, `bench-night.webp`, `keeper-vale.webp`, `stacksmith.webp`, `scramble-dog-ear.webp`, `chaos.webp`, `sunrise-vale.webp` | Original images generated for this project with an image model (Dec 2026). High-resolution sources in `assets/art/source/`. They contain no text. | Project-owned |
| `assets/art/duel-arena.webp`, `workshop-bench.webp` | Kept in repo from v1 (deferred; not embedded into the v2 standalone HTML bundle). | Project-owned |
| `assets/fonts/Lexend-Variable.woff2` | Lexend (Google Fonts), Latin subset | SIL Open Font License 1.1 (`OFL-Lexend.txt`) |
| `assets/fonts/Fraunces-Variable.woff2` | Fraunces (Google Fonts), Latin subset | SIL Open Font License 1.1 (`OFL-Fraunces.txt`) |
| Book automatons (10 SVG frames, 5 core glyphs, move badges) | Hand-written parametric inline SVG (`src/ui/botsvg.js`) | Project-owned |
| Sound cues | Synthesized at runtime with the Web Audio API (`src/ui/audio.js`); no audio files | n/a |
| Icons | Hand-written inline SVG (`src/ui/icons.js`) | Project-owned |
| Book titles, authors and catalog records | Fictional, written for this project | Project-owned |

There are no runtime dependencies. `esbuild` runs only at build time, through `npx`.
