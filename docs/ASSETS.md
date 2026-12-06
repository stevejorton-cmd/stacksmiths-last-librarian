# Assets and licensing

| Asset | Source | License |
|---|---|---|
| `assets/art/*.webp`: library room, workshop bench, duel arena, library door, Mrs. Vale portrait, Dog-Ear, Stacksmith | Original images generated for this project with an image model (Dec 2026). Sources in `assets/art/source/`. They contain no text. | Project-owned |
| `assets/fonts/Lexend-Variable.woff2` | Lexend (Google Fonts), Latin subset | SIL Open Font License 1.1 (`OFL-Lexend.txt`) |
| `assets/fonts/Fraunces-Variable.woff2` | Fraunces (Google Fonts), Latin subset | SIL Open Font License 1.1 (`OFL-Fraunces.txt`) |
| Sound cues | Synthesized at runtime with the Web Audio API (`src/ui/audio.js`); no audio files | n/a |
| Icons | Hand-written inline SVG (`src/ui/icons.js`) | Project-owned |
| Book titles, authors and catalog records | Fictional, written for this project | Project-owned |

There are no runtime dependencies. esbuild runs only at build time, through `npx`.
