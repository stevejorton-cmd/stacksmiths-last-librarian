// Resolves hand-painted transparent gouache WebP sprites both during local
// development (assets/sprites/*.webp) and inside the offline standalone HTML
// bundle (window.__STACKSMITHS_SPRITES__ embedded data URIs).

const SPRITES = globalThis.__STACKSMITHS_SPRITES__ || {};

export function sprite(name) {
  return SPRITES[name] || `assets/sprites/${name}.webp`;
}

// 8 hand-painted jewel-tone storybook spines matched to book cover colors:
// 0 ruby star, 1 sapphire owl, 2 emerald moon, 3 ochre compass,
// 4 plum oak-leaf, 5 teal quill, 6 terracotta key, 7 mahogany crown.
const SPINE_RGB = [
  [145, 36, 46],   // 0 ruby crimson
  [40, 74, 128],   // 1 royal sapphire
  [36, 102, 66],   // 2 forest emerald
  [184, 134, 48],  // 3 golden ochre
  [104, 56, 108],  // 4 plum amethyst
  [36, 102, 108],  // 5 ocean teal
  [158, 74, 44],   // 6 terracotta rust
  [94, 58, 42],    // 7 antique mahogany
];

function parseHex(hex) {
  const s = String(hex || '').replace('#', '');
  if (s.length !== 6) return null;
  const n = parseInt(s, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Pick the best matching painted storybook spine sprite for a book. */
export function spineSpriteFor(book) {
  const rgb = parseHex(book?.color);
  if (!rgb) {
    let h = 0;
    for (const c of String(book?.id || 'b')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return sprite(`spine-${h % 8}`);
  }
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < SPINE_RGB.length; i++) {
    const [r, g, b] = SPINE_RGB[i];
    const d = (rgb[0] - r) ** 2 + (rgb[1] - g) ** 2 + (rgb[2] - b) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return sprite(`spine-${best}`);
}
