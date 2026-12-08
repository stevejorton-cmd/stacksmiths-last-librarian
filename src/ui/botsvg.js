// Hand-painted Studio Ghibli / Storybook Gouache modular puppet renderer for
// the Stacksmith automaton. All 10 frames assemble piece-by-piece across 27
// snappable slots from transparent painted WebP cutouts mounted on an
// articulated multi-bone SVG rig — ready for multi-limb idle & combat motion,
// real part detachment on hits, visible equipped gear, and live tracking eyes.

import { FRAME_BY_ID, CORE_BY_ID, TRIM_BY_ID } from '../data/automaton.js';
import { ALL_PARTS, PART_NAMES } from '../logic/build.js';
import { parseCallNumber, isDewey } from '../logic/callnumber.js';
import { esc } from './html.js';
import { sprite, spineSpriteFor } from './sprites.js';

const VB_W = 320;
const VB_H = 350;
const FLOOR = 332;
const INK = '#241a11';

export function shortLabel(book) {
  if (!book) return '';
  const lines = parseCallNumber(book.callNumber);
  if (isDewey(lines[0])) return lines[0];
  return lines[lines.length - 1] || lines[0] || '';
}

function img(name, x, y, w, h, extra = '') {
  return `<image href="${sprite(name)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet" ${extra}/>`;
}

// ---------- Per-frame articulated layouts (10 truly distinct silhouettes) ----------
// Every layout defines exact joint pivots (for full multi-limb CSS & WAAPI
// animations), antique-brass skeleton rods (visible before parts snap on),
// and painted sprite placement specs for every slot.
function baseLayout() {
  return {
    pivots: {
      head: [160, 122],
      armL: [110, 146],
      armR: [206, 146],
      legL: [134, 240],
      legR: [186, 240],
      wingL: [122, 152],
      wingR: [198, 152],
      gearL: [72, 206],
      gearR: [248, 204],
    },
    rods: [
      [160, 124, 160, 246],
      [108, 146, 210, 146],
      [108, 146, 74, 204],
      [210, 146, 246, 204],
      [134, 244, 130, 322],
      [186, 244, 190, 322],
    ],
    parts: {
      footL:   { x: 126, y: 318, w: 66,  h: 34,  sp: 'bot-base' },
      footR:   { x: 192, y: 318, w: 66,  h: 34,  sp: 'bot-base', flip: true },
      base:    { x: 160, y: 254, w: 116, h: 48,  sp: 'bot-base' },
      legL:    { x: 132, y: 280, w: 50,  h: 96,  sp: 'bot-leg', flip: true },
      legR:    { x: 186, y: 280, w: 50,  h: 96,  sp: 'bot-leg' },
      kneeL:   { x: 130, y: 274, w: 26,  h: 26,  sp: 'core-lamp' },
      kneeR:   { x: 188, y: 274, w: 26,  h: 26,  sp: 'core-lamp' },
      torso:   { x: 160, y: 184, w: 122, h: 138, sp: 'bot-torso' },
      chest:   { x: 160, y: 152, w: 68,  h: 22,  sp: 'chest-plate' },
      core:    { x: 160, y: 186, w: 56,  h: 56,  sp: 'core' },
      back:    { x: 160, y: 170, w: 120, h: 120, sp: 'bot-scarf' },
      armL:    { x: 92,  y: 176, w: 86,  h: 82,  sp: 'bot-arm', flip: true },
      armR:    { x: 226, y: 176, w: 86,  h: 82,  sp: 'bot-arm' },
      padL:    { x: 108, y: 144, w: 52,  h: 28,  r: -22, sp: 'bot-base' },
      padR:    { x: 210, y: 144, w: 52,  h: 28,  r: 22,  sp: 'bot-base', flip: true },
      handL:   { x: 74,  y: 204, w: 28,  h: 28,  sp: 'hand-cuff' },
      handR:   { x: 244, y: 204, w: 28,  h: 28,  sp: 'hand-cuff' },
      neck:    { x: 160, y: 126, w: 94,  h: 90,  sp: 'bot-scarf' },
      head:    { x: 160, y: 82,  w: 114, h: 102, sp: 'bot-head' },
      lamp:    { x: 160, y: 82,  w: 114, h: 102, sp: 'lamp-eyes' },
      wingL:   { x: 86,  y: 138, w: 80,  h: 72,  r: -10, sp: 'part-wing', flip: true },
      wingR:   { x: 234, y: 138, w: 80,  h: 72,  r: 10,  sp: 'part-wing' },
      ribbonL: { x: 116, y: 258, w: 46,  h: 62,  r: 12,  sp: 'bot-scarf', flip: true },
      ribbonR: { x: 204, y: 258, w: 46,  h: 62,  r: -12, sp: 'bot-scarf' },
      tail:    { x: 218, y: 236, w: 72,  h: 72,  r: -24, sp: 'bot-scarf' },
      crest:   { x: 160, y: 46,  w: 84,  h: 64,  sp: 'part-horns' },
      halo:    { x: 160, y: 20,  w: 78,  h: 34,  sp: 'part-halo' },
    },
    frameAccents: null,
  };
}

function patch(base, overrides = {}) {
  const parts = { ...base.parts };
  for (const [k, v] of Object.entries(overrides.parts || {})) parts[k] = { ...parts[k], ...v };
  return {
    pivots: { ...base.pivots, ...(overrides.pivots || {}) },
    rods: overrides.rods || base.rods,
    parts,
    frameAccents: overrides.frameAccents || null,
  };
}

