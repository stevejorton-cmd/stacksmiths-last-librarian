// The Stacksmith on the bench, drawn as layered SVG. Every part is a real
// hardcover: the color and call number of the exact book the student shelved.
// Pure string output (no DOM), so it renders the same in tests and the app.

import { CORE_BY_ID, TRIM_BY_ID, FRAME_BY_ID } from '../data/automaton.js';
import { PART_NAMES, ALL_PARTS } from '../logic/build.js';
import { parseCallNumber } from '../logic/callnumber.js';
import { esc } from './html.js';

const VB_W = 300;
const VB_H = 340;
const FLOOR = 326;

// ------------------------------------------------------------------ layouts
// Each part: x, y (center), w, h, r (rotation), shape. Generic = upright
// humanoid used before a frame is chosen.
const GENERIC = {
  back: { x: 150, y: 186, w: 92, h: 94, shape: 'plate' },
  footL: { x: 120, y: 312, w: 48, h: 18 },
  footR: { x: 180, y: 312, w: 48, h: 18 },
  legL: { x: 126, y: 272, w: 22, h: 58 },
  legR: { x: 174, y: 272, w: 22, h: 58 },
  kneeL: { x: 126, y: 268, w: 30, h: 14 },
  kneeR: { x: 174, y: 268, w: 30, h: 14 },
  base: { x: 150, y: 236, w: 74, h: 18 },
  ribbonL: { x: 116, y: 252, w: 8, h: 40, r: 8, shape: 'ribbon' },
  ribbonR: { x: 184, y: 252, w: 8, h: 40, r: -8, shape: 'ribbon' },
  tail: { x: 204, y: 262, w: 54, h: 12, r: 28 },
  torso: { x: 150, y: 186, w: 78, h: 82 },
  chest: { x: 150, y: 214, w: 58, h: 18 },
  core: { x: 150, y: 182, w: 30, h: 30, shape: 'core' },
  wingL: { x: 82, y: 150, w: 74, h: 54, r: -18, shape: 'wing' },
  wingR: { x: 218, y: 150, w: 74, h: 54, r: 18, shape: 'wing', flip: true },
  armL: { x: 98, y: 188, w: 20, h: 62, r: 10 },
  armR: { x: 202, y: 188, w: 20, h: 62, r: -10 },
  handL: { x: 92, y: 230, w: 26, h: 18 },
  handR: { x: 208, y: 230, w: 26, h: 18 },
  padL: { x: 106, y: 150, w: 36, h: 16, r: -16 },
  padR: { x: 194, y: 150, w: 36, h: 16, r: 16 },
  neck: { x: 150, y: 138, w: 22, h: 14 },
  head: { x: 150, y: 108, w: 66, h: 46 },
};

// Skeleton rods: pairs of [x1,y1,x2,y2] in the generic layout.
const GENERIC_RODS = [
  [150, 236, 126, 272], [126, 272, 120, 312], [150, 236, 174, 272], [174, 272, 180, 312],
  [150, 236, 150, 108], [110, 156, 190, 156], [110, 156, 98, 188], [98, 188, 92, 230],
  [190, 156, 202, 188], [202, 188, 208, 230],
];

function L(over) { return { ...GENERIC, ...over }; }

