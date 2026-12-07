// Build a single self-contained HTML file (works from file://, offline, on a
// Chromebook). esbuild is used at build time only: `npx esbuild` is fetched on
// demand, and nothing from npm ships in the output.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const OUT = 'dist';
mkdirSync(OUT, { recursive: true });

const dataUri = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;

// 1. Bundle JS into one IIFE.
const js = execFileSync('npx', ['--yes', 'esbuild@0.24.0', 'src/main.js', '--bundle', '--format=iife', '--minify', '--target=es2020', '--legal-comments=none'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// 2. Inline fonts and art referenced from CSS.
let css = readFileSync('styles/main.css', 'utf8');
css = css.replace(/url\('\.\.\/assets\/fonts\/([^']+)\.woff2'\)/g, (_, n) => `url('${dataUri(`assets/fonts/${n}.woff2`, 'font/woff2')}')`);
css = css.replace(/url\('\.\.\/assets\/art\/([^']+)\.webp'\)/g, (_, n) => `url('${dataUri(`assets/art/${n}.webp`, 'image/webp')}')`);

// 3. Art map for <img> tags rendered by views.js and modular gouache sprites.
const art = {};
// Only art the bundle actually names is embedded (CSS backgrounds are inlined above).
for (const f of readdirSync('assets/art').filter((f) => f.endsWith('.webp'))) {
  const name = basename(f, '.webp');
  if (js.includes(`"${name}"`) || js.includes(`'${name}'`) || js.includes(`(${JSON.stringify(name)})`)) art[name] = dataUri(join('assets/art', f), 'image/webp');
}
console.log(`Embedded art: ${Object.keys(art).join(', ')}`);

const sprites = {};
for (const f of readdirSync('assets/sprites').filter((f) => f.endsWith('.webp'))) {
  const name = basename(f, '.webp');
  sprites[name] = dataUri(join('assets/sprites', f), 'image/webp');
}
console.log(`Embedded sprites: ${Object.keys(sprites).length} files`);

const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Stacksmiths: One Night in the Library</title>\n<meta name="description" content="A no-login, offline library-skills story for grades 5-8: shelve books by call number and every correct book becomes part of your own book automaton.">
<meta name="theme-color" content="#16392F">
<style>${css}</style>
</head>
<body>
<div id="app"><noscript>Stacksmiths needs JavaScript turned on to run.</noscript></div>
<div id="live" class="sr-only" aria-live="polite" aria-atomic="true"></div>
<script>window.__STACKSMITHS_ART__=${JSON.stringify(art)};window.__STACKSMITHS_SPRITES__=${JSON.stringify(sprites)};</script>
<script>${safe(js)}</script>
</body>
</html>
`;
writeFileSync(join(OUT, 'stacksmiths-standalone.html'), html);
console.log(`Wrote ${OUT}/stacksmiths-standalone.html (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