function layoutFor(frameId) {
  const B = baseLayout();
  switch (frameId) {
    case 'atlas-glider':
      return patch(B, {
        parts: {
          torso: { w: 112, h: 130, y: 186 },
          back:  { x: 160, y: 136, w: 280, h: 124, sp: 'glider-wings' },
          wingL: { x: 52,  y: 118, w: 150, h: 134, r: -14 },
          wingR: { x: 268, y: 118, w: 150, h: 134, r: 14 },
          head:  { y: 80,  w: 108, h: 96 },
          lamp:  { y: 80,  w: 108, h: 96 },
        },
      });
    case 'dictionary-golem':
      return patch(B, {
        pivots: { armL: [94, 142], armR: [226, 142], gearL: [56, 206], gearR: [264, 204], legL: [126, 246], legR: [194, 246] },
        rods: [
          [160, 120, 160, 250], [92, 142, 228, 142], [92, 142, 58, 204], [228, 142, 262, 204],
          [126, 248, 122, 322], [194, 248, 198, 322],
        ],
        parts: {
          torso: { x: 160, y: 186, w: 156, h: 150 },
          base:  { x: 160, y: 256, w: 146, h: 56 },
          chest: { x: 160, y: 148, w: 78,  h: 24 },
          padL:  { x: 96,  y: 134, w: 72,  h: 38, r: -18 },
          padR:  { x: 224, y: 134, w: 72,  h: 38, r: 18 },
          armL:  { x: 76,  y: 176, w: 96,  h: 90 },
          armR:  { x: 244, y: 176, w: 96,  h: 90 },
          handL: { x: 56,  y: 206 },
          handR: { x: 264, y: 206 },
          legL:  { x: 124, y: 282, w: 58,  h: 98 },
          legR:  { x: 196, y: 282, w: 58,  h: 98 },
          footL: { x: 118, y: 318, w: 78,  h: 38 },
          footR: { x: 202, y: 318, w: 78,  h: 38 },
          head:  { y: 84,  w: 102, h: 92 },
          lamp:  { y: 84,  w: 102, h: 92 },
        },
      });
    case 'bookworm-runner':
      return patch(B, {
        pivots: { head: [222, 188], armL: [110, 232], armR: [204, 232], legL: [108, 248], legR: [194, 248], wingL: [130, 178], wingR: [188, 178], gearL: [92, 198], gearR: [226, 224] },
        rods: [
          [94, 218, 216, 218], [108, 224, 96, 320], [142, 224, 136, 320], [186, 224, 194, 320], [210, 224, 224, 320], [212, 214, 244, 176],
        ],
        parts: {
          torso:   { x: 152, y: 214, w: 170, h: 116, r: -6, sp: 'part-accordion' },
          base:    { x: 152, y: 256, w: 144, h: 52 },
          chest:   { x: 154, y: 184, w: 62,  h: 20 },
          core:    { x: 152, y: 214, w: 52,  h: 52 },
          back:    { x: 76,  y: 196, w: 86,  h: 86, r: 52, sp: 'bot-scarf', flip: true },
          tail:    { x: 64,  y: 194, w: 96,  h: 96, r: 58, sp: 'bot-scarf', flip: true },
          head:    { x: 246, y: 162, w: 96,  h: 86 },
          lamp:    { x: 246, y: 162, w: 96,  h: 86 },
          neck:    { x: 214, y: 186, w: 66,  h: 64, r: -28 },
          legL:    { x: 108, y: 280, w: 46,  h: 92, r: 12 },
          legR:    { x: 204, y: 280, w: 46,  h: 92, r: -14 },
          armL:    { x: 136, y: 274, w: 44,  h: 86, r: 6,  sp: 'bot-leg', flip: true },
          armR:    { x: 176, y: 274, w: 44,  h: 86, r: -6, sp: 'bot-leg' },
          footL:   { x: 104, y: 318, w: 64,  h: 32 },
          footR:   { x: 208, y: 318, w: 64,  h: 32 },
          handL:   { x: 112, y: 236 },
          handR:   { x: 196, y: 236 },
          wingL:   { x: 124, y: 158, w: 74,  h: 66, r: -22 },
          wingR:   { x: 182, y: 158, w: 74,  h: 66, r: 18 },
          crest:   { x: 246, y: 124, w: 68,  h: 54 },
          halo:    { x: 246, y: 102, w: 68,  h: 32 },
        },
      });
    case 'folio-tortoise':
      return patch(B, {
        pivots: { head: [230, 210], armL: [104, 240], armR: [204, 240], legL: [110, 260], legR: [198, 260], wingL: [120, 174], wingR: [194, 174], gearL: [92, 206], gearR: [226, 228] },
        rods: [
          [94, 238, 214, 238], [106, 244, 102, 320], [198, 244, 202, 320], [212, 234, 250, 200],
        ],
        parts: {
          torso: { x: 152, y: 198, w: 194, h: 158, sp: 'part-shell' },
          base:  { x: 154, y: 264, w: 154, h: 54 },
          chest: { x: 154, y: 170, w: 66,  h: 22 },
          core:  { x: 154, y: 206, w: 54,  h: 54 },
          back:  { x: 154, y: 192, w: 186, h: 150, sp: 'part-shell' },
          head:  { x: 252, y: 194, w: 92,  h: 82 },
          lamp:  { x: 252, y: 194, w: 92,  h: 82 },
          neck:  { x: 218, y: 210, w: 60,  h: 58, r: -20 },
          legL:  { x: 108, y: 286, w: 48,  h: 82 },
          legR:  { x: 198, y: 286, w: 48,  h: 82 },
          armL:  { x: 138, y: 286, w: 44,  h: 78, sp: 'bot-leg', flip: true },
          armR:  { x: 170, y: 286, w: 44,  h: 78, sp: 'bot-leg' },
          footL: { x: 106, y: 318, w: 68,  h: 34 },
          footR: { x: 200, y: 318, w: 68,  h: 34 },
          handL: { x: 108, y: 244 },
          handR: { x: 198, y: 244 },
          wingL: { x: 108, y: 152, w: 74,  h: 66, r: -16 },
          wingR: { x: 198, y: 152, w: 74,  h: 66, r: 16 },
          crest: { x: 252, y: 156, w: 66,  h: 52 },
          halo:  { x: 252, y: 132, w: 66,  h: 32 },
        },
      });
    case 'pocket-reader':
      return patch(B, {
        pivots: { head: [160, 146], armL: [116, 174], armR: [204, 174], gearL: [78, 224], gearR: [242, 222], legL: [138, 250], legR: [182, 250] },
        rods: [
          [160, 144, 160, 252], [116, 174, 204, 174], [116, 174, 80, 224], [204, 174, 240, 224],
          [138, 252, 134, 322], [182, 252, 186, 322],
        ],
        parts: {
          head:  { x: 160, y: 100, w: 132, h: 118 },
          lamp:  { x: 160, y: 100, w: 132, h: 118 },
          neck:  { x: 160, y: 164, w: 120, h: 114, sp: 'bot-scarf' },
          torso: { x: 160, y: 204, w: 110, h: 122 },
          base:  { x: 160, y: 260, w: 108, h: 46 },
          chest: { x: 160, y: 174, w: 62,  h: 20 },
          core:  { x: 160, y: 208, w: 50,  h: 50 },
          armL:  { x: 98,  y: 198, w: 80,  h: 76 },
          armR:  { x: 222, y: 198, w: 80,  h: 76 },
          handL: { x: 78,  y: 224 },
          handR: { x: 242, y: 222 },
          legL:  { x: 136, y: 284, w: 46,  h: 88 },
          legR:  { x: 184, y: 284, w: 46,  h: 88 },
          crest: { x: 160, y: 48,  w: 88,  h: 68 },
          halo:  { x: 160, y: 20,  w: 82,  h: 34 },
        },
      });
    case 'index-spider':
      return patch(B, {
        pivots: { head: [160, 146], armL: [108, 198], armR: [212, 198], legL: [116, 226], legR: [204, 226], gearL: [72, 186], gearR: [248, 186] },
        rods: [
          [160, 146, 160, 220], [116, 200, 62, 232], [62, 232, 54, 322], [134, 222, 102, 252], [102, 252, 98, 322],
          [204, 200, 258, 232], [258, 232, 266, 322], [186, 222, 218, 252], [218, 252, 222, 322],
        ],
        parts: {
          torso: { x: 160, y: 192, w: 124, h: 128, sp: 'part-catalog' },
          base:  { x: 160, y: 248, w: 112, h: 46 },
          chest: { x: 160, y: 162, w: 62,  h: 20 },
          core:  { x: 160, y: 194, w: 50,  h: 50 },
          head:  { x: 160, y: 112, w: 102, h: 92 },
          lamp:  { x: 160, y: 112, w: 102, h: 92 },
          neck:  { x: 160, y: 150, w: 78,  h: 74 },
          armL:  { x: 82,  y: 256, w: 56,  h: 118, r: 28,  sp: 'bot-leg', flip: true },
          armR:  { x: 238, y: 256, w: 56,  h: 118, r: -28, sp: 'bot-leg' },
          legL:  { x: 116, y: 274, w: 50,  h: 106, r: 16,  sp: 'bot-leg', flip: true },
          legR:  { x: 204, y: 274, w: 50,  h: 106, r: -16, sp: 'bot-leg' },
          footL: { x: 76,  y: 318, w: 62,  h: 30 },
          footR: { x: 244, y: 318, w: 62,  h: 30 },
          handL: { x: 102, y: 204 },
          handR: { x: 218, y: 204 },
          crest: { x: 160, y: 70,  w: 80,  h: 62 },
          halo:  { x: 160, y: 44,  w: 76,  h: 32 },
        },
      });
    case 'accordion-serpent':
      return patch(B, {
        pivots: { head: [176, 108], armL: [122, 162], armR: [212, 162], legL: [130, 270], legR: [190, 270], gearL: [84, 210], gearR: [248, 210] },
        rods: [
          [110, 316, 210, 316], [190, 304, 128, 240], [128, 240, 190, 174], [190, 174, 176, 104],
        ],
        parts: {
          footL: { x: 120, y: 316, w: 78,  h: 36 },
          footR: { x: 200, y: 316, w: 78,  h: 36 },
          base:  { x: 160, y: 294, w: 142, h: 54 },
          legL:  { x: 146, y: 252, w: 124, h: 86, r: 22,  sp: 'part-accordion' },
          legR:  { x: 174, y: 210, w: 120, h: 84, r: -18, sp: 'part-accordion', flip: true },
          torso: { x: 160, y: 174, w: 138, h: 98, r: 10,  sp: 'part-accordion' },
          chest: { x: 160, y: 146, w: 62,  h: 20 },
          core:  { x: 164, y: 176, w: 50,  h: 50 },
          neck:  { x: 172, y: 126, w: 86,  h: 82 },
          head:  { x: 176, y: 78,  w: 112, h: 100 },
          lamp:  { x: 176, y: 78,  w: 112, h: 100 },
          armL:  { x: 104, y: 186, w: 80,  h: 76 },
          armR:  { x: 230, y: 186, w: 80,  h: 76 },
          handL: { x: 84,  y: 210 },
          handR: { x: 248, y: 210 },
          crest: { x: 176, y: 40,  w: 82,  h: 64 },
          halo:  { x: 176, y: 18,  w: 78,  h: 32 },
        },
      });
    case 'bookend-beetle':
      return patch(B, {
        pivots: { head: [160, 122], armL: [100, 166], armR: [220, 166], legL: [122, 250], legR: [198, 250], gearL: [62, 220], gearR: [258, 220] },
        rods: [
          [160, 118, 160, 254], [98, 166, 222, 166], [98, 166, 62, 220], [222, 166, 258, 220],
          [122, 254, 118, 322], [198, 254, 202, 322],
        ],
        parts: {
          torso: { x: 160, y: 196, w: 172, h: 142, sp: 'part-shell' },
          back:  { x: 160, y: 50,  w: 122, h: 98,  sp: 'part-horns' },
          crest: { x: 160, y: 46,  w: 130, h: 104, sp: 'part-horns' },
          base:  { x: 160, y: 258, w: 140, h: 54 },
          chest: { x: 160, y: 166, w: 68,  h: 22 },
          core:  { x: 160, y: 198, w: 54,  h: 54 },
          head:  { x: 160, y: 98,  w: 104, h: 94 },
          lamp:  { x: 160, y: 98,  w: 104, h: 94 },
          armL:  { x: 84,  y: 194, w: 86,  h: 82 },
          armR:  { x: 236, y: 194, w: 86,  h: 82 },
          handL: { x: 62,  y: 220 },
          handR: { x: 258, y: 220 },
          legL:  { x: 122, y: 284, w: 52,  h: 92 },
          legR:  { x: 198, y: 284, w: 52,  h: 92 },
          halo:  { x: 160, y: 18,  w: 78,  h: 32 },
        },
      });
    case 'popup-hopper':
      return patch(B, {
        pivots: { head: [160, 114], armL: [112, 140], armR: [208, 140], legL: [130, 224], legR: [190, 224], gearL: [72, 198], gearR: [248, 198] },
        rods: [
          [160, 116, 160, 224], [112, 140, 208, 140], [112, 140, 74, 198], [208, 140, 246, 198],
          [130, 224, 126, 322], [190, 224, 194, 322],
        ],
        parts: {
          torso: { x: 160, y: 170, w: 114, h: 124 },
          base:  { x: 160, y: 228, w: 112, h: 46 },
          chest: { x: 160, y: 142, w: 62,  h: 20 },
          core:  { x: 160, y: 172, w: 52,  h: 52 },
          legL:  { x: 126, y: 274, w: 72,  h: 116, sp: 'part-spring-leg', flip: true },
          legR:  { x: 194, y: 274, w: 72,  h: 116, sp: 'part-spring-leg' },
          footL: { x: 120, y: 318, w: 62,  h: 30 },
          footR: { x: 200, y: 318, w: 62,  h: 30 },
          head:  { x: 160, y: 74,  w: 110, h: 98 },
          lamp:  { x: 160, y: 74,  w: 110, h: 98 },
          armL:  { x: 92,  y: 168, w: 84,  h: 80 },
          armR:  { x: 228, y: 168, w: 84,  h: 80 },
          handL: { x: 72,  y: 198 },
          handR: { x: 248, y: 198 },
        },
      });
    case 'catalog-crane':
      return patch(B, {
        pivots: { head: [164, 108], armL: [108, 174], armR: [212, 174], legL: [134, 256], legR: [186, 256], gearL: [70, 226], gearR: [250, 224] },
        rods: [
          [160, 72, 160, 258], [108, 174, 212, 174], [108, 174, 72, 226], [212, 174, 248, 226],
          [134, 258, 130, 322], [186, 258, 190, 322],
        ],
        parts: {
          torso: { x: 160, y: 204, w: 128, h: 134, sp: 'part-catalog' },
          base:  { x: 160, y: 264, w: 118, h: 48 },
          chest: { x: 160, y: 172, w: 64,  h: 20 },
          core:  { x: 160, y: 204, w: 50,  h: 50 },
          neck:  { x: 160, y: 128, w: 58,  h: 86,  sp: 'crane-neck' },
          head:  { x: 164, y: 66,  w: 102, h: 92 },
          lamp:  { x: 164, y: 66,  w: 102, h: 92 },
          armL:  { x: 90,  y: 200, w: 84,  h: 80 },
          armR:  { x: 230, y: 200, w: 84,  h: 80 },
          handL: { x: 70,  y: 226 },
          handR: { x: 250, y: 224 },
          legL:  { x: 134, y: 288, w: 48,  h: 84 },
          legR:  { x: 186, y: 288, w: 48,  h: 84 },
          crest: { x: 164, y: 32,  w: 72,  h: 54 },
          halo:  { x: 164, y: 14,  w: 70,  h: 28 },
        },
      });
    default:
      return B;
  }
}