const FRAMES_LAYOUT = {
  'atlas-glider': {
    parts: L({
      wingL: { x: 70, y: 138, w: 100, h: 66, r: -22, shape: 'wing' },
      wingR: { x: 230, y: 138, w: 100, h: 66, r: 22, shape: 'wing', flip: true },
      legL: { x: 130, y: 272, w: 18, h: 60 }, legR: { x: 170, y: 272, w: 18, h: 60 },
      footL: { x: 124, y: 312, w: 40, h: 16 }, footR: { x: 176, y: 312, w: 40, h: 16 },
    }),
    extras: () => `<g class="extra" opacity=".75">
      <path d="M110 156 L22 112 M110 156 L34 160 M110 156 L58 196" class="rod thin"/>
      <path d="M190 156 L278 112 M190 156 L266 160 M190 156 L242 196" class="rod thin"/>
      <path d="M110 156 L22 112 Q30 140 34 160 Q44 182 58 196 Z" fill="url(#mapPage)" opacity=".55"/>
      <path d="M190 156 L278 112 Q270 140 266 160 Q256 182 242 196 Z" fill="url(#mapPage)" opacity=".55"/>
    </g>`,
  },
  'dictionary-golem': {
    parts: L({
      torso: { x: 150, y: 190, w: 100, h: 92 }, back: { x: 150, y: 190, w: 116, h: 104, shape: 'plate' },
      core: { x: 150, y: 184, w: 34, h: 34, shape: 'core' },
      footL: { x: 114, y: 310, w: 66, h: 26 }, footR: { x: 186, y: 310, w: 66, h: 26 },
      legL: { x: 122, y: 268, w: 30, h: 50 }, legR: { x: 178, y: 268, w: 30, h: 50 },
      kneeL: { x: 122, y: 266, w: 38, h: 16 }, kneeR: { x: 178, y: 266, w: 38, h: 16 },
      armL: { x: 82, y: 196, w: 30, h: 72, r: 6 }, armR: { x: 218, y: 196, w: 30, h: 72, r: -6 },
      handL: { x: 78, y: 244, w: 38, h: 28 }, handR: { x: 222, y: 244, w: 38, h: 28 },
      padL: { x: 92, y: 150, w: 48, h: 22, r: -12 }, padR: { x: 208, y: 150, w: 48, h: 22, r: 12 },
      head: { x: 150, y: 118, w: 56, h: 38 }, neck: { x: 150, y: 142, w: 26, h: 10 },
      chest: { x: 150, y: 222, w: 74, h: 20 }, base: { x: 150, y: 240, w: 90, h: 18 },
    }),
    rods: [[150, 240, 122, 268], [122, 268, 114, 310], [150, 240, 178, 268], [178, 268, 186, 310], [150, 240, 150, 118], [96, 152, 204, 152], [96, 152, 82, 196], [82, 196, 78, 244], [204, 152, 218, 196], [218, 196, 222, 244]],
  },
  'bookworm-runner': {
    parts: L({
      back: { x: 140, y: 232, w: 150, h: 58, shape: 'segments' },
      torso: { x: 140, y: 238, w: 124, h: 44 },
      core: { x: 140, y: 236, w: 28, h: 28, shape: 'core' },
      base: { x: 72, y: 246, w: 30, h: 40 },
      chest: { x: 140, y: 264, w: 92, h: 12 },
      head: { x: 236, y: 214, w: 58, h: 44 }, neck: { x: 210, y: 228, w: 18, h: 16, r: -30 },
      legL: { x: 104, y: 284, w: 16, h: 34 }, legR: { x: 176, y: 284, w: 16, h: 34 },
      armL: { x: 128, y: 284, w: 14, h: 34 }, armR: { x: 152, y: 284, w: 14, h: 34 },
      footL: { x: 104, y: 308, w: 30, h: 14 }, footR: { x: 176, y: 308, w: 30, h: 14 },
      handL: { x: 128, y: 308, w: 24, h: 12 }, handR: { x: 152, y: 308, w: 24, h: 12 },
      kneeL: { x: 104, y: 280, w: 22, h: 10 }, kneeR: { x: 176, y: 280, w: 22, h: 10 },
      padL: { x: 112, y: 208, w: 34, h: 12, r: -6 }, padR: { x: 168, y: 208, w: 34, h: 12, r: 6 },
      wingL: { x: 110, y: 186, w: 46, h: 34, r: -8, shape: 'wing' }, wingR: { x: 166, y: 186, w: 46, h: 34, r: 8, shape: 'wing', flip: true },
      tail: { x: 42, y: 236, w: 48, h: 12, r: -16 },
      ribbonL: { x: 86, y: 276, w: 7, h: 30, r: 10, shape: 'ribbon' }, ribbonR: { x: 192, y: 276, w: 7, h: 30, r: -10, shape: 'ribbon' },
    }),
    rods: [[72, 246, 236, 214], [104, 250, 104, 308], [176, 250, 176, 308], [128, 250, 128, 308], [152, 250, 152, 308]],
  },
  'folio-tortoise': {
    parts: L({
      back: { x: 146, y: 214, w: 160, h: 96, shape: 'dome' },
      torso: { x: 146, y: 248, w: 132, h: 32 },
      core: { x: 146, y: 206, w: 30, h: 30, shape: 'core' },
      base: { x: 146, y: 270, w: 110, h: 12 },
      chest: { x: 146, y: 232, w: 70, h: 14 },
      head: { x: 248, y: 236, w: 50, h: 38 }, neck: { x: 222, y: 246, w: 20, h: 14 },
      legL: { x: 96, y: 284, w: 26, h: 30 }, legR: { x: 196, y: 284, w: 26, h: 30 },
      armL: { x: 120, y: 286, w: 22, h: 28 }, armR: { x: 172, y: 286, w: 22, h: 28 },
      footL: { x: 92, y: 308, w: 38, h: 16 }, footR: { x: 200, y: 308, w: 38, h: 16 },
      handL: { x: 120, y: 308, w: 30, h: 14 }, handR: { x: 172, y: 308, w: 30, h: 14 },
      kneeL: { x: 96, y: 278, w: 30, h: 10 }, kneeR: { x: 196, y: 278, w: 30, h: 10 },
      padL: { x: 102, y: 180, w: 40, h: 14, r: -24 }, padR: { x: 190, y: 180, w: 40, h: 14, r: 24 },
      wingL: { x: 76, y: 200, w: 52, h: 36, r: -30, shape: 'wing' }, wingR: { x: 214, y: 196, w: 52, h: 36, r: 30, shape: 'wing', flip: true },
      tail: { x: 54, y: 262, w: 40, h: 12, r: -10 },
      ribbonL: { x: 70, y: 252, w: 7, h: 30, r: 14, shape: 'ribbon' }, ribbonR: { x: 230, y: 268, w: 7, h: 28, r: -14, shape: 'ribbon' },
    }),
    rods: [[96, 262, 92, 308], [196, 262, 200, 308], [120, 262, 120, 308], [172, 262, 172, 308], [146, 248, 248, 236]],
  },
  'pocket-reader': {
    parts: L({
      head: { x: 150, y: 118, w: 96, h: 66 }, neck: { x: 150, y: 158, w: 20, h: 10 },
      torso: { x: 150, y: 210, w: 62, h: 60 }, back: { x: 150, y: 210, w: 74, h: 70, shape: 'plate' },
      core: { x: 150, y: 206, w: 26, h: 26, shape: 'core' },
      base: { x: 150, y: 246, w: 58, h: 14 }, chest: { x: 150, y: 232, w: 46, h: 12 },
      legL: { x: 134, y: 276, w: 18, h: 40 }, legR: { x: 166, y: 276, w: 18, h: 40 },
      kneeL: { x: 134, y: 274, w: 24, h: 10 }, kneeR: { x: 166, y: 274, w: 24, h: 10 },
      footL: { x: 128, y: 308, w: 40, h: 16 }, footR: { x: 172, y: 308, w: 40, h: 16 },
      armL: { x: 110, y: 210, w: 16, h: 46, r: 14 }, armR: { x: 190, y: 210, w: 16, h: 46, r: -14 },
      handL: { x: 102, y: 240, w: 22, h: 16 }, handR: { x: 198, y: 240, w: 22, h: 16 },
      padL: { x: 118, y: 180, w: 28, h: 12, r: -16 }, padR: { x: 182, y: 180, w: 28, h: 12, r: 16 },
      wingL: { x: 92, y: 176, w: 56, h: 40, r: -18, shape: 'wing' }, wingR: { x: 208, y: 176, w: 56, h: 40, r: 18, shape: 'wing', flip: true },
      ribbonL: { x: 124, y: 262, w: 7, h: 30, r: 8, shape: 'ribbon' }, ribbonR: { x: 176, y: 262, w: 7, h: 30, r: -8, shape: 'ribbon' },
      tail: { x: 196, y: 262, w: 40, h: 10, r: 28 },
    }),
    rods: [[150, 246, 134, 276], [134, 276, 128, 308], [150, 246, 166, 276], [166, 276, 172, 308], [150, 246, 150, 118], [118, 182, 182, 182], [118, 182, 110, 210], [110, 210, 102, 240], [182, 182, 190, 210], [190, 210, 198, 240]],
  },
  'index-spider': {
    parts: L({
      torso: { x: 150, y: 226, w: 96, h: 54 }, back: { x: 150, y: 222, w: 112, h: 66, shape: 'dome' },
      core: { x: 150, y: 220, w: 28, h: 28, shape: 'core' },
      head: { x: 150, y: 176, w: 58, h: 36 }, neck: { x: 150, y: 198, w: 20, h: 8 },
      base: { x: 150, y: 254, w: 70, h: 12 }, chest: { x: 150, y: 244, w: 60, h: 10 },
      legL: { x: 92, y: 250, w: 12, h: 56, r: 40 }, legR: { x: 208, y: 250, w: 12, h: 56, r: -40 },
      armL: { x: 98, y: 222, w: 12, h: 56, r: 64 }, armR: { x: 202, y: 222, w: 12, h: 56, r: -64 },
      handL: { x: 72, y: 288, w: 12, h: 46, r: 14 }, handR: { x: 228, y: 288, w: 12, h: 46, r: -14 },
      footL: { x: 50, y: 310, w: 26, h: 12 }, footR: { x: 250, y: 310, w: 26, h: 12 },
      kneeL: { x: 76, y: 266, w: 20, h: 10, r: 30 }, kneeR: { x: 224, y: 266, w: 20, h: 10, r: -30 },
      padL: { x: 112, y: 196, w: 30, h: 12, r: -20 }, padR: { x: 188, y: 196, w: 30, h: 12, r: 20 },
      wingL: { x: 104, y: 156, w: 50, h: 34, r: -24, shape: 'wing' }, wingR: { x: 196, y: 156, w: 50, h: 34, r: 24, shape: 'wing', flip: true },
      tail: { x: 150, y: 286, w: 14, h: 40, r: 0 },
      ribbonL: { x: 120, y: 274, w: 6, h: 30, r: 10, shape: 'ribbon' }, ribbonR: { x: 180, y: 274, w: 6, h: 30, r: -10, shape: 'ribbon' },
    }),
    rods: [[150, 226, 60, 300], [150, 226, 240, 300], [150, 226, 40, 270], [150, 226, 260, 270], [150, 226, 80, 316], [150, 226, 220, 316]],
    extras: () => `<g class="extra">${[[150, 226, 40, 270], [150, 226, 260, 270], [150, 226, 80, 316], [150, 226, 220, 316]].map(([a, b, c, d]) => `<path d="M${a} ${b} Q${(a + c) / 2} ${Math.min(b, d) - 30} ${c} ${d}" class="bookmark"/><circle cx="${c}" cy="${d}" r="4" class="tassel"/>`).join('')}</g>`,
  },
  'accordion-serpent': {
    parts: L({
      base: { x: 96, y: 306, w: 70, h: 20, r: -6 },
      footL: { x: 156, y: 310, w: 50, h: 16, r: 4 }, footR: { x: 206, y: 300, w: 44, h: 16, r: -20 },
      legL: { x: 222, y: 270, w: 20, h: 46, r: -30 }, legR: { x: 196, y: 244, w: 20, h: 46, r: 50 },
      torso: { x: 150, y: 222, w: 70, h: 40, r: -8 }, back: { x: 150, y: 222, w: 82, h: 50, r: -8, shape: 'plate' },
      core: { x: 150, y: 220, w: 26, h: 26, shape: 'core' },
      chest: { x: 116, y: 196, w: 48, h: 16, r: -40 },
      armL: { x: 104, y: 170, w: 18, h: 44, r: 30 }, armR: { x: 122, y: 140, w: 18, h: 40, r: -30 },
      handL: { x: 98, y: 222, w: 22, h: 14, r: -14 }, handR: { x: 202, y: 222, w: 22, h: 14, r: 14 },
      neck: { x: 146, y: 118, w: 18, h: 18, r: 30 },
      head: { x: 172, y: 96, w: 62, h: 40, r: -6 },
      kneeL: { x: 222, y: 262, w: 26, h: 10, r: -30 }, kneeR: { x: 196, y: 240, w: 26, h: 10, r: 50 },
      padL: { x: 132, y: 202, w: 28, h: 12, r: -10 }, padR: { x: 170, y: 198, w: 28, h: 12, r: -10 },
      wingL: { x: 96, y: 112, w: 56, h: 40, r: -20, shape: 'wing' }, wingR: { x: 230, y: 120, w: 56, h: 40, r: 20, shape: 'wing', flip: true },
      tail: { x: 48, y: 300, w: 46, h: 12, r: -20 },
      ribbonL: { x: 86, y: 240, w: 7, h: 30, r: 10, shape: 'ribbon' }, ribbonR: { x: 250, y: 256, w: 7, h: 30, r: -10, shape: 'ribbon' },
    }),
    rods: [[60, 306, 156, 310], [156, 310, 222, 270], [222, 270, 196, 244], [196, 244, 150, 222], [150, 222, 98, 222], [150, 222, 202, 222], [150, 222, 116, 196], [116, 196, 104, 170], [104, 170, 122, 140], [122, 140, 146, 118], [146, 118, 172, 96]],
  },
  'bookend-beetle': {
    parts: L({
      back: { x: 150, y: 222, w: 146, h: 78, shape: 'dome' },
      torso: { x: 150, y: 240, w: 124, h: 42 },
      core: { x: 150, y: 214, w: 30, h: 30, shape: 'core' },
      base: { x: 150, y: 264, w: 100, h: 12 }, chest: { x: 150, y: 252, w: 70, h: 10 },
      head: { x: 150, y: 170, w: 60, h: 34 }, neck: { x: 150, y: 190, w: 22, h: 8 },
      legL: { x: 96, y: 282, w: 14, h: 36, r: 24 }, legR: { x: 204, y: 282, w: 14, h: 36, r: -24 },
      armL: { x: 120, y: 286, w: 14, h: 34, r: 8 }, armR: { x: 180, y: 286, w: 14, h: 34, r: -8 },
      handL: { x: 82, y: 268, w: 14, h: 32, r: 50 }, handR: { x: 218, y: 268, w: 14, h: 32, r: -50 },
      footL: { x: 84, y: 310, w: 30, h: 12 }, footR: { x: 216, y: 310, w: 30, h: 12 },
      kneeL: { x: 96, y: 278, w: 20, h: 10, r: 24 }, kneeR: { x: 204, y: 278, w: 20, h: 10, r: -24 },
      padL: { x: 104, y: 198, w: 40, h: 14, r: -22 }, padR: { x: 196, y: 198, w: 40, h: 14, r: 22 },
      crest: { x: 150, y: 132, w: 22, h: 30 },
      wingL: { x: 94, y: 214, w: 60, h: 44, r: -10, shape: 'wing' }, wingR: { x: 206, y: 214, w: 60, h: 44, r: 10, shape: 'wing', flip: true },
      tail: { x: 150, y: 290, w: 30, h: 12 },
      ribbonL: { x: 128, y: 278, w: 6, h: 26, r: 6, shape: 'ribbon' }, ribbonR: { x: 172, y: 278, w: 6, h: 26, r: -6, shape: 'ribbon' },
    }),
    rods: [[150, 240, 84, 310], [150, 240, 216, 310], [150, 240, 120, 306], [150, 240, 180, 306], [150, 240, 64, 290], [150, 240, 236, 290], [150, 240, 150, 170]],
    extras: () => '<g class="extra"><path d="M128 162 L112 120 L130 116 L138 154" class="horn"/><path d="M172 162 L188 120 L170 116 L162 154" class="horn"/></g>',
  },
  'popup-hopper': {
    parts: L({
      torso: { x: 150, y: 176, w: 72, h: 70 }, back: { x: 150, y: 176, w: 86, h: 82, shape: 'plate' },
      core: { x: 150, y: 172, w: 28, h: 28, shape: 'core' },
      head: { x: 150, y: 106, w: 70, h: 44 }, neck: { x: 150, y: 134, w: 22, h: 10 },
      base: { x: 150, y: 218, w: 70, h: 16 }, chest: { x: 150, y: 200, w: 52, h: 14 },
      legL: { x: 112, y: 242, w: 20, h: 50, r: 46 }, legR: { x: 188, y: 242, w: 20, h: 50, r: -46 },
      kneeL: { x: 92, y: 258, w: 26, h: 12, r: 10 }, kneeR: { x: 208, y: 258, w: 26, h: 12, r: -10 },
      footL: { x: 96, y: 314, w: 60, h: 16 }, footR: { x: 204, y: 314, w: 60, h: 16 },
      armL: { x: 104, y: 180, w: 16, h: 48, r: 18 }, armR: { x: 196, y: 180, w: 16, h: 48, r: -18 },
      handL: { x: 94, y: 210, w: 22, h: 16 }, handR: { x: 206, y: 210, w: 22, h: 16 },
      padL: { x: 112, y: 146, w: 32, h: 14, r: -16 }, padR: { x: 188, y: 146, w: 32, h: 14, r: 16 },
      ribbonL: { x: 120, y: 236, w: 7, h: 30, r: 8, shape: 'ribbon' }, ribbonR: { x: 180, y: 236, w: 7, h: 30, r: -8, shape: 'ribbon' },
      tail: { x: 198, y: 228, w: 44, h: 12, r: 30 },
    }),
    rods: [[150, 218, 112, 242], [150, 218, 188, 242], [150, 218, 150, 106], [112, 150, 188, 150], [112, 150, 104, 180], [104, 180, 94, 210], [188, 150, 196, 180], [196, 180, 206, 210]],
    extras: () => '<g class="extra"><path d="M92 262 l10 8 -16 8 16 8 -16 8 16 8 -12 8" class="spring"/><path d="M208 262 l-10 8 16 8 -16 8 16 8 -16 8 12 8" class="spring"/></g>',
  },
  'catalog-crane': {
    parts: L({
      torso: { x: 150, y: 214, w: 84, h: 76, shape: 'drawer' }, back: { x: 150, y: 214, w: 96, h: 88, shape: 'plate' },
      core: { x: 150, y: 206, w: 26, h: 26, shape: 'core' },
      base: { x: 150, y: 258, w: 74, h: 14 }, chest: { x: 150, y: 240, w: 56, h: 12 },
      neck: { x: 150, y: 130, w: 16, h: 84 },
      head: { x: 178, y: 72, w: 70, h: 34 },
      legL: { x: 132, y: 286, w: 14, h: 48 }, legR: { x: 168, y: 286, w: 14, h: 48 },
      kneeL: { x: 132, y: 282, w: 22, h: 10 }, kneeR: { x: 168, y: 282, w: 22, h: 10 },
      footL: { x: 126, y: 314, w: 40, h: 14 }, footR: { x: 174, y: 314, w: 40, h: 14 },
      armL: { x: 104, y: 210, w: 16, h: 56, r: 12 }, armR: { x: 196, y: 210, w: 16, h: 56, r: -12 },
      handL: { x: 96, y: 246, w: 22, h: 16 }, handR: { x: 204, y: 246, w: 22, h: 16 },
      padL: { x: 112, y: 178, w: 32, h: 12, r: -14 }, padR: { x: 188, y: 178, w: 32, h: 12, r: 14 },
      wingL: { x: 82, y: 176, w: 68, h: 48, r: -18, shape: 'wing' }, wingR: { x: 218, y: 176, w: 68, h: 48, r: 18, shape: 'wing', flip: true },
      tail: { x: 206, y: 262, w: 46, h: 12, r: 26 },
      ribbonL: { x: 122, y: 270, w: 7, h: 30, r: 8, shape: 'ribbon' }, ribbonR: { x: 178, y: 270, w: 7, h: 30, r: -8, shape: 'ribbon' },
    }),
    rods: [[150, 258, 132, 286], [132, 286, 126, 314], [150, 258, 168, 286], [168, 286, 174, 314], [150, 258, 150, 90], [150, 90, 178, 72], [112, 182, 188, 182], [112, 182, 104, 210], [104, 210, 96, 246], [188, 182, 196, 210], [196, 210, 204, 246]],
  },
};