const CORE_SPRITE = {
  lamp: 'core-lamp',
  clasp: 'core-clasp',
  quill: 'core-quill',
  compass: 'core-compass',
  hourglass: 'core-hourglass',
};

const TAG_SLOTS = new Set(['base']);
const QUAD_FRAMES = new Set(['index-spider', 'bookworm-runner', 'folio-tortoise']);

function callTag(label, yOff, trim) {
  if (!label) return '';
  const fs = 8.5;
  const tw = Math.max(28, label.length * fs * 0.68 + 8);
  return `<g class="bot-tag" transform="translate(0 ${yOff.toFixed(1)})">
    <rect x="${(-tw / 2).toFixed(1)}" y="-7" width="${tw.toFixed(1)}" height="13.5" rx="2.5" fill="#FAF1DF" stroke="${trim}" stroke-width="1.3"/>
    <text x="0" y="2.8" font-size="${fs}" text-anchor="middle" class="part-label">${esc(label)}</text>
  </g>`;
}

/** Live glowing lamp-eye overlay positioned exactly over bot-head's two golden eyes. */
function liveEyesOverlay(p) {
  const lx = p.w * 0.025;
  const ly = p.h * 0.025;
  const rx = p.w * 0.285;
  const ry = -p.h * 0.015;
  const er = p.w * 0.105;
  return `<g class="bot-live-eyes">
    ${[[lx, ly, er], [rx, ry, er * 0.92]].map(([cx, cy, r]) => `
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.92).toFixed(1)}" class="eye-tint"/>
      <g class="pupil">
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.48).toFixed(1)}" class="eye-light"/>
        <circle cx="${(cx - r * 0.24).toFixed(1)}" cy="${(cy - r * 0.26).toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="#fffef4" opacity=".95"/>
      </g>
      <ellipse class="eye-lid" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(r * 1.15).toFixed(1)}" ry="${(r * 1.12).toFixed(1)}" fill="#b6893a" stroke="${INK}" stroke-width="1.3" style="transform-origin:${cx.toFixed(1)}px ${(cy - r).toFixed(1)}px"/>
    `).join('')}
  </g>`;
}

function partContent(slot, p, o, trim, label) {
  const sp = p.sp;
  if (sp === 'lamp-eyes') return liveEyesOverlay(p);
  if (sp === 'core') {
    const cname = CORE_SPRITE[o.core] || 'core-lamp';
    const spinCls = o.core === 'compass' ? 'core-spin' : '';
    return `<g class="${spinCls}">${img(cname, -p.w / 2, -p.h / 2, p.w, p.h)}</g>`;
  }
  if (sp === 'glider-wings') {
    const ww = p.w * 0.48;
    const wh = p.h;
    return `<g class="bot-wing-l" style="transform-origin:-20px 10px" transform="translate(-44 0) scale(-1 1)">${img('part-wing', -ww / 2, -wh / 2, ww, wh)}</g>
      <g class="bot-wing-r" style="transform-origin:20px 10px" transform="translate(44 0)">${img('part-wing', -ww / 2, -wh / 2, ww, wh)}</g>`;
  }
  if (sp === 'crane-neck') {
    // Coiled brass gooseneck crafted from stacked golden rings
    return Array.from({ length: 6 }, (_, i) => {
      const cy = -p.h / 2 + 8 + i * ((p.h - 16) / 5);
      return `<rect x="-15" y="${(cy - 6).toFixed(1)}" width="30" height="12" rx="6" fill="${i % 2 ? '#e4b64f' : '#b88530'}" stroke="${INK}" stroke-width="1.6"/>`;
    }).join('');
  }
  if (sp === 'chest-plate') {
    // Sleek gilded brass collar-crest bar crowned above the torso without hiding book art
    const hw = p.w / 2;
    const hh = p.h / 2;
    return `<path d="M${(-hw).toFixed(1)},${(-hh * 0.35).toFixed(1)} Q0,${(-hh * 1.15).toFixed(1)} ${hw.toFixed(1)},${(-hh * 0.35).toFixed(1)} L${(hw * 0.84).toFixed(1)},${(hh * 0.72).toFixed(1)} Q0,${(hh * 0.25).toFixed(1)} ${(-hw * 0.84).toFixed(1)},${(hh * 0.72).toFixed(1)} Z" fill="${trim}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M${(-hw * 0.64).toFixed(1)},${(-hh * 0.1).toFixed(1)} Q0,${(-hh * 0.62).toFixed(1)} ${(hw * 0.64).toFixed(1)},${(-hh * 0.1).toFixed(1)}" fill="none" stroke="#fff2c2" stroke-width="1.4" opacity=".8" stroke-linecap="round"/>
      <circle cx="${(-hw * 0.62).toFixed(1)}" cy="${(hh * 0.12).toFixed(1)}" r="2.6" fill="#fff2c2" stroke="${INK}" stroke-width="1"/>
      <circle cx="0" cy="${(-hh * 0.12).toFixed(1)}" r="3.4" fill="#9C2B31" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="${(hw * 0.62).toFixed(1)}" cy="${(hh * 0.12).toFixed(1)}" r="2.6" fill="#fff2c2" stroke="${INK}" stroke-width="1"/>`;
  }
  if (sp === 'hand-cuff') {
    if (o.compact && QUAD_FRAMES.has(o.frame)) return '';
    return `<circle r="8.5" fill="${trim}" stroke="${INK}" stroke-width="1.6"/><circle r="3.8" fill="#fff3c4" stroke="${INK}" stroke-width="1.0"/>`;
  }
  const flip = p.flip ? 'transform="scale(-1 1)"' : '';
  const body = `<g ${flip}>${img(sp, -p.w / 2, -p.h / 2, p.w, p.h)}</g>`;
  const tag = !o.compact && TAG_SLOTS.has(slot) && label ? callTag(label, p.h * 0.16, trim) : '';
  return `${body}${tag}`;
}