/** Layout for a frame (generic before one is chosen). */
export function layoutFor(frameId) {
  const f = FRAMES_LAYOUT[frameId];
  const parts = { ...(f ? f.parts : GENERIC) };
  const h = parts.head;
  // Head-relative parts follow the head unless a frame placed them.
  parts.lamp = parts.lamp || { x: h.x, y: h.y - 2, w: h.w * 0.78, h: Math.max(14, h.h * 0.34), r: h.r || 0, shape: 'eyes' };
  parts.crest = parts.crest || { x: h.x, y: h.y - h.h / 2 - 10, w: 26, h: 20 };
  parts.halo = parts.halo || { x: h.x, y: h.y - h.h / 2 - 24, w: Math.max(56, h.w * 0.9), h: 12, shape: 'ring' };
  return { parts, rods: f?.rods || GENERIC_RODS, extras: f?.extras || null };
}

// Draw order: back to front.
const ORDER = ['halo', 'wingL', 'wingR', 'back', 'tail', 'ribbonL', 'ribbonR', 'legL', 'legR', 'kneeL', 'kneeR', 'footL', 'footR', 'base', 'armL', 'armR', 'torso', 'chest', 'core', 'padL', 'padR', 'handL', 'handR', 'neck', 'head', 'lamp', 'crest'];