/** Visible hand-painted equipped weapon prop held by the right articulated arm. */
function rightGearSvg(attackId, anchor, upgraded) {
  if (!attackId || !anchor) return '';
  const [gx, gy] = anchor;
  const glow = upgraded ? `<circle cx="0" cy="-6" r="34" fill="#ffe082" opacity=".36" class="halo-glow"/>` : '';
  const specs = {
    'tome-drop':        { sp: 'gear-hammer',    x: -36, y: -56, w: 84, h: 88, r: 12 },
    'spine-slam':       { sp: 'bot-base',       x: -34, y: -22, w: 72, h: 42, r: -18 },
    'page-storm':       { sp: 'foe-chaos-book1',x: -34, y: -32, w: 74, h: 54, r: -14 },
    'bookmark-whip':    { sp: 'gear-whip',      x: -24, y: -46, w: 76, h: 78, r: 8 },
    'quill-volley':     { sp: 'core-quill',     x: -26, y: -50, w: 68, h: 68, r: 16 },
    'ribbon-lash':      { sp: 'gear-whip',      x: -24, y: -46, w: 76, h: 78, r: -12 },
    'footnote-barrage': { sp: 'gear-footnote',  x: -30, y: -30, w: 60, h: 60, r: 0 },
    'index-strike':     { sp: 'gear-lance',     x: -30, y: -62, w: 78, h: 82, r: 10 },
  };
  const s = specs[attackId];
  if (!s) return '';
  return `<g class="gear gear-right ${upgraded ? 'gear-upgraded' : ''}" transform="translate(${gx} ${gy})">${glow}<g transform="rotate(${s.r})">${img(s.sp, s.x, s.y, s.w, s.h)}</g></g>`;
}

/** Visible hand-painted equipped defense prop held by the left articulated arm. */
function leftGearSvg(defenseId, anchor, upgraded) {
  if (!defenseId || !anchor || defenseId === 'dust-jacket-cloak' || defenseId === 'laminate-coat') return '';
  const [gx, gy] = anchor;
  const glow = upgraded ? `<circle cx="0" cy="0" r="32" fill="#a9f5cc" opacity=".36" class="halo-glow"/>` : '';
  const specs = {
    'book-shield':        { sp: 'gear-shield',     x: -32, y: -38, w: 62, h: 76, r: -8 },
    'bookend-brace':      { sp: 'gear-brace',      x: -32, y: -34, w: 64, h: 68, r: 0 },
    'page-flutter-dodge': { sp: 'part-wing',       x: -38, y: -34, w: 72, h: 64, r: -24 },
    'clasp-lock':         { sp: 'core-clasp',      x: -26, y: -34, w: 52, h: 68, r: 0 },
    'glue-mend':          { sp: 'gear-glue',       x: -24, y: -34, w: 50, h: 68, r: -6 },
    'shelf-wall':         { sp: 'gear-shelf-wall', x: -34, y: -40, w: 68, h: 74, r: -4 },
  };
  const s = specs[defenseId];
  if (!s) return '';
  return `<g class="gear gear-left ${upgraded ? 'gear-upgraded' : ''}" transform="translate(${gx} ${gy})">${glow}<g transform="rotate(${s.r})">${img(s.sp, s.x, s.y, s.w, s.h)}</g></g>`;
}