// ------------------------------------------------------------------ helpers
function shade(hex, amt) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  if (Number.isNaN(n)) return hex;
  const c = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt > 0 ? 255 - v : v))));
  const r = c((n >> 16) & 255);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Short label shown on a part: the Dewey number, or the author letters. */
export function shortLabel(book) {
  if (!book) return '';
  const lines = parseCallNumber(book.callNumber);
  return /^\d/.test(lines[0] || '') ? lines[0] : (lines[1] || lines[0] || '');
}

function bookShape(p, color, trim, label, compact) {
  const { w, h } = p;
  const x = -w / 2;
  const y = -h / 2;
  const horizontal = w > h;
  const dark = shade(color, -0.35);
  const light = shade(color, 0.18);
  const bands = horizontal
    ? `<rect x="${x + 4}" y="${y}" width="3" height="${h}" fill="${trim}"/><rect x="${x + w - 7}" y="${y}" width="3" height="${h}" fill="${trim}"/>`
    : `<rect x="${x}" y="${y + 4}" width="${w}" height="3" fill="${trim}"/><rect x="${x}" y="${y + h - 7}" width="${w}" height="3" fill="${trim}"/>`;
  const edge = horizontal
    ? `<rect x="${x}" y="${y + h - 4}" width="${w}" height="4" fill="${dark}"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="${light}"/>`
    : `<rect x="${x + w - 4}" y="${y}" width="4" height="${h}" fill="${dark}"/><rect x="${x}" y="${y}" width="3" height="${h}" fill="${light}"/>`;
  let tag = '';
  if (!compact && label && w >= 26 && h >= 18) {
    const fs = Math.min(11, Math.max(7.5, Math.min(w / (label.length * 0.68), h * 0.5)));
    const tw = Math.min(w - 8, label.length * fs * 0.66 + 6);
    tag = `<rect x="${-tw / 2}" y="${-fs * 0.72}" width="${tw}" height="${fs * 1.4}" rx="1.5" fill="#FAF1DF" stroke="${dark}" stroke-width=".8"/><text x="0" y="${fs * 0.38}" font-size="${fs.toFixed(1)}" text-anchor="middle" class="part-label">${esc(label)}</text>`;
  }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${color}" stroke="#1a140d" stroke-width="1.6"/>${edge}${bands}${tag}`;
}

function wingShape(p, color, trim, flip) {
  const s = flip ? -1 : 1;
  const { w, h } = p;
  const pages = [0, 1, 2].map((i) => {
    const k = 1 - i * 0.22;
    return `<path d="M${s * -w * 0.42} ${h * 0.3} Q${s * -w * 0.2} ${-h * 0.62 * k} ${s * w * 0.5 * k} ${-h * 0.42 * k} Q${s * w * 0.18} ${h * 0.05} ${s * w * 0.3 * k} ${h * 0.42 * k} Z" fill="${i === 0 ? color : shade('#FAF1DF', -0.05 * i)}" stroke="#1a140d" stroke-width="1.3" opacity="${i === 0 ? 1 : 0.92}"/>`;
  }).reverse().join('');
  return `${pages}<path d="M${s * -w * 0.42} ${h * 0.3} L${s * w * 0.36} ${-h * 0.3}" stroke="${trim}" stroke-width="2.5"/>`;
}

function partBody(id, p, color, trim, label, compact, coreColor) {
  const shape = p.shape || 'book';
  if (shape === 'wing') return wingShape(p, color, trim, p.flip);
  if (shape === 'ribbon') return `<path d="M${-p.w / 2} ${-p.h / 2} h${p.w} v${p.h} l${-p.w / 2} -6 l${-p.w / 2} 6 z" fill="${color}" stroke="#1a140d" stroke-width="1.2"/><rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="3" fill="${trim}"/>`;
  if (shape === 'ring') return `<ellipse cx="0" cy="0" rx="${p.w / 2}" ry="${p.h / 2}" fill="none" stroke="${color}" stroke-width="5"/><ellipse cx="0" cy="0" rx="${p.w / 2}" ry="${p.h / 2}" fill="none" stroke="${trim}" stroke-width="1.6" class="halo-glow"/>`;
  if (shape === 'core') return `<circle r="${p.w / 2 + 3}" fill="${shade(trim, -0.3)}" stroke="#1a140d" stroke-width="1.4"/><circle r="${p.w / 2 - 1}" fill="${color}"/><circle r="${p.w / 2 - 6}" fill="${coreColor}" class="core-light"/>`;
  if (shape === 'eyes') {
    const ex = p.w * 0.24;
    const r = Math.min(p.h * 0.42, p.w * 0.16);
    return `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" rx="${p.h / 2}" fill="${color}" stroke="#1a140d" stroke-width="1.4"/>
      ${[-ex, ex].map((cx) => `<circle cx="${cx}" cy="0" r="${r + 2}" fill="${shade(trim, -0.25)}"/><circle cx="${cx}" cy="0" r="${r}" class="eye-glass"/><g class="pupil"><circle cx="${cx}" cy="0" r="${r * 0.5}" class="eye-light"/></g>`).join('')}`;
  }
  if (shape === 'dome') {
    return `<path d="M${-p.w / 2} ${p.h / 2} Q${-p.w / 2} ${-p.h / 2} 0 ${-p.h / 2} Q${p.w / 2} ${-p.h / 2} ${p.w / 2} ${p.h / 2} Z" fill="${color}" stroke="#1a140d" stroke-width="1.8"/>
      <path d="M${-p.w * 0.34} ${p.h * 0.3} Q${-p.w * 0.3} ${-p.h * 0.28} 0 ${-p.h * 0.32} Q${p.w * 0.3} ${-p.h * 0.28} ${p.w * 0.34} ${p.h * 0.3}" fill="none" stroke="${trim}" stroke-width="2.5"/>
      <path d="M0 ${-p.h / 2} V${p.h / 2}" stroke="${shade(color, -0.35)}" stroke-width="2"/>`;
  }
  if (shape === 'segments') {
    const n = 4;
    const sw = p.w / n;
    return Array.from({ length: n }, (_, i) => `<rect x="${-p.w / 2 + i * sw + 1}" y="${-p.h / 2 + (i % 2) * 3}" width="${sw - 2}" height="${p.h - 6}" rx="8" fill="${i % 2 ? shade(color, -0.12) : color}" stroke="#1a140d" stroke-width="1.4"/><rect x="${-p.w / 2 + i * sw + sw / 2 - 2}" y="${-p.h / 2 + (i % 2) * 3}" width="3" height="${p.h - 6}" fill="${trim}"/>`).join('');
  }
  if (shape === 'plate') {
    return `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" rx="10" fill="${shade(color, -0.2)}" stroke="#1a140d" stroke-width="1.6"/><rect x="${-p.w / 2 + 5}" y="${-p.h / 2 + 5}" width="${p.w - 10}" height="${p.h - 10}" rx="7" fill="none" stroke="${trim}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
  }
  if (shape === 'drawer') {
    return `${bookShape(p, color, trim, '', true)}${[-0.25, 0.25].map((k) => `<rect x="${-p.w * 0.36}" y="${p.h * k - 10}" width="${p.w * 0.72}" height="20" rx="2" fill="${shade(color, 0.12)}" stroke="#1a140d" stroke-width="1"/><rect x="-6" y="${p.h * k - 2}" width="12" height="4" rx="2" fill="${trim}"/>`).join('')}${compact ? '' : bookTag(p, label, color)}`;
  }
  return bookShape(p, color, trim, label, compact);
}

function bookTag(p, label, color) {
  if (!label) return '';
  const fs = 9;
  const tw = label.length * fs * 0.66 + 6;
  return `<rect x="${-tw / 2}" y="${p.h / 2 - 16}" width="${tw}" height="13" rx="1.5" fill="#FAF1DF" stroke="${shade(color, -0.35)}" stroke-width=".8"/><text x="0" y="${p.h / 2 - 6.5}" font-size="${fs}" text-anchor="middle" class="part-label">${esc(label)}</text>`;
}

function ghostShape(p) {
  const shape = p.shape || 'book';
  if (shape === 'core' || shape === 'ring') return `<ellipse rx="${p.w / 2 + 3}" ry="${p.h / 2 + 3}" class="ghost-line"/>`;
  if (shape === 'dome') return `<path d="M${-p.w / 2} ${p.h / 2} Q${-p.w / 2} ${-p.h / 2} 0 ${-p.h / 2} Q${p.w / 2} ${-p.h / 2} ${p.w / 2} ${p.h / 2} Z" class="ghost-line"/>`;
  return `<rect x="${-p.w / 2 - 2}" y="${-p.h / 2 - 2}" width="${p.w + 4}" height="${p.h + 4}" rx="4" class="ghost-line"/>`;
}

const FALLEN_SPOTS = [
  [36, 0, -8], [264, 0, 10], [70, 2, 4], [230, 1, -6], [104, 3, 12], [196, 2, -12], [20, 3, 2], [282, 1, -3], [140, 3, -4], [160, 2, 6],
  [52, 1, 14], [248, 3, -14], [88, 0, -2], [212, 0, 3], [120, 1, 9], [180, 1, -9], [10, 2, 6], [290, 2, -6], [130, 0, 0], [170, 0, 0],
];

function defs(id, coreColor, mood) {
  return `<defs>
    <radialGradient id="${id}-glow"><stop offset="0" stop-color="${mood === 'alarm' ? '#ff4a4a' : coreColor}" stop-opacity=".95"/><stop offset=".55" stop-color="${mood === 'alarm' ? '#ff4a4a' : coreColor}" stop-opacity=".25"/><stop offset="1" stop-color="${coreColor}" stop-opacity="0"/></radialGradient>
    <pattern id="mapPage" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#efe0bd"/><path d="M0 6h12M6 0v12" stroke="#b79a64" stroke-width=".6"/></pattern>
  </defs>`;
}

/**
 * @param {object} o
 * @param {string|null} o.frame
 * @param {string|null} o.core
 * @param {string} o.trim
 * @param {Object<string,string>} o.parts slot -> bookId
 * @param {Object<string,object>} o.books id -> book
 * @param {string[]} [o.missing] slots knocked off (fights)
 * @param {string|null} [o.ghost] next slot to outline
 * @param {string} [o.mood] 'asleep' | 'awake' | 'hmm' | 'alarm' | 'wave' | 'hit'
 * @param {boolean} [o.compact] tiny preview (choice cards)
 * @param {string} [o.id] unique id for gradients
 * @param {string} [o.label] accessible label
 * @param {string|null} [o.arriving] slot that is mid-flight (hidden until it lands)
 * @param {string|null} [o.snapped] slot that just landed (snap animation)
 */
export function renderBot(o) {
  const id = o.id || 'bot';
  const { parts: lay, rods, extras } = layoutFor(o.frame);
  const trim = TRIM_BY_ID[o.trim]?.color || '#E4B64F';
  const coreColor = CORE_BY_ID[o.core]?.color || '#ffd76a';
  const missing = new Set(o.missing || []);
  const built = ALL_PARTS.filter((s) => o.parts[s] && !missing.has(s));
  const power = Math.min(1, built.length / 15);
  const mood = o.mood || 'asleep';
  const out = [];
  out.push(defs(id, coreColor, mood));
  // floor shadow
  out.push(`<ellipse cx="150" cy="${FLOOR - 4}" rx="${o.compact ? 90 : 110}" ry="9" fill="rgba(0,0,0,.35)"/>`);
  // core glow behind everything
  const c = lay.core;
  if (o.parts.core && !missing.has('core')) out.push(`<circle cx="${c.x}" cy="${c.y}" r="${60 + power * 50}" fill="url(#${id}-glow)" opacity="${(0.25 + power * 0.6).toFixed(2)}" class="core-aura"/>`);
  // skeleton
  out.push(`<g class="skeleton">${rods.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="rod"/>`).join('')}${rods.map(([x1, y1, x2, y2]) => `<circle cx="${x1}" cy="${y1}" r="3.6" class="bolt"/><circle cx="${x2}" cy="${y2}" r="3.6" class="bolt"/>`).join('')}</g>`);
  if (extras && o.frame) out.push(extras());
  const headGroup = [];
  const body = [];
  for (const slot of ORDER) {
    const p = lay[slot];
    if (!p) continue;
    const bookId = o.parts[slot];
    const isHead = slot === 'head' || slot === 'lamp' || slot === 'crest' || slot === 'halo' || slot === 'neck';
    const target = isHead ? headGroup : body;
    const tf = `translate(${p.x} ${p.y})${p.r ? ` rotate(${p.r})` : ''}`;
    if (bookId && !missing.has(slot)) {
      const b = o.books[bookId];
      const color = b?.color || '#6b5a45';
      const cls = ['part', o.arriving === slot ? 'arriving' : '', o.snapped === slot ? 'snap-in' : ''].filter(Boolean).join(' ');
      target.push(`<g class="${cls}" data-slot="${slot}" transform="${tf}"><g class="part-inner">${partBody(slot, p, color, trim, shortLabel(b), o.compact, coreColor)}</g></g>`);
    } else if (o.ghost === slot) {
      target.push(`<g class="ghost" data-slot="${slot}" transform="${tf}">${ghostShape(p)}</g>`);
    } else {
      target.push(`<g class="empty-slot" data-slot="${slot}" transform="${tf}"></g>`);
    }
  }
  out.push(`<g class="bot-body">${body.join('')}<g class="bot-head" style="transform-origin:${lay.neck.x}px ${lay.neck.y + lay.neck.h / 2}px">${headGroup.join('')}</g></g>`);
  // fallen parts on the floor (fights)
  if (missing.size) {
    [...missing].forEach((slot, i) => {
      const b = o.books[o.parts[slot]];
      if (!b) return;
      const [fx, dy, rot] = FALLEN_SPOTS[i % FALLEN_SPOTS.length];
      out.push(`<g class="fallen" transform="translate(${fx} ${FLOOR - 7 - dy}) rotate(${rot})">${bookShape({ w: 34, h: 12 }, b.color, trim, '', true)}</g>`);
    });
  }
  const label = o.label || describeBot(o);
  const cls = ['bot', `mood-${mood}`, o.compact ? 'compact' : ''].filter(Boolean).join(' ');
  return `<svg class="${cls}" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="${esc(label)}" focusable="false">${out.join('')}</svg>`;
}

export function describeBot(o) {
  const n = ALL_PARTS.filter((s) => o.parts[s] && !(o.missing || []).includes(s)).length;
  const f = FRAME_BY_ID[o.frame];
  const lost = (o.missing || []).length;
  const base = n === 0 ? 'An empty brass frame on the workbench, waiting for parts.' : `${f ? f.name : 'Stacksmith'} built from ${n} book${n === 1 ? '' : 's'}.`;
  return `${base}${lost ? ` ${lost} part${lost === 1 ? ' is' : 's are'} knocked onto the floor.` : ''}${o.ghost ? ` Next part: ${PART_NAMES[o.ghost] || o.ghost}.` : ''}`;
}

// ------------------------------------------------------------------ previews
const PREVIEW_COLORS = ['#7a2e2e', '#2b3f63', '#16392F', '#6b4a2f', '#4c5a2b', '#5b3a63', '#8a5a1f', '#2f5f5f'];

/** A small frame silhouette for choice cards (same renderer, sample colors). */
export function framePreview(frameId, coreId = null, trim = 'brass') {
  const parts = {};
  const books = {};
  const slots = ['footL', 'footR', 'base', 'legL', 'legR', 'torso', 'core', 'back', 'armL', 'armR', 'handL', 'handR', 'neck', 'head', 'lamp'];
  slots.forEach((s, i) => {
    parts[s] = `pv-${s}`;
    books[`pv-${s}`] = { color: PREVIEW_COLORS[i % PREVIEW_COLORS.length], callNumber: [] };
  });
  return renderBot({ frame: frameId, core: coreId, trim, parts, books, compact: true, mood: 'awake', id: `pv-${frameId}`, label: `${FRAME_BY_ID[frameId]?.name || 'Frame'} preview` });
}

/** Core glyph (inline SVG) for choice cards and chips. */
export function coreGlyph(coreId, size = 48) {
  const c = CORE_BY_ID[coreId];
  const col = c?.color || '#ffd76a';
  const inner = {
    lamp: '<path d="M24 12a9 9 0 00-5 16.5V32h10v-3.5A9 9 0 0024 12z" fill="#261A0C"/><path d="M20 35h8" stroke="#261A0C" stroke-width="2.5"/>',
    clasp: '<rect x="14" y="18" width="20" height="14" rx="2" fill="#261A0C"/><path d="M18 18v-4a6 6 0 0112 0v4" fill="none" stroke="#261A0C" stroke-width="3"/>',
    quill: '<path d="M33 12c-9 2-15 9-17 20l3 1c2-9 7-15 14-21z" fill="#261A0C"/><path d="M16 32l-2 4" stroke="#261A0C" stroke-width="2.5"/>',
    compass: '<circle cx="24" cy="24" r="10" fill="none" stroke="#261A0C" stroke-width="2.5"/><path d="M24 16l3 8-3 8-3-8z" fill="#261A0C"/>',
    hourglass: '<path d="M17 13h14M17 35h14M18 13c0 7 12 7 12 11s-12 4-12 11M30 13c0 7-12 7-12 11s12 4 12 11" fill="none" stroke="#261A0C" stroke-width="2.5"/>',
  }[coreId] || '';
  return `<svg class="glyph" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="21" fill="${col}" stroke="#261A0C" stroke-width="2"/>${inner}</svg>`;
}

const ATTACK_GLYPH = '<path d="M10 38L32 16M28 12l8 8M14 30l4 4" stroke="#FAF1DF" stroke-width="3.5" stroke-linecap="round"/>';
const DEFENSE_GLYPH = '<path d="M24 9l13 5v9c0 8-6 14-13 17-7-3-13-9-13-17v-9z" fill="none" stroke="#FAF1DF" stroke-width="3.2" stroke-linejoin="round"/>';

export function moveGlyph(type, size = 44) {
  const bg = type === 'attack' ? '#9C2B31' : type === 'defense' || type === 'defend' ? '#16392F' : '#E4B64F';
  const inner = type === 'attack' ? ATTACK_GLYPH : type === 'defense' || type === 'defend' ? DEFENSE_GLYPH : '<path d="M26 8L14 27h9l-3 13 14-20h-9z" fill="#261A0C"/>';
  return `<svg class="glyph" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="21" fill="${bg}" stroke="#261A0C" stroke-width="2"/>${inner}</svg>`;
}