function backCloakSvg(defenseId, torso, upgraded) {
  if (defenseId !== 'dust-jacket-cloak' || !torso) return '';
  const w = Math.max(176, torso.w * 1.48);
  const h = 192;
  return `<g class="gear gear-cloak ${upgraded ? 'gear-upgraded' : ''}" transform="translate(${torso.x} ${torso.y + 8})">${img('gear-cloak', -w / 2, -h * 0.44, w, h)}</g>`;
}

function laminateSheenSvg(defenseId, torso, upgraded) {
  if (defenseId !== 'laminate-coat' || !torso) return '';
  return `<g class="gear gear-laminate ${upgraded ? 'gear-upgraded' : ''}" opacity=".82">
    <ellipse cx="${torso.x}" cy="${torso.y}" rx="${(torso.w * 0.62).toFixed(1)}" ry="${(torso.h * 0.58).toFixed(1)}" fill="rgba(165,240,255,.14)" stroke="#b9f3ff" stroke-width="${upgraded ? 4.2 : 3}" stroke-dasharray="12 6" class="halo-glow"/>
  </g>`;
}

function ghostShape(p) {
  const rx = (p.w * 0.42).toFixed(1);
  const ry = (p.h * 0.42).toFixed(1);
  const s = (x, y) => `<path d="M${x} ${y - 4.5}L${x + 1.4} ${y - 1.4}L${x + 4.5} ${y}L${x + 1.4} ${y + 1.4}L${x} ${y + 4.5}L${x - 1.4} ${y + 1.4}L${x - 4.5} ${y}L${x - 1.4} ${y - 1.4}Z" fill="#ffe699"/>`;
  return `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" class="ghost-line"/>
    <g class="ghost-stars" opacity=".88">${s(0, -p.h * 0.42)}${s(p.w * 0.42, 0)}${s(0, p.h * 0.42)}${s(-p.w * 0.42, 0)}</g>`;
}

/** Illuminated antique-gold conjuration sigil that awakens beneath the guardian on the alcove rug. */
function conjureSigilSvg(id, builtCount, compact, mood) {
  if (!builtCount) {
    // Round 1 before Reveal: completely quiet, ordinary alcove — just 3 whisper-soft moonlight dust motes
    return `<g class="alcove-dust" opacity=".42">
      <circle cx="118" cy="242" r="1.8" fill="#ffeab3"/>
      <circle cx="204" cy="216" r="1.4" fill="#ffeab3"/>
      <circle cx="164" cy="268" r="1.6" fill="#fff4cf"/>
    </g>`;
  }
  const rx = compact ? 92 : 114;
  const ry = compact ? 13 : 16;
  const col = mood === 'alarm' ? '#ff6b6b' : '#f2c85b';
  const starPts = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const x1 = (160 + Math.cos(a) * rx * 0.62).toFixed(1);
    const y1 = (FLOOR - 2 + Math.sin(a) * ry * 0.62).toFixed(1);
    const x2 = (160 + Math.cos(a) * rx * 0.94).toFixed(1);
    const y2 = (FLOOR - 2 + Math.sin(a) * ry * 0.94).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="1.3" opacity=".72"/>`;
  }).join('');
  return `<g class="conjure-sigil">
    <ellipse cx="160" cy="${FLOOR - 2}" rx="${(rx * 1.16).toFixed(1)}" ry="${(ry * 1.35).toFixed(1)}" fill="url(#${id}-sigil)" opacity="${compact ? '.42' : '.72'}"/>
    <ellipse class="bot-shadow" cx="160" cy="${FLOOR - 2}" rx="${(rx * 0.88).toFixed(1)}" ry="${(ry * 0.68).toFixed(1)}" fill="rgba(12,7,3,.44)"/>
    ${compact ? '' : `<ellipse class="conjure-ring" cx="160" cy="${FLOOR - 2}" rx="${rx}" ry="${ry}" fill="none" stroke="${col}" stroke-width="1.8" stroke-dasharray="10 6" opacity=".78"/>
      <ellipse cx="160" cy="${FLOOR - 2}" rx="${(rx * 0.72).toFixed(1)}" ry="${(ry * 0.72).toFixed(1)}" fill="none" stroke="#fff3c4" stroke-width="1" opacity=".55"/>
      ${starPts}`}
  </g>`;
}

/** Gentle golden stardust ribbons & sparkles binding floating books while the guardian is still taking shape. */
function conjureRibbonsSvg(lay, o, missing, built) {
  if (!built.length || o.compact) return '';
  const has = (s) => Boolean(o.parts[s] && !missing.has(s));
  const spark = (x, y, r, cls = '') => `<path class="conjure-mote ${cls}" d="M${x} ${y - r}L${x + r * 0.32} ${y - r * 0.32}L${x + r} ${y}L${x + r * 0.32} ${y + r * 0.32}L${x} ${y + r}L${x - r * 0.32} ${y + r * 0.32}L${x - r} ${y}L${x - r * 0.32} ${y - r * 0.32}Z" fill="#ffe89e"/>`;
  const ribbons = [];
  if (built.length < 13) {
    // Graceful golden magic wisps lifting from the rug sigil through the hovering books (never mechanical sticks)
    const anchors = built.slice(0, 6).map((s) => lay[s]).filter(Boolean);
    const topY = Math.min(...anchors.map((p) => p.y), lay.base.y) - 18;
    ribbons.push(`<path class="conjure-wisp" d="M98 ${FLOOR - 4} Q78 ${(FLOOR + topY) / 2} 138 ${topY + 12} T160 ${topY - 12}" fill="none" stroke="#f2c85b" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="6 7" opacity=".62"/>`);
    ribbons.push(`<path class="conjure-wisp wisp-b" d="M222 ${FLOOR - 4} Q242 ${(FLOOR + topY) / 2} 182 ${topY + 16} T160 ${topY - 6}" fill="none" stroke="#fff0b8" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="4 8" opacity=".56"/>`);
    if (has('base') && has('footL')) {
      ribbons.push(`<path d="M${lay.footL.x} ${lay.footL.y - 6} Q${(lay.footL.x + lay.base.x) / 2 - 12} ${(lay.footL.y + lay.base.y) / 2} ${lay.base.x - 16} ${lay.base.y + 8}" fill="none" stroke="#ffd873" stroke-width="2" stroke-dasharray="3 5" opacity=".7"/>`);
    }
    if (has('base') && has('footR')) {
      ribbons.push(`<path d="M${lay.footR.x} ${lay.footR.y - 6} Q${(lay.footR.x + lay.base.x) / 2 + 12} ${(lay.footR.y + lay.base.y) / 2} ${lay.base.x + 16} ${lay.base.y + 8}" fill="none" stroke="#ffd873" stroke-width="2" stroke-dasharray="3 5" opacity=".7"/>`);
    }
  }
  const motes = [
    spark(84, 286, 4.5, 'm1'),
    spark(236, 278, 4, 'm2'),
    spark(106, 212, 3.5, 'm3'),
    spark(218, 198, 4.5, 'm1'),
    spark(156, 298, 3.2, 'm2'),
  ].join('');
  return `<g class="conjure-threads">${ribbons.join('')}${motes}</g>`;
}

function renderSlot(slot, lay, o, trim, missing) {
  const p = lay[slot];
  if (!p) return '';
  const bookId = o.parts[slot];
  const tf = `translate(${p.x} ${p.y})${p.r ? ` rotate(${p.r})` : ''}`;
  if (bookId && !missing.has(slot)) {
    const b = o.books[bookId];
    const cls = ['part', o.arriving === slot ? 'arriving' : '', o.snapped === slot ? 'snap-in' : ''].filter(Boolean).join(' ');
    return `<g class="${cls}" data-slot="${slot}" transform="${tf}"><g class="part-inner">${partContent(slot, p, o, trim, shortLabel(b))}</g></g>`;
  }
  if (o.ghost === slot) return `<g class="ghost" data-slot="${slot}" transform="${tf}">${ghostShape(p)}</g>`;
  return `<g class="empty-slot" data-slot="${slot}" transform="${tf}"></g>`;
}

const FALLEN_SPOTS = [
  [36, 0, -14], [284, 0, 14], [70, 4, 8], [250, 3, -9], [106, 5, 16], [214, 4, -15], [24, 6, 5], [296, 4, -6], [142, 6, -7], [178, 5, 9],
  [54, 4, 18], [266, 6, -17], [90, 2, -5], [230, 2, 6], [124, 3, 12], [196, 3, -12], [18, 5, 9], [302, 5, -9], [148, 2, 0], [172, 2, 0],
];

function defs(id, coreColor, mood) {
  const glowCol = mood === 'alarm' ? '#ff4a4a' : coreColor;
  const sigilCol = mood === 'alarm' ? '#ff5a5a' : '#f4ca5c';
  return `<defs>
    <radialGradient id="${id}-glow"><stop offset="0" stop-color="${glowCol}" stop-opacity=".95"/><stop offset=".48" stop-color="${glowCol}" stop-opacity=".32"/><stop offset="1" stop-color="${glowCol}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-sigil"><stop offset="0" stop-color="#fff4c4" stop-opacity=".85"/><stop offset=".48" stop-color="${sigilCol}" stop-opacity=".42"/><stop offset="1" stop-color="${sigilCol}" stop-opacity="0"/></radialGradient>
  </defs>`;
}

export function renderBot(o) {
  const id = o.id || 'bot';
  const { parts: lay, pivots } = layoutFor(o.frame);
  const trim = TRIM_BY_ID[o.trim]?.color || '#E4B64F';
  const coreColor = CORE_BY_ID[o.core]?.color || '#ffd76a';
  const missing = new Set(o.missing || []);
  const built = ALL_PARTS.filter((s) => o.parts[s] && !missing.has(s));
  const power = Math.min(1, built.length / 15);
  const mood = o.mood || 'asleep';
  const atk = o.attacks?.[0] || null;
  const def = o.defenses?.[0] || null;
  const up = o.upgrade || null;
  const slot = (s) => renderSlot(s, lay, o, trim, missing);

  const conjureThreads = conjureRibbonsSvg(lay, o, missing, built);

  const hasPart = (s) => Boolean(o.parts[s] && !missing.has(s));
  const hasHead = hasPart('head');
  const hasArmL = hasPart('armL');
  const hasArmR = hasPart('armR');
  const hasLegL = hasPart('legL');
  const hasLegR = hasPart('legR');

  const backLayer = `
    <g class="bot-back-layer">
      ${o.parts.torso && !missing.has('torso') ? backCloakSvg(def, lay.torso, up && up === def) : ''}
      <g class="bot-wing-l" style="transform-origin:${pivots.wingL[0]}px ${pivots.wingL[1]}px">${slot('wingL')}</g>
      <g class="bot-wing-r" style="transform-origin:${pivots.wingR[0]}px ${pivots.wingR[1]}px">${slot('wingR')}</g>
      ${o.frame === 'bookend-beetle' && !hasHead ? '' : slot('back')}
      <g class="bot-tail" style="transform-origin:${lay.tail.x - 12}px ${lay.tail.y}px">${slot('tail')}</g>
      <g class="bot-ribbon-l" style="transform-origin:${lay.ribbonL.x}px ${lay.ribbonL.y - 18}px">${slot('ribbonL')}</g>
      <g class="bot-ribbon-r" style="transform-origin:${lay.ribbonR.x}px ${lay.ribbonR.y - 18}px">${slot('ribbonR')}</g>
    </g>`;

  const legsLayer = `
    <g class="bot-legs-layer">
      <g class="bot-leg-l" style="transform-origin:${pivots.legL[0]}px ${pivots.legL[1]}px">${slot('footL')}${slot('legL')}${hasLegL ? slot('kneeL') : ''}</g>
      <g class="bot-leg-r" style="transform-origin:${pivots.legR[0]}px ${pivots.legR[1]}px">${slot('footR')}${slot('legR')}${hasLegR ? slot('kneeR') : ''}</g>
    </g>`;

  const armL = `
    <g class="bot-arm-l" style="transform-origin:${pivots.armL[0]}px ${pivots.armL[1]}px">
      ${slot('armL')}${slot('padL')}${hasArmL ? slot('handL') : ''}
      ${hasArmL && hasPart('handL') && !o.compact ? leftGearSvg(def, pivots.gearL, up && up === def) : ''}
    </g>`;

  const torsoLayer = `
    <g class="bot-torso-layer">
      ${slot('base')}${slot('torso')}${slot('chest')}${slot('core')}
      ${o.parts.torso && !missing.has('torso') ? laminateSheenSvg(def, lay.torso, up && up === def) : ''}
    </g>`;

  const headLayer = `
    <g class="bot-head" style="transform-origin:${pivots.head[0]}px ${pivots.head[1]}px">
      ${hasHead ? slot('halo') : ''}${hasHead ? slot('crest') : ''}${slot('neck')}${slot('head')}${hasHead ? slot('lamp') : ''}
    </g>`;

  const armR = `
    <g class="bot-arm-r" style="transform-origin:${pivots.armR[0]}px ${pivots.armR[1]}px">
      ${slot('armR')}${slot('padR')}${hasArmR ? slot('handR') : ''}
      ${hasArmR && hasPart('handR') && !o.compact ? rightGearSvg(atk, pivots.gearR, up && up === atk) : ''}
    </g>`;

  const c = lay.core;
  const aura = o.parts.core && !missing.has('core')
    ? `<circle cx="${c.x}" cy="${c.y}" r="${(68 + power * 54).toFixed(1)}" fill="url(#${id}-glow)" opacity="${(0.32 + power * 0.56).toFixed(2)}" class="core-aura"/>`
    : built.length > 0 && !o.compact
      ? `<circle cx="160" cy="${lay.base.y - 8}" r="74" fill="url(#${id}-glow)" opacity=".34" class="core-aura"/>`
      : '';

  const fallen = missing.size
    ? `<g class="bot-fallen-layer">${[...missing].map((s, i) => {
      const b = o.books[o.parts[s]];
      if (!b) return '';
      const [fx, dy, rot] = FALLEN_SPOTS[i % FALLEN_SPOTS.length];
      return `<g class="fallen" transform="translate(${fx} ${FLOOR - 10 - dy}) rotate(${90 + rot})"><image href="${spineSpriteFor(b)}" x="-9" y="-22" width="18" height="44" preserveAspectRatio="none"/></g>`;
    }).join('')}</g>`
    : '';

  const label = o.label || describeBot(o);
  const frameCls = o.frame ? `frame-${o.frame}` : 'frame-generic';
  const cls = ['bot', frameCls, `mood-${mood}`, o.compact ? 'compact' : '', built.length ? 'conjuring' : 'dormant'].filter(Boolean).join(' ');
  return `<svg class="${cls}" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="${esc(label)}" focusable="false">
    ${defs(id, coreColor, mood)}
    ${conjureSigilSvg(id, built.length, o.compact, mood)}
    <g class="bot-root">
      ${aura}
      <g class="bot-body-rig">
        ${conjureThreads}
        ${backLayer}
        ${legsLayer}
        ${armL}
        ${torsoLayer}
        ${headLayer}
        ${armR}
      </g>
    </g>
    ${fallen}
  </svg>`;
}

export function describeBot(o) {
  const n = ALL_PARTS.filter((s) => o.parts[s] && !(o.missing || []).includes(s)).length;
  const f = FRAME_BY_ID[o.frame];
  const lost = (o.missing || []).length;
  const base = n === 0 ? 'A quiet reading alcove with a round emerald rug.' : `${f ? f.name : 'Stacksmith'} conjured from ${n} book${n === 1 ? '' : 's'}.`;
  return `${base}${lost ? ` ${lost} part${lost === 1 ? ' is' : 's are'} knocked onto the floor.` : ''}${o.ghost ? ` Next part: ${PART_NAMES[o.ghost] || o.ghost}.` : ''}`;
}

// ------------------------------------------------------------------ previews
const PREVIEW_COLORS = ['#7a2e2e', '#2b3f63', '#16392F', '#6b4a2f', '#4c5a2b', '#5b3a63', '#8a5a1f', '#2f5f5f'];

export function framePreview(frameId, coreId = null, trim = 'brass') {
  const parts = {};
  const books = {};
  const slots = ['footL', 'footR', 'base', 'legL', 'legR', 'torso', 'core', 'back', 'armL', 'armR', 'handL', 'handR', 'neck', 'head', 'lamp'];
  slots.forEach((s, i) => {
    parts[s] = `pv-${s}`;
    books[`pv-${s}`] = { id: `pv-${s}`, color: PREVIEW_COLORS[i % PREVIEW_COLORS.length], callNumber: [] };
  });
  return renderBot({ frame: frameId, core: coreId, trim, parts, books, compact: true, mood: 'awake', id: `pv-${frameId}`, label: `${FRAME_BY_ID[frameId]?.name || 'Frame'} preview` });
}

/** Painted gouache core glyph for choice cards and Ready screen badges. */
export function coreGlyph(coreId, size = 48) {
  const sp = CORE_SPRITE[coreId] || 'core-lamp';
  return `<img class="glyph glyph-img" src="${sprite(sp)}" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false">`;
}

const ATTACK_GLYPH = '<path d="M10 38L32 16M28 12l8 8M14 30l4 4" stroke="#FAF1DF" stroke-width="3.5" stroke-linecap="round"/>';
const DEFENSE_GLYPH = '<path d="M24 9l13 5v9c0 8-6 14-13 17-7-3-13-9-13-17v-9z" fill="none" stroke="#FAF1DF" stroke-width="3.2" stroke-linejoin="round"/>';

export function moveGlyph(type, size = 44) {
  const bg = type === 'attack' ? '#9C2B31' : type === 'defense' || type === 'defend' ? '#16392F' : '#E4B64F';
  const inner = type === 'attack' ? ATTACK_GLYPH : type === 'defense' || type === 'defend' ? DEFENSE_GLYPH : '<path d="M26 8L14 27h9l-3 13 14-20h-9z" fill="#261A0C"/>';
  return `<svg class="glyph" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="21" fill="${bg}" stroke="#261A0C" stroke-width="2"/>${inner}</svg>`;
}
