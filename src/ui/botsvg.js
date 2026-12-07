// Handcrafted 2.5D storybook Stacksmith puppet renderer.
// Every part uses the real color and call number of the book the student
// shelved, drawn with 3/4 leather spine shading, cream page-block edges,
// brass hinges/corner clasps, articulated limb pivots, custom glowing cores,
// and visible equipped library gear. Pure string output (no DOM).

import { CORE_BY_ID, TRIM_BY_ID, FRAME_BY_ID } from '../data/automaton.js';
import { PART_NAMES, ALL_PARTS } from '../logic/build.js';
import { parseCallNumber } from '../logic/callnumber.js';
import { esc } from './html.js';

const VB_W = 320;
const VB_H = 350;
const FLOOR = 332;
const INK = '#1f160d';
const PAGE = '#f4e6c9';
const PAGE_LINE = '#cab58c';

// ------------------------------------------------------------------ layouts
// Centered around x = 160 in a 320x350 canvas so wings, shields, whips, and
// hopping animations have generous room without clipping.
const GENERIC = {
  back: { x: 160, y: 190, w: 98, h: 96, shape: 'plate' },
  footL: { x: 126, y: 316, w: 56, h: 24, shape: 'tomeFoot' },
  footR: { x: 194, y: 316, w: 56, h: 24, shape: 'tomeFoot' },
  legL: { x: 132, y: 274, w: 26, h: 56 },
  legR: { x: 188, y: 274, w: 26, h: 56 },
  kneeL: { x: 132, y: 270, w: 34, h: 15 },
  kneeR: { x: 188, y: 270, w: 34, h: 15 },
  base: { x: 160, y: 240, w: 86, h: 20 },
  ribbonL: { x: 120, y: 256, w: 10, h: 46, r: 10, shape: 'ribbon' },
  ribbonR: { x: 200, y: 256, w: 10, h: 46, r: -10, shape: 'ribbon' },
  tail: { x: 222, y: 264, w: 58, h: 14, r: 26 },
  torso: { x: 160, y: 186, w: 88, h: 86, shape: 'stack' },
  chest: { x: 160, y: 218, w: 66, h: 18 },
  core: { x: 160, y: 182, w: 34, h: 34, shape: 'core' },
  wingL: { x: 82, y: 154, w: 84, h: 60, r: -16, shape: 'wing' },
  wingR: { x: 238, y: 154, w: 84, h: 60, r: 16, shape: 'wing', flip: true },
  armL: { x: 102, y: 190, w: 22, h: 60, r: 12 },
  armR: { x: 218, y: 190, w: 22, h: 60, r: -12 },
  handL: { x: 92, y: 232, w: 28, h: 22, shape: 'hand', side: -1 },
  handR: { x: 228, y: 232, w: 28, h: 22, shape: 'hand', side: 1 },
  padL: { x: 112, y: 150, w: 40, h: 18, r: -16 },
  padR: { x: 208, y: 150, w: 40, h: 18, r: 16 },
  neck: { x: 160, y: 136, w: 24, h: 18, shape: 'gooseneck' },
  head: { x: 160, y: 104, w: 72, h: 48, shape: 'lampHead' },
};

const GENERIC_RODS = [
  [160, 240, 132, 274], [132, 274, 126, 314], [160, 240, 188, 274], [188, 274, 194, 314],
  [160, 240, 160, 114], [116, 158, 204, 158], [116, 158, 102, 190], [102, 190, 94, 228],
  [204, 158, 218, 190], [218, 190, 226, 228],
];

function L(over) { return { ...GENERIC, ...over }; }

const FRAMES_LAYOUT = {
  'atlas-glider': {
    parts: L({
      torso: { x: 160, y: 186, w: 84, h: 82, shape: 'stack' },
      wingL: { x: 74, y: 138, w: 112, h: 74, r: -20, shape: 'wing' },
      wingR: { x: 246, y: 138, w: 112, h: 74, r: 20, shape: 'wing', flip: true },
      legL: { x: 138, y: 274, w: 22, h: 58 }, legR: { x: 182, y: 274, w: 22, h: 58 },
      footL: { x: 130, y: 316, w: 48, h: 22, shape: 'tomeFoot' }, footR: { x: 190, y: 316, w: 48, h: 22, shape: 'tomeFoot' },
      head: { x: 160, y: 102, w: 74, h: 46, shape: 'lampHead', hood: 'aviator' },
    }),
    pivots: { armL: [118, 158], armR: [202, 158], wingL: [118, 158], wingR: [202, 158] },
    extras: (id) => `<g class="extra glider-frame">
      <path d="M118 158 L22 104 Q32 142 42 164 Q54 188 74 202 Z" fill="url(#${id}-map)" stroke="${INK}" stroke-width="1.5" opacity=".88"/>
      <path d="M202 158 L298 104 Q288 142 278 164 Q266 188 246 202 Z" fill="url(#${id}-map)" stroke="${INK}" stroke-width="1.5" opacity=".88"/>
      <path d="M118 158 L22 104 M118 158 L42 164 M118 158 L74 202" class="rod thin"/>
      <path d="M202 158 L298 104 M202 158 L278 164 M202 158 L246 202" class="rod thin"/>
      <circle cx="62" cy="144" r="10" fill="none" stroke="#9d7b42" stroke-width="1" opacity=".7"/>
      <circle cx="258" cy="144" r="10" fill="none" stroke="#9d7b42" stroke-width="1" opacity=".7"/>
    </g>`,
  },
  'dictionary-golem': {
    parts: L({
      torso: { x: 160, y: 188, w: 112, h: 96, shape: 'stack' },
      back: { x: 160, y: 188, w: 126, h: 108, shape: 'plate' },
      core: { x: 160, y: 182, w: 38, h: 38, shape: 'core' },
      footL: { x: 120, y: 312, w: 72, h: 30, shape: 'tomeFoot' },
      footR: { x: 200, y: 312, w: 72, h: 30, shape: 'tomeFoot' },
      legL: { x: 128, y: 268, w: 34, h: 52 }, legR: { x: 192, y: 268, w: 34, h: 52 },
      kneeL: { x: 128, y: 266, w: 42, h: 18 }, kneeR: { x: 192, y: 266, w: 42, h: 18 },
      armL: { x: 86, y: 194, w: 34, h: 72, r: 6 }, armR: { x: 234, y: 194, w: 34, h: 72, r: -6 },
      handL: { x: 80, y: 244, w: 40, h: 30, shape: 'hand', side: -1 },
      handR: { x: 240, y: 244, w: 40, h: 30, shape: 'hand', side: 1 },
      padL: { x: 96, y: 146, w: 54, h: 24, r: -10 }, padR: { x: 224, y: 146, w: 54, h: 24, r: 10 },
      head: { x: 160, y: 112, w: 68, h: 44, shape: 'lampHead', hood: 'heavy' },
      neck: { x: 160, y: 138, w: 30, h: 14, shape: 'gooseneck' },
      chest: { x: 160, y: 222, w: 82, h: 22 }, base: { x: 160, y: 242, w: 100, h: 20 },
    }),
    pivots: { armL: [104, 152], armR: [216, 152] },
    rods: [[160, 242, 128, 268], [128, 268, 120, 312], [160, 242, 192, 268], [192, 268, 200, 312], [160, 242, 160, 118], [100, 150, 220, 150], [100, 150, 86, 194], [86, 194, 80, 240], [220, 150, 234, 194], [234, 194, 240, 240]],
  },
  'bookworm-runner': {
    parts: L({
      back: { x: 148, y: 228, w: 160, h: 64, shape: 'segments' },
      torso: { x: 148, y: 236, w: 132, h: 48, shape: 'segments' },
      core: { x: 148, y: 232, w: 32, h: 32, shape: 'core' },
      base: { x: 76, y: 244, w: 34, h: 44 },
      chest: { x: 148, y: 264, w: 98, h: 14 },
      head: { x: 248, y: 204, w: 64, h: 48, shape: 'lampHead' },
      neck: { x: 218, y: 222, w: 22, h: 18, r: -28, shape: 'gooseneck' },
      legL: { x: 108, y: 282, w: 18, h: 34 }, legR: { x: 188, y: 282, w: 18, h: 34 },
      armL: { x: 134, y: 282, w: 16, h: 34 }, armR: { x: 162, y: 282, w: 16, h: 34 },
      footL: { x: 108, y: 312, w: 36, h: 18, shape: 'tomeFoot' }, footR: { x: 188, y: 312, w: 36, h: 18, shape: 'tomeFoot' },
      handL: { x: 134, y: 312, w: 30, h: 16, shape: 'tomeFoot' }, handR: { x: 162, y: 312, w: 30, h: 16, shape: 'tomeFoot' },
      kneeL: { x: 108, y: 278, w: 26, h: 12 }, kneeR: { x: 188, y: 278, w: 26, h: 12 },
      padL: { x: 118, y: 202, w: 38, h: 14, r: -6 }, padR: { x: 178, y: 202, w: 38, h: 14, r: 6 },
      wingL: { x: 116, y: 178, w: 54, h: 38, r: -8, shape: 'wing' }, wingR: { x: 176, y: 178, w: 54, h: 38, r: 8, shape: 'wing', flip: true },
      tail: { x: 42, y: 234, w: 52, h: 14, r: -16 },
      ribbonL: { x: 92, y: 276, w: 8, h: 32, r: 10, shape: 'ribbon' }, ribbonR: { x: 204, y: 276, w: 8, h: 32, r: -10, shape: 'ribbon' },
    }),
    pivots: { armL: [134, 254], armR: [224, 224], gearL: [112, 212], gearR: [204, 212] },
    rods: [[76, 244, 240, 210], [108, 250, 108, 310], [188, 250, 188, 310], [134, 250, 134, 310], [162, 250, 162, 310]],
  },
  'folio-tortoise': {
    parts: L({
      back: { x: 152, y: 208, w: 172, h: 104, shape: 'dome' },
      torso: { x: 152, y: 248, w: 144, h: 36 },
      core: { x: 152, y: 202, w: 36, h: 36, shape: 'core' },
      base: { x: 152, y: 272, w: 118, h: 16 },
      chest: { x: 152, y: 232, w: 76, h: 16 },
      head: { x: 256, y: 230, w: 60, h: 44, shape: 'lampHead' },
      neck: { x: 226, y: 244, w: 22, h: 16, shape: 'gooseneck' },
      legL: { x: 98, y: 282, w: 28, h: 32 }, legR: { x: 206, y: 282, w: 28, h: 32 },
      armL: { x: 124, y: 286, w: 24, h: 30 }, armR: { x: 180, y: 286, w: 24, h: 30 },
      footL: { x: 94, y: 312, w: 44, h: 20, shape: 'tomeFoot' }, footR: { x: 210, y: 312, w: 44, h: 20, shape: 'tomeFoot' },
      handL: { x: 124, y: 312, w: 36, h: 18, shape: 'tomeFoot' }, handR: { x: 180, y: 312, w: 36, h: 18, shape: 'tomeFoot' },
      kneeL: { x: 98, y: 278, w: 34, h: 12 }, kneeR: { x: 206, y: 278, w: 34, h: 12 },
      padL: { x: 104, y: 174, w: 44, h: 16, r: -24 }, padR: { x: 200, y: 174, w: 44, h: 16, r: 24 },
      wingL: { x: 76, y: 196, w: 58, h: 40, r: -30, shape: 'wing' }, wingR: { x: 224, y: 192, w: 58, h: 40, r: 30, shape: 'wing', flip: true },
      tail: { x: 52, y: 262, w: 44, h: 14, r: -10 },
      ribbonL: { x: 72, y: 252, w: 8, h: 32, r: 14, shape: 'ribbon' }, ribbonR: { x: 236, y: 268, w: 8, h: 30, r: -14, shape: 'ribbon' },
    }),
    pivots: { armL: [124, 260], armR: [180, 260], gearL: [82, 224], gearR: [222, 212] },
    rods: [[98, 262, 94, 310], [206, 262, 210, 310], [124, 262, 124, 310], [180, 262, 180, 310], [152, 248, 248, 234]],
  },
  'pocket-reader': {
    parts: L({
      head: { x: 160, y: 106, w: 102, h: 68, shape: 'lampHead', hood: 'bigLamp' },
      neck: { x: 160, y: 152, w: 22, h: 18, shape: 'gooseneck' },
      torso: { x: 160, y: 206, w: 74, h: 66, shape: 'stack' },
      back: { x: 160, y: 206, w: 84, h: 74, shape: 'plate' },
      core: { x: 160, y: 202, w: 30, h: 30, shape: 'core' },
      base: { x: 160, y: 246, w: 66, h: 18 }, chest: { x: 160, y: 230, w: 52, h: 14 },
      legL: { x: 140, y: 278, w: 22, h: 42 }, legR: { x: 180, y: 278, w: 22, h: 42 },
      kneeL: { x: 140, y: 274, w: 28, h: 12 }, kneeR: { x: 180, y: 274, w: 28, h: 12 },
      footL: { x: 132, y: 314, w: 46, h: 22, shape: 'tomeFoot' }, footR: { x: 188, y: 314, w: 46, h: 22, shape: 'tomeFoot' },
      armL: { x: 112, y: 206, w: 20, h: 46, r: 16 }, armR: { x: 208, y: 206, w: 20, h: 46, r: -16 },
      handL: { x: 100, y: 238, w: 26, h: 20, shape: 'hand', side: -1 },
      handR: { x: 220, y: 238, w: 26, h: 20, shape: 'hand', side: 1 },
      padL: { x: 122, y: 174, w: 34, h: 14, r: -16 }, padR: { x: 198, y: 174, w: 34, h: 14, r: 16 },
      wingL: { x: 96, y: 172, w: 62, h: 44, r: -18, shape: 'wing' }, wingR: { x: 224, y: 172, w: 62, h: 44, r: 18, shape: 'wing', flip: true },
      ribbonL: { x: 130, y: 264, w: 8, h: 34, r: 10, shape: 'ribbon' }, ribbonR: { x: 190, y: 264, w: 8, h: 34, r: -10, shape: 'ribbon' },
      tail: { x: 210, y: 260, w: 44, h: 12, r: 28 },
    }),
    pivots: { armL: [122, 180], armR: [198, 180] },
    rods: [[160, 246, 140, 278], [140, 278, 132, 312], [160, 246, 180, 278], [180, 278, 188, 312], [160, 246, 160, 118], [122, 180, 198, 180], [122, 180, 112, 206], [112, 206, 102, 236], [198, 180, 208, 206], [208, 206, 218, 236]],
    frontExtras: () => `<g class="extra scarf">
      <path d="M138 158 Q160 168 184 158 Q214 146 248 158 Q228 168 242 174 Q206 170 180 166 Z" fill="#a83238" stroke="${INK}" stroke-width="1.6"/>
      <path d="M148 160 L142 198 L152 191 L160 200 L162 162 Z" fill="#c23e45" stroke="${INK}" stroke-width="1.5"/>
    </g>`,
  },
  'index-spider': {
    parts: L({
      torso: { x: 160, y: 224, w: 104, h: 58, shape: 'drawer' },
      back: { x: 160, y: 218, w: 122, h: 72, shape: 'dome' },
      core: { x: 160, y: 218, w: 32, h: 32, shape: 'core' },
      head: { x: 160, y: 164, w: 68, h: 42, shape: 'lampHead', hood: 'goggles' },
      neck: { x: 160, y: 192, w: 22, h: 12, shape: 'gooseneck' },
      base: { x: 160, y: 256, w: 78, h: 14 }, chest: { x: 160, y: 244, w: 66, h: 12 },
      legL: { x: 96, y: 250, w: 16, h: 58, r: 40 }, legR: { x: 224, y: 250, w: 16, h: 58, r: -40 },
      armL: { x: 102, y: 218, w: 16, h: 58, r: 62 }, armR: { x: 218, y: 218, w: 16, h: 58, r: -62 },
      handL: { x: 76, y: 290, w: 16, h: 48, r: 14 }, handR: { x: 244, y: 290, w: 16, h: 48, r: -14 },
      footL: { x: 52, y: 314, w: 32, h: 16, shape: 'tomeFoot' }, footR: { x: 268, y: 314, w: 32, h: 16, shape: 'tomeFoot' },
      kneeL: { x: 78, y: 266, w: 24, h: 12, r: 30 }, kneeR: { x: 242, y: 266, w: 24, h: 12, r: -30 },
      padL: { x: 118, y: 192, w: 34, h: 14, r: -20 }, padR: { x: 202, y: 192, w: 34, h: 14, r: 20 },
      wingL: { x: 108, y: 148, w: 56, h: 38, r: -24, shape: 'wing' }, wingR: { x: 212, y: 148, w: 56, h: 38, r: 24, shape: 'wing', flip: true },
      tail: { x: 160, y: 290, w: 16, h: 40, r: 0 },
      ribbonL: { x: 128, y: 276, w: 8, h: 32, r: 10, shape: 'ribbon' }, ribbonR: { x: 192, y: 276, w: 8, h: 32, r: -10, shape: 'ribbon' },
    }),
    pivots: { armL: [112, 214], armR: [208, 214], gearL: [84, 224], gearR: [236, 224] },
    rods: [[160, 224, 62, 304], [160, 224, 258, 304], [160, 224, 42, 272], [160, 224, 278, 272], [160, 224, 86, 320], [160, 224, 234, 320]],
    extras: () => `<g class="extra spider-legs">
      ${[[160, 224, 40, 274], [160, 224, 280, 274], [160, 224, 84, 322], [160, 224, 236, 322]].map(([a, b, c, d]) =>
        `<path d="M${a} ${b} Q${(a + c) / 2} ${Math.min(b, d) - 36} ${c} ${d}" class="bookmark"/><circle cx="${c}" cy="${d}" r="5" class="tassel"/>`
      ).join('')}
      <path d="M126 196 l6 -14 h14 l4 14 M170 196 l4 -14 h14 l6 14" fill="${PAGE}" stroke="${INK}" stroke-width="1.3"/>
    </g>`,
  },
  'accordion-serpent': {
    parts: L({
      base: { x: 102, y: 310, w: 78, h: 24, r: -4, shape: 'tomeFoot' },
      footL: { x: 166, y: 314, w: 54, h: 18, r: 4, shape: 'tomeFoot' },
      footR: { x: 218, y: 302, w: 48, h: 18, r: -18, shape: 'tomeFoot' },
      legL: { x: 234, y: 270, w: 22, h: 48, r: -28 }, legR: { x: 206, y: 242, w: 22, h: 48, r: 48 },
      torso: { x: 160, y: 220, w: 78, h: 46, r: -8, shape: 'accordion' },
      back: { x: 160, y: 220, w: 92, h: 56, r: -8, shape: 'plate' },
      core: { x: 160, y: 218, w: 30, h: 30, shape: 'core' },
      chest: { x: 124, y: 192, w: 52, h: 18, r: -38 },
      armL: { x: 112, y: 166, w: 20, h: 46, r: 28 }, armR: { x: 132, y: 136, w: 20, h: 42, r: -28 },
      handL: { x: 104, y: 222, w: 26, h: 18, r: -12, shape: 'hand', side: -1 },
      handR: { x: 216, y: 222, w: 26, h: 18, r: 12, shape: 'hand', side: 1 },
      neck: { x: 156, y: 116, w: 20, h: 20, r: 24, shape: 'gooseneck' },
      head: { x: 186, y: 92, w: 72, h: 46, r: -6, shape: 'lampHead' },
      kneeL: { x: 234, y: 262, w: 28, h: 12, r: -28 }, kneeR: { x: 206, y: 238, w: 28, h: 12, r: 48 },
      padL: { x: 140, y: 200, w: 32, h: 14, r: -10 }, padR: { x: 182, y: 196, w: 32, h: 14, r: -10 },
      wingL: { x: 102, y: 108, w: 62, h: 44, r: -20, shape: 'wing' }, wingR: { x: 246, y: 116, w: 62, h: 44, r: 20, shape: 'wing', flip: true },
      tail: { x: 50, y: 302, w: 50, h: 14, r: -20 },
      ribbonL: { x: 92, y: 240, w: 8, h: 32, r: 10, shape: 'ribbon' }, ribbonR: { x: 262, y: 256, w: 8, h: 32, r: -10, shape: 'ribbon' },
    }),
    pivots: { armL: [142, 220], armR: [182, 220] },
    rods: [[64, 308, 166, 314], [166, 314, 234, 270], [234, 270, 206, 242], [206, 242, 160, 220], [160, 220, 104, 222], [160, 220, 216, 222], [160, 220, 124, 192], [124, 192, 112, 166], [112, 166, 132, 136], [132, 136, 156, 116], [156, 116, 186, 94]],
    extras: () => `<g class="extra serpent-pleats">
      <path d="M108 164 l12 -6 -10 -8 12 -6 -10 -8 12 -6" fill="none" stroke="${PAGE}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M108 164 l12 -6 -10 -8 12 -6 -10 -8 12 -6" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    </g>`,
  },
  'bookend-beetle': {
    parts: L({
      back: { x: 160, y: 218, w: 158, h: 86, shape: 'dome' },
      torso: { x: 160, y: 240, w: 134, h: 46, shape: 'stack' },
      core: { x: 160, y: 212, w: 34, h: 34, shape: 'core' },
      base: { x: 160, y: 266, w: 108, h: 16 }, chest: { x: 160, y: 252, w: 76, h: 12 },
      head: { x: 160, y: 162, w: 68, h: 40, shape: 'lampHead', hood: 'heavy' },
      neck: { x: 160, y: 186, w: 24, h: 10, shape: 'gooseneck' },
      legL: { x: 102, y: 282, w: 18, h: 38, r: 24 }, legR: { x: 218, y: 282, w: 18, h: 38, r: -24 },
      armL: { x: 126, y: 286, w: 18, h: 36, r: 8 }, armR: { x: 194, y: 286, w: 18, h: 36, r: -8 },
      handL: { x: 86, y: 266, w: 18, h: 34, r: 48 }, handR: { x: 234, y: 266, w: 18, h: 34, r: -48 },
      footL: { x: 88, y: 314, w: 36, h: 16, shape: 'tomeFoot' }, footR: { x: 232, y: 314, w: 36, h: 16, shape: 'tomeFoot' },
      kneeL: { x: 102, y: 278, w: 24, h: 12, r: 24 }, kneeR: { x: 218, y: 278, w: 24, h: 12, r: -24 },
      padL: { x: 110, y: 194, w: 44, h: 16, r: -22 }, padR: { x: 210, y: 194, w: 44, h: 16, r: 22 },
      crest: { x: 160, y: 122, w: 26, h: 30 },
      wingL: { x: 98, y: 210, w: 68, h: 48, r: -10, shape: 'wing' }, wingR: { x: 222, y: 210, w: 68, h: 48, r: 10, shape: 'wing', flip: true },
      tail: { x: 160, y: 292, w: 34, h: 14 },
      ribbonL: { x: 136, y: 280, w: 8, h: 28, r: 6, shape: 'ribbon' }, ribbonR: { x: 184, y: 280, w: 8, h: 28, r: -6, shape: 'ribbon' },
    }),
    pivots: { armL: [118, 240], armR: [202, 240], gearL: [74, 246], gearR: [246, 246] },
    rods: [[160, 240, 88, 312], [160, 240, 232, 312], [160, 240, 126, 308], [160, 240, 194, 308], [160, 240, 68, 290], [160, 240, 252, 290], [160, 240, 160, 168]],
    extras: (id) => `<g class="extra beetle-horns">
      <path d="M134 156 Q116 124 114 106 L134 108 Q136 126 146 148 Z" fill="url(#${id}-brass)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M186 156 Q204 124 206 106 L186 108 Q184 126 174 148 Z" fill="url(#${id}-brass)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="126" cy="118" r="2.5" fill="${INK}"/><circle cx="194" cy="118" r="2.5" fill="${INK}"/>
    </g>`,
  },
  'popup-hopper': {
    parts: L({
      torso: { x: 160, y: 174, w: 82, h: 74, shape: 'stack' },
      back: { x: 160, y: 174, w: 94, h: 86, shape: 'plate' },
      core: { x: 160, y: 170, w: 32, h: 32, shape: 'core' },
      head: { x: 160, y: 102, w: 74, h: 46, shape: 'lampHead' },
      neck: { x: 160, y: 132, w: 22, h: 14, shape: 'gooseneck' },
      base: { x: 160, y: 218, w: 78, h: 18 }, chest: { x: 160, y: 198, w: 58, h: 16 },
      legL: { x: 118, y: 240, w: 24, h: 52, r: 44 }, legR: { x: 202, y: 240, w: 24, h: 52, r: -44 },
      kneeL: { x: 96, y: 256, w: 30, h: 14, r: 10 }, kneeR: { x: 224, y: 256, w: 30, h: 14, r: -10 },
      footL: { x: 100, y: 316, w: 66, h: 20, shape: 'tomeFoot' }, footR: { x: 220, y: 316, w: 66, h: 20, shape: 'tomeFoot' },
      armL: { x: 108, y: 178, w: 20, h: 48, r: 18 }, armR: { x: 212, y: 178, w: 20, h: 48, r: -18 },
      handL: { x: 96, y: 210, w: 26, h: 20, shape: 'hand', side: -1 },
      handR: { x: 224, y: 210, w: 26, h: 20, shape: 'hand', side: 1 },
      padL: { x: 118, y: 144, w: 36, h: 16, r: -16 }, padR: { x: 202, y: 144, w: 36, h: 16, r: 16 },
      ribbonL: { x: 128, y: 236, w: 8, h: 32, r: 8, shape: 'ribbon' }, ribbonR: { x: 192, y: 236, w: 8, h: 32, r: -8, shape: 'ribbon' },
      tail: { x: 212, y: 226, w: 46, h: 14, r: 28 },
    }),
    pivots: { armL: [118, 150], armR: [202, 150] },
    rods: [[160, 218, 118, 240], [160, 218, 202, 240], [160, 218, 160, 110], [118, 148, 202, 148], [118, 148, 108, 178], [108, 178, 98, 208], [202, 148, 212, 178], [212, 178, 222, 208]],
    extras: () => `<g class="extra hopper-springs">
      <path d="M96 260 l14 9 -20 9 20 9 -20 9 20 9 -14 9" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M96 260 l14 9 -20 9 20 9 -20 9 20 9 -14 9" class="spring"/>
      <path d="M224 260 l-14 9 20 9 -20 9 20 9 -20 9 14 9" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M224 260 l-14 9 20 9 -20 9 20 9 -20 9 14 9" class="spring"/>
    </g>`,
  },
  'catalog-crane': {
    parts: L({
      torso: { x: 160, y: 214, w: 94, h: 82, shape: 'drawer' },
      back: { x: 160, y: 214, w: 108, h: 94, shape: 'plate' },
      core: { x: 160, y: 204, w: 30, h: 30, shape: 'core' },
      base: { x: 160, y: 260, w: 82, h: 16 }, chest: { x: 160, y: 242, w: 62, h: 14 },
      neck: { x: 160, y: 128, w: 20, h: 82, shape: 'gooseneck' },
      head: { x: 190, y: 70, w: 74, h: 40, shape: 'lampHead', hood: 'crane' },
      legL: { x: 140, y: 288, w: 18, h: 48 }, legR: { x: 180, y: 288, w: 18, h: 48 },
      kneeL: { x: 140, y: 284, w: 26, h: 12 }, kneeR: { x: 180, y: 284, w: 26, h: 12 },
      footL: { x: 132, y: 318, w: 46, h: 18, shape: 'tomeFoot' }, footR: { x: 188, y: 318, w: 46, h: 18, shape: 'tomeFoot' },
      armL: { x: 106, y: 210, w: 20, h: 56, r: 12 }, armR: { x: 214, y: 210, w: 20, h: 56, r: -12 },
      handL: { x: 96, y: 248, w: 26, h: 20, shape: 'hand', side: -1 },
      handR: { x: 224, y: 248, w: 26, h: 20, shape: 'hand', side: 1 },
      padL: { x: 116, y: 176, w: 36, h: 14, r: -14 }, padR: { x: 204, y: 176, w: 36, h: 14, r: 14 },
      wingL: { x: 84, y: 174, w: 74, h: 52, r: -18, shape: 'wing' }, wingR: { x: 236, y: 174, w: 74, h: 52, r: 18, shape: 'wing', flip: true },
      tail: { x: 220, y: 262, w: 50, h: 14, r: 26 },
      ribbonL: { x: 128, y: 272, w: 8, h: 32, r: 8, shape: 'ribbon' }, ribbonR: { x: 192, y: 272, w: 8, h: 32, r: -8, shape: 'ribbon' },
    }),
    pivots: { armL: [116, 180], armR: [204, 180] },
    rods: [[160, 260, 140, 288], [140, 288, 132, 316], [160, 260, 180, 288], [180, 288, 188, 316], [160, 260, 160, 88], [160, 88, 190, 72], [116, 180, 204, 180], [116, 180, 106, 210], [106, 210, 98, 246], [204, 180, 214, 210], [214, 210, 222, 246]],
  },
};

/** Layout for a frame (generic before one is chosen). */
export function layoutFor(frameId) {
  const f = FRAMES_LAYOUT[frameId];
  const parts = { ...(f ? f.parts : GENERIC) };
  const h = parts.head;
  parts.lamp = parts.lamp || { x: h.x, y: h.y + 1, w: h.w * 0.8, h: Math.max(16, h.h * 0.42), r: h.r || 0, shape: 'eyes' };
  parts.crest = parts.crest || { x: h.x, y: h.y - h.h / 2 - 14, w: 30, h: 22, shape: 'crest' };
  parts.halo = parts.halo || { x: h.x, y: h.y - h.h / 2 - 28, w: Math.max(60, h.w * 0.92), h: 14, shape: 'ring' };
  const pivots = {
    armL: [parts.armL.x + 12, parts.armL.y - parts.armL.h * 0.42],
    armR: [parts.armR.x - 12, parts.armR.y - parts.armR.h * 0.42],
    wingL: [parts.wingL.x + parts.wingL.w * 0.4, parts.wingL.y + 8],
    wingR: [parts.wingR.x - parts.wingR.w * 0.4, parts.wingR.y + 8],
    head: [parts.neck.x, parts.neck.y + parts.neck.h / 2],
    gearL: [parts.handL.x - 10, parts.handL.y - 2],
    gearR: [parts.handR.x + 8, parts.handR.y - 2],
    ...(f?.pivots || {}),
  };
  return { parts, rods: f?.rods || GENERIC_RODS, extras: f?.extras || null, frontExtras: f?.frontExtras || null, pivots };
}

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

const TAG_SLOTS = new Set(['torso', 'chest', 'base', 'head']);

function cornerBrass(x, y, w, h, trim) {
  const s = Math.min(8, w * 0.22, h * 0.26);
  if (s < 3.5) return '';
  return `<path d="M${x} ${y + s} V${y} H${x + s} M${x + w - s} ${y} H${x + w} V${y + s} M${x} ${y + h - s} V${y + h} H${x + s} M${x + w - s} ${y + h} H${x + w} V${y + h - s}" fill="none" stroke="${trim}" stroke-width="2.2" stroke-linecap="round"/>`;
}

/** 2.5D hardcover book with curved spine shading, cream page block & brass ribs. */
function bookShape(p, color, trim, label, compact) {
  const { w, h } = p;
  const x = -w / 2;
  const y = -h / 2;
  const horizontal = w > h;
  const dark = shade(color, -0.38);
  const mid = shade(color, -0.14);
  const light = shade(color, 0.22);
  let body = '';
  if (horizontal) {
    const coverH = Math.max(3.5, Math.min(5.5, h * 0.26));
    const pageH = Math.max(3, h - coverH * 2);
    const spineW = Math.min(12, w * 0.22);
    body = `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.5" fill="${color}" stroke="${INK}" stroke-width="1.6"/>
      <rect x="${x + spineW}" y="${y + coverH}" width="${w - spineW - 2}" height="${pageH}" rx="1" fill="${PAGE}" stroke="${INK}" stroke-width="1"/>
      <line x1="${x + spineW + 2}" y1="${y + coverH + pageH * 0.35}" x2="${x + w - 4}" y2="${y + coverH + pageH * 0.35}" stroke="${PAGE_LINE}" stroke-width=".9"/>
      <line x1="${x + spineW + 2}" y1="${y + coverH + pageH * 0.7}" x2="${x + w - 4}" y2="${y + coverH + pageH * 0.7}" stroke="${PAGE_LINE}" stroke-width=".9"/>
      <rect x="${x}" y="${y}" width="${w}" height="${coverH + 1}" rx="2.5" fill="${light}" stroke="${INK}" stroke-width="1.2"/>
      <rect x="${x}" y="${y + h - coverH}" width="${w}" height="${coverH}" rx="2" fill="${dark}" stroke="${INK}" stroke-width="1.1"/>
      <rect x="${x}" y="${y}" width="${spineW}" height="${h}" rx="3" fill="${color}" stroke="${INK}" stroke-width="1.4"/>
      <rect x="${x + 2.5}" y="${y + 2}" width="2.5" height="${h - 4}" rx="1" fill="${light}" opacity=".55"/>
      <rect x="${x + spineW - 3}" y="${y + 1}" width="2.5" height="${h - 2}" fill="${trim}"/>
      ${cornerBrass(x + 1, y + 1, w - 2, h - 2, trim)}`;
  } else {
    const pageW = Math.max(3, Math.min(6, w * 0.22));
    const spineW = w - pageW;
    body = `
      <rect x="${x + spineW - 1}" y="${y + 2}" width="${pageW + 1}" height="${h - 4}" rx="1.5" fill="${PAGE}" stroke="${INK}" stroke-width="1.2"/>
      <line x1="${x + spineW + pageW * 0.45}" y1="${y + 4}" x2="${x + spineW + pageW * 0.45}" y2="${y + h - 4}" stroke="${PAGE_LINE}" stroke-width=".8"/>
      <rect x="${x}" y="${y}" width="${spineW}" height="${h}" rx="3" fill="${color}" stroke="${INK}" stroke-width="1.6"/>
      <rect x="${x + 1.5}" y="${y + 1.5}" width="${Math.max(3, spineW * 0.24)}" height="${h - 3}" rx="1.5" fill="${light}" opacity=".45"/>
      <rect x="${x + spineW - 4}" y="${y + 1.5}" width="3" height="${h - 3}" fill="${dark}" opacity=".55"/>
      <rect x="${x + 1}" y="${y + 5}" width="${spineW - 2}" height="3" fill="${trim}" stroke="${INK}" stroke-width=".5"/>
      <rect x="${x + 1}" y="${y + h - 8}" width="${spineW - 2}" height="3" fill="${trim}" stroke="${INK}" stroke-width=".5"/>
      <rect x="${x + 1}" y="${y + h * 0.5 - 1.5}" width="${spineW - 2}" height="2.4" fill="${mid}" opacity=".6"/>`;
  }
  let tag = '';
  if (!compact && label && w >= 46 && h >= 16) {
    const fs = Math.min(10, Math.max(7.5, Math.min((w - 14) / (label.length * 0.68), h * 0.55)));
    const tw = Math.min(w - 14, label.length * fs * 0.68 + 6);
    tag = `<rect x="${-tw / 2}" y="${-fs * 0.72}" width="${tw}" height="${fs * 1.44}" rx="1.8" fill="#FAF1DF" stroke="${dark}" stroke-width=".9"/><text x="0" y="${fs * 0.36}" font-size="${fs.toFixed(1)}" text-anchor="middle" class="part-label">${esc(label)}</text>`;
  }
  return `${body}${tag}`;
}

/** Stacked-hardcover torso inspired by the hero art: 4 bound vertical books + top/bottom ledgers + brass hinges. */
function stackTorsoShape(p, color, trim, label, compact) {
  const { w, h } = p;
  const x = -w / 2;
  const y = -h / 2;
  const capH = Math.max(10, h * 0.16);
  const innerH = h - capH * 2;
  const innerY = y + capH;
  const shades = [shade(color, -0.18), color, shade(color, 0.16), shade(color, -0.28)];
  const cols = 4;
  const cw = (w - 8) / cols;
  const spines = shades.map((col, i) => {
    const bx = x + 4 + i * cw;
    const hi = shade(col, 0.24);
    const lo = shade(col, -0.35);
    return `<rect x="${bx}" y="${innerY}" width="${cw}" height="${innerH}" rx="2.5" fill="${col}" stroke="${INK}" stroke-width="1.5"/>
      <rect x="${bx + 2}" y="${innerY + 2}" width="${Math.max(2.5, cw * 0.22)}" height="${innerH - 4}" rx="1" fill="${hi}" opacity=".45"/>
      <rect x="${bx + cw - 3.5}" y="${innerY + 2}" width="2.5" height="${innerH - 4}" fill="${lo}" opacity=".55"/>
      <rect x="${bx + 1}" y="${innerY + 6}" width="${cw - 2}" height="2.8" fill="${trim}"/>
      <rect x="${bx + 1}" y="${innerY + innerH - 9}" width="${cw - 2}" height="2.8" fill="${trim}"/>`;
  }).join('');
  // Top & bottom horizontal ledger books with cream page blocks
  const topBook = `<g transform="translate(0 ${y + capH / 2})">${bookShape({ w: w + 4, h: capH + 2 }, shade(color, -0.22), trim, '', true)}</g>`;
  const botBook = `<g transform="translate(0 ${y + h - capH / 2})">${bookShape({ w: w + 4, h: capH + 2 }, shade(color, -0.1), trim, '', true)}</g>`;
  // Brass cabinet hinges + corner straps
  const hinges = `
    <rect x="${x + w * 0.28 - 6}" y="${innerY + innerH * 0.22}" width="12" height="10" rx="1.5" fill="${trim}" stroke="${INK}" stroke-width="1.1"/>
    <circle cx="${x + w * 0.28 - 3}" cy="${innerY + innerH * 0.22 + 5}" r="1.2" fill="${INK}"/>
    <circle cx="${x + w * 0.28 + 3}" cy="${innerY + innerH * 0.22 + 5}" r="1.2" fill="${INK}"/>
    <rect x="${x + w * 0.72 - 6}" y="${innerY + innerH * 0.65}" width="12" height="10" rx="1.5" fill="${trim}" stroke="${INK}" stroke-width="1.1"/>
    <circle cx="${x + w * 0.72 - 3}" cy="${innerY + innerH * 0.65 + 5}" r="1.2" fill="${INK}"/>
    <circle cx="${x + w * 0.72 + 3}" cy="${innerY + innerH * 0.65 + 5}" r="1.2" fill="${INK}"/>`;
  return `${spines}${hinges}${topBook}${botBook}${compact ? '' : bookTag(p, label, color)}`;
}

/** Stacked double-tome boot with tiny brass caster wheels like the hero art. */
function tomeFootShape(p, color, trim) {
  const { w, h } = p;
  const h1 = h * 0.56;
  const h2 = h * 0.48;
  const wheels = `<circle cx="${-w * 0.28}" cy="${h / 2 + 2.5}" r="3.4" fill="#3a2c1d" stroke="${INK}" stroke-width="1.2"/><circle cx="${-w * 0.28}" cy="${h / 2 + 2.5}" r="1.3" fill="${trim}"/>
    <circle cx="${w * 0.28}" cy="${h / 2 + 2.5}" r="3.4" fill="#3a2c1d" stroke="${INK}" stroke-width="1.2"/><circle cx="${w * 0.28}" cy="${h / 2 + 2.5}" r="1.3" fill="${trim}"/>`;
  const lower = `<g transform="translate(0 ${h * 0.22})">${bookShape({ w, h: h1 }, color, trim, '', true)}</g>`;
  const upper = `<g transform="translate(-2 ${-h * 0.24})">${bookShape({ w: w * 0.86, h: h2 }, shade(color, 0.14), trim, '', true)}</g>`;
  return `${wheels}${lower}${upper}`;
}

/** Articulated brass-and-leather mechanical hand. */
function handShape(p, color, trim) {
  const s = p.side || 1;
  const { w, h } = p;
  const cuff = bookShape({ w: w * 0.74, h: h * 0.62 }, color, trim, '', true);
  const fingers = `<g transform="translate(${s * 2} ${h * 0.26})">
    <rect x="-8" y="0" width="4.5" height="9" rx="2" fill="${trim}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="-2.2" y="1" width="4.5" height="10" rx="2" fill="${trim}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="3.6" y="0" width="4.5" height="9" rx="2" fill="${trim}" stroke="${INK}" stroke-width="1.2"/>
    <circle cx="0" cy="-1" r="3" fill="${shade(trim, -0.25)}" stroke="${INK}" stroke-width="1"/>
  </g>`;
  return `${fingers}<g transform="translate(0 ${-h * 0.14})">${cuff}</g>`;
}

/** Coiled brass gooseneck neck connector. */
function gooseneckShape(p, color, trim) {
  const { w, h } = p;
  const rings = Math.max(3, Math.min(8, Math.round(h / 9)));
  const step = h / rings;
  const coils = Array.from({ length: rings }, (_, i) => {
    const cy = -h / 2 + step * (i + 0.5);
    return `<rect x="${-w * 0.42}" y="${cy - step * 0.42}" width="${w * 0.84}" height="${step * 0.84}" rx="${step * 0.4}" fill="${i % 2 ? trim : shade(trim, -0.25)}" stroke="${INK}" stroke-width="1.2"/>`;
  }).join('');
  return `<rect x="${-w * 0.24}" y="${-h / 2}" width="${w * 0.48}" height="${h}" fill="${color}" stroke="${INK}" stroke-width="1"/>${coils}`;
}

/** Handcrafted banker's-lamp & hardcover cranium head. */
function lampHeadShape(p, color, trim, label, compact, id) {
  const { w, h, hood } = p;
  const base = bookShape({ w, h: h * 0.78 }, color, trim, '', true);
  const capY = -h * 0.36;
  let hoodSvg = '';
  if (hood === 'bigLamp' || hood === 'crane') {
    hoodSvg = `<path d="M${-w * 0.54} ${capY + 4} Q${-w * 0.46} ${capY - h * 0.56} 0 ${capY - h * 0.56} Q${w * 0.46} ${capY - h * 0.56} ${w * 0.54} ${capY + 4} Q0 ${capY - 6} ${-w * 0.54} ${capY + 4} Z" fill="url(#${id}-brass)" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="${-w * 0.38}" cy="${capY - 4}" r="2.6" fill="${INK}"/><circle cx="${w * 0.38}" cy="${capY - 4}" r="2.6" fill="${INK}"/>`;
  } else if (hood === 'heavy') {
    hoodSvg = `<path d="M${-w * 0.54} ${capY + 4} L${-w * 0.44} ${capY - 14} H${w * 0.44} L${w * 0.54} ${capY + 4} Z" fill="url(#${id}-brass)" stroke="${INK}" stroke-width="1.7"/>
      <rect x="${-w * 0.2}" y="${capY - 16}" width="${w * 0.4}" height="5" rx="2" fill="${trim}" stroke="${INK}" stroke-width="1.1"/>`;
  } else {
    hoodSvg = `<path d="M${-w * 0.54} ${capY + 3} Q0 ${capY - 22} ${w * 0.54} ${capY + 3} Q0 ${capY - 4} ${-w * 0.54} ${capY + 3} Z" fill="url(#${id}-brass)" stroke="${INK}" stroke-width="1.7"/>
      <circle cx="${-w * 0.38}" cy="${capY - 1}" r="2" fill="${INK}"/><circle cx="${w * 0.38}" cy="${capY - 1}" r="2" fill="${INK}"/>`;
  }
  const tag = !compact && label ? `<g transform="translate(0 ${h * 0.44})">${bookTag({ h: 20 }, label, color)}</g>` : '';
  return `<g transform="translate(0 ${h * 0.1})">${base}</g>${hoodSvg}${tag}`;
}

/** Expressive glowing lamp eyes with brass goggles, pupils, glossy highlights & blink lids. */
function eyesShape(p, color, trim) {
  const ex = p.w * 0.25;
  const r = Math.min(p.h * 0.48, p.w * 0.2);
  return `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" rx="${p.h / 2}" fill="${shade(color, -0.3)}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="${-ex + r}" y1="0" x2="${ex - r}" y2="0" stroke="${trim}" stroke-width="3"/>
    ${[-ex, ex].map((cx) => `
      <circle cx="${cx}" cy="0" r="${r + 2.8}" fill="${trim}" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="${cx}" cy="0" r="${r}" class="eye-glass"/>
      <g class="pupil">
        <circle cx="${cx}" cy="0" r="${r * 0.62}" class="eye-light"/>
        <circle cx="${cx - r * 0.22}" cy="${-r * 0.24}" r="${r * 0.22}" fill="#fffdf6" opacity=".9"/>
      </g>
      <rect class="eye-lid" x="${cx - r - 1}" y="${-r - 1}" width="${r * 2 + 2}" height="${r * 2 + 2}" rx="${r}" fill="${shade(trim, -0.25)}" style="transform-origin:${cx}px ${-r}px"/>
    `).join('')}`;
}

/** Custom illustrated core artwork inside an ornate riveted brass porthole bezel. */
function coreArt(coreId, p, color, trim, coreColor, id) {
  const r = p.w / 2;
  const bezel = `
    <circle r="${r + 4}" fill="url(#${id}-brass)" stroke="${INK}" stroke-width="1.7"/>
    <circle r="${r}" fill="#1b140d" stroke="${INK}" stroke-width="1.2"/>
    <circle r="${r - 2.5}" fill="${coreColor}" class="core-light" opacity=".92"/>
    ${[0, 60, 120, 180, 240, 300].map((a) => {
      const rad = (a * Math.PI) / 180;
      return `<circle cx="${(Math.cos(rad) * (r + 2)).toFixed(1)}" cy="${(Math.sin(rad) * (r + 2)).toFixed(1)}" r="1.2" fill="${INK}"/>`;
    }).join('')}`;
  const iconSvg = {
    lamp: `<path d="M-5 2 Q-5 -7 0 -7 Q5 -7 5 2 M-3 4 H3 M0 -4 V2" fill="none" stroke="#fff8dc" stroke-width="2" stroke-linecap="round"/><circle r="3" cy="-2" fill="#fffdf2"/>`,
    clasp: `<rect x="-6" y="-1" width="12" height="8" rx="1.8" fill="#261A0C" stroke="#ffe59b" stroke-width="1"/><path d="M-3.5 -1 v-3.5 a3.5 3.5 0 0 1 7 0 v3.5" fill="none" stroke="#261A0C" stroke-width="2.4"/><circle cy="3" r="1.8" fill="#ffe59b"/>`,
    quill: `<path d="M7 -8 C0 -7 -5 -1 -6 7 L-3 8 C-1 1 2 -3 7 -8 Z" fill="#261A0C" stroke="#e4f6ff" stroke-width=".8"/><path d="M-6 7 L-8 10" stroke="#261A0C" stroke-width="1.8" stroke-linecap="round"/>`,
    compass: `<g class="core-spin"><polygon points="0,-9 3,0 0,9 -3,0" fill="#261A0C"/><polygon points="0,-9 2.5,0 0,0 -2.5,0" fill="#9C2B31"/><circle r="2" fill="#FAF1DF"/></g>`,
    hourglass: `<path d="M-6 -7 H6 M-6 7 H6 M-5 -7 C-5 -1 5 -1 5 7 M5 -7 C5 -1 -5 -1 -5 7" fill="none" stroke="#261A0C" stroke-width="1.8" stroke-linecap="round"/><polygon points="-3,-5 3,-5 0,-1" fill="#fff4d6"/><polygon points="-3,6 3,6 0,2" fill="#fff4d6"/>`,
  }[coreId] || `<circle r="${r * 0.42}" fill="#fff8dc" opacity=".85"/>`;
  const gloss = `<path d="M${-r * 0.55} ${-r * 0.42} Q0 ${-r * 0.78} ${r * 0.52} ${-r * 0.35}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;
  return `${bezel}${iconSvg}${gloss}`;
}

function wingShape(p, color, trim, flip, id) {
  const s = flip ? -1 : 1;
  const { w, h } = p;
  const pages = [0, 1, 2].map((i) => {
    const k = 1 - i * 0.2;
    const fill = i === 0 ? color : i === 1 ? `url(#${id}-map)` : PAGE;
    return `<path d="M${s * -w * 0.42} ${h * 0.28} Q${s * -w * 0.16} ${-h * 0.62 * k} ${s * w * 0.52 * k} ${-h * 0.44 * k} Q${s * w * 0.2} ${h * 0.06} ${s * w * 0.34 * k} ${h * 0.42 * k} Z" fill="${fill}" stroke="${INK}" stroke-width="1.5" opacity="${i === 0 ? 1 : 0.94}"/>`;
  }).reverse().join('');
  return `${pages}
    <path d="M${s * -w * 0.42} ${h * 0.28} L${s * w * 0.4} ${-h * 0.34} M${s * -w * 0.42} ${h * 0.28} L${s * w * 0.28} ${h * 0.04}" stroke="${trim}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="${s * -w * 0.42}" cy="${h * 0.28}" r="4.2" fill="${trim}" stroke="${INK}" stroke-width="1.3"/>`;
}

function partBody(slot, p, color, trim, label, compact, coreColor, coreId, id) {
  const showLabel = TAG_SLOTS.has(slot) ? label : '';
  const shape = p.shape || 'book';
  if (shape === 'stack') return stackTorsoShape(p, color, trim, showLabel, compact);
  if (shape === 'tomeFoot') return tomeFootShape(p, color, trim);
  if (shape === 'hand') return handShape(p, color, trim);
  if (shape === 'gooseneck') return gooseneckShape(p, color, trim);
  if (shape === 'lampHead') return lampHeadShape(p, color, trim, showLabel, compact, id);
  if (shape === 'eyes') return eyesShape(p, color, trim);
  if (shape === 'core') return coreArt(coreId, p, color, trim, coreColor, id);
  if (shape === 'wing') return wingShape(p, color, trim, p.flip, id);
  if (shape === 'crest') {
    const { w, h } = p;
    return `<path d="M0 ${h / 2} L${-w / 2} ${-h * 0.3} L${-w * 0.18} ${-h * 0.15} L0 ${-h / 2} L${w * 0.18} ${-h * 0.15} L${w / 2} ${-h * 0.3} Z" fill="${color}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M0 ${h / 2} L0 ${-h * 0.42}" stroke="${trim}" stroke-width="2.2"/>
      <circle cx="0" cy="${h * 0.12}" r="3.2" fill="${trim}" stroke="${INK}" stroke-width="1"/>`;
  }
  if (shape === 'ribbon') {
    return `<path d="M${-p.w / 2} ${-p.h / 2} h${p.w} v${p.h} l${-p.w / 2} -8 l${-p.w / 2} 8 z" fill="${color}" stroke="${INK}" stroke-width="1.3"/>
      <rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="4" fill="${trim}" stroke="${INK}" stroke-width=".8"/>`;
  }
  if (shape === 'ring') {
    return `<ellipse cx="0" cy="0" rx="${p.w / 2}" ry="${p.h / 2}" fill="none" stroke="${INK}" stroke-width="7.2"/>
      <ellipse cx="0" cy="0" rx="${p.w / 2}" ry="${p.h / 2}" fill="none" stroke="${color}" stroke-width="4.5"/>
      <ellipse cx="0" cy="0" rx="${p.w / 2}" ry="${p.h / 2}" fill="none" stroke="${trim}" stroke-width="2" class="halo-glow"/>`;
  }
  if (shape === 'dome') {
    const dark = shade(color, -0.35);
    const light = shade(color, 0.2);
    return `<path d="M${-p.w / 2} ${p.h / 2} Q${-p.w / 2} ${-p.h / 2} 0 ${-p.h / 2} Q${p.w / 2} ${-p.h / 2} ${p.w / 2} ${p.h / 2} Z" fill="${color}" stroke="${INK}" stroke-width="2"/>
      <path d="M${-p.w * 0.44} ${p.h * 0.34} Q${-p.w * 0.4} ${-p.h * 0.34} 0 ${-p.h * 0.38} Q${p.w * 0.4} ${-p.h * 0.34} ${p.w * 0.44} ${p.h * 0.34}" fill="none" stroke="${trim}" stroke-width="2.8"/>
      <path d="M${-p.w * 0.32} ${-p.h * 0.14} Q${-p.w * 0.16} ${-p.h * 0.36} ${-p.w * 0.02} ${-p.h * 0.34}" fill="none" stroke="${light}" stroke-width="4" stroke-linecap="round" opacity=".5"/>
      <path d="M0 ${-p.h / 2} V${p.h / 2}" stroke="${dark}" stroke-width="2.2"/>
      <rect x="${-p.w / 2}" y="${p.h / 2 - 7}" width="${p.w}" height="7" rx="2" fill="${trim}" stroke="${INK}" stroke-width="1.3"/>`;
  }
  if (shape === 'segments') {
    const n = 4;
    const sw = p.w / n;
    return Array.from({ length: n }, (_, i) => {
      const sx = -p.w / 2 + i * sw + 1;
      const sy = -p.h / 2 + (i % 2) * 3;
      const col = i % 2 ? shade(color, -0.14) : color;
      return `<rect x="${sx}" y="${sy}" width="${sw - 2}" height="${p.h - 6}" rx="8" fill="${col}" stroke="${INK}" stroke-width="1.5"/>
        <rect x="${sx + 3}" y="${sy + p.h - 14}" width="${sw - 8}" height="5" rx="1" fill="${PAGE}" stroke="${INK}" stroke-width=".8"/>
        <rect x="${sx + sw / 2 - 2.5}" y="${sy + 2}" width="3.5" height="${p.h - 10}" fill="${trim}"/>`;
    }).join('');
  }
  if (shape === 'accordion') {
    const { w, h } = p;
    const pleat = Array.from({ length: 5 }, (_, i) => {
      const px = -w / 2 + 8 + i * ((w - 16) / 4);
      return `<polygon points="${px - 6},${-h / 2 + 4} ${px},${h / 2 - 4} ${px + 6},${-h / 2 + 4}" fill="${i % 2 ? PAGE : shade(PAGE, -0.12)}" stroke="${INK}" stroke-width="1.1"/>`;
    }).join('');
    return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="${color}" stroke="${INK}" stroke-width="1.8"/>
      ${pleat}
      <rect x="${-w / 2}" y="${-h / 2}" width="10" height="${h}" rx="3" fill="${shade(color, -0.18)}" stroke="${INK}" stroke-width="1.4"/>
      <rect x="${w / 2 - 10}" y="${-h / 2}" width="10" height="${h}" rx="3" fill="${shade(color, -0.18)}" stroke="${INK}" stroke-width="1.4"/>
      ${cornerBrass(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, trim)}`;
  }
  if (shape === 'plate') {
    return `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" rx="10" fill="${shade(color, -0.26)}" stroke="${INK}" stroke-width="1.8"/>
      <rect x="${-p.w / 2 + 5}" y="${-p.h / 2 + 5}" width="${p.w - 10}" height="${p.h - 10}" rx="7" fill="none" stroke="${trim}" stroke-width="1.8" stroke-dasharray="4 3"/>
      <circle cx="${-p.w / 2 + 10}" cy="${-p.h / 2 + 10}" r="2.2" fill="${trim}"/><circle cx="${p.w / 2 - 10}" cy="${-p.h / 2 + 10}" r="2.2" fill="${trim}"/>
      <circle cx="${-p.w / 2 + 10}" cy="${p.h / 2 - 10}" r="2.2" fill="${trim}"/><circle cx="${p.w / 2 - 10}" cy="${p.h / 2 - 10}" r="2.2" fill="${trim}"/>`;
  }
  if (shape === 'drawer') {
    const { w, h } = p;
    const wood = '#754e2c';
    const drawers = [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].map(([kx, ky]) => {
      const dw = w * 0.4;
      const dh = h * 0.36;
      const dx = w * kx - dw / 2;
      const dy = h * ky - dh / 2;
      return `<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="2.5" fill="${shade(wood, kx > 0 ? -0.1 : 0.08)}" stroke="${INK}" stroke-width="1.3"/>
        <rect x="${dx + dw * 0.24}" y="${dy + 4}" width="${dw * 0.52}" height="7" rx="1" fill="${PAGE}" stroke="${trim}" stroke-width="1.1"/>
        <path d="M${dx + dw * 0.36} ${dy + dh - 7} Q${dx + dw * 0.5} ${dy + dh - 2} ${dx + dw * 0.64} ${dy + dh - 7}" fill="none" stroke="${trim}" stroke-width="2.4" stroke-linecap="round"/>`;
    }).join('');
    return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="${shade(wood, -0.26)}" stroke="${INK}" stroke-width="1.8"/>
      ${drawers}${cornerBrass(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, trim)}${compact ? '' : bookTag(p, showLabel, color)}`;
  }
  return bookShape(p, color, trim, showLabel, compact);
}

function bookTag(p, label, color) {
  if (!label) return '';
  const fs = 9;
  const tw = label.length * fs * 0.66 + 6;
  return `<rect x="${-tw / 2}" y="${p.h / 2 - 16}" width="${tw}" height="13" rx="1.8" fill="#FAF1DF" stroke="${shade(color, -0.35)}" stroke-width=".9"/><text x="0" y="${p.h / 2 - 6.5}" font-size="${fs}" text-anchor="middle" class="part-label">${esc(label)}</text>`;
}

/** Visible equipped gear props based on chosen Attack & Defense (+ Final Form upgrade aura). */
function rightGearSvg(attackId, anchor, trim, upgraded) {
  if (!attackId || !anchor) return '';
  const [gx, gy] = anchor;
  const glow = upgraded ? `<circle cx="0" cy="-10" r="24" fill="#ffe184" opacity=".28" class="halo-glow"/>` : '';
  const map = {
    'tome-drop': `<line x1="0" y1="8" x2="10" y2="-28" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><line x1="0" y1="8" x2="10" y2="-28" stroke="${trim}" stroke-width="3.2" stroke-linecap="round"/><g transform="translate(13 -32) rotate(14)">${bookShape({ w: 34, h: 18 }, '#7a2e2e', trim, '', true)}</g>`,
    'spine-slam': `<g transform="translate(4 2) rotate(-14)">${bookShape({ w: 28, h: 24 }, '#2b3f63', trim, '', true)}<circle cx="0" cy="0" r="4" fill="${trim}" stroke="${INK}" stroke-width="1.2"/></g>`,
    'page-storm': `<path d="M0 4 Q16 -12 8 -30 Q26 -20 18 -4" fill="none" stroke="${PAGE}" stroke-width="4" stroke-linecap="round"/><path d="M2 0 L20 -26" stroke="${trim}" stroke-width="3" stroke-linecap="round"/><rect x="12" y="-34" width="12" height="15" rx="1.5" transform="rotate(18 18 -26)" fill="${PAGE}" stroke="${INK}" stroke-width="1.2"/>`,
    'bookmark-whip': `<path d="M0 0 Q24 -10 18 -28 Q12 -42 32 -36" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M0 0 Q24 -10 18 -28 Q12 -42 32 -36" fill="none" stroke="#b52d36" stroke-width="3.6" stroke-linecap="round"/><circle cx="32" cy="-36" r="4.2" fill="${trim}" stroke="${INK}" stroke-width="1.2"/>`,
    'quill-volley': `<g transform="translate(8 -14) rotate(24)"><path d="M0 20 L0 -20" stroke="${trim}" stroke-width="2.6"/><path d="M0 -22 C10 -14 10 2 0 12 C-8 2 -8 -14 0 -22 Z" fill="#FAF1DF" stroke="${INK}" stroke-width="1.4"/><path d="M0 -22 L0 12" stroke="${trim}" stroke-width="1.4"/></g>`,
    'ribbon-lash': `<path d="M0 2 Q18 -6 24 -22 M0 2 Q18 12 26 2" fill="none" stroke="#8a3557" stroke-width="3.2" stroke-linecap="round"/><circle cx="24" cy="-22" r="4.5" fill="${trim}" stroke="${INK}" stroke-width="1.3"/><circle cx="26" cy="2" r="4.5" fill="${trim}" stroke="${INK}" stroke-width="1.3"/>`,
    'footnote-barrage': `<g transform="translate(8 -12)"><circle r="13" fill="#2b3f63" stroke="${INK}" stroke-width="1.6"/><circle r="9" fill="${trim}"/><path d="M0 -6 V6 M-5 -3 L5 3 M5 -3 L-5 3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`,
    'index-strike': `<line x1="-2" y1="10" x2="22" y2="-32" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><line x1="-2" y1="10" x2="22" y2="-32" stroke="${trim}" stroke-width="3.2" stroke-linecap="round"/><polygon points="26,-38 14,-28 24,-22" fill="${PAGE}" stroke="${INK}" stroke-width="1.4"/>`,
  };
  const svg = map[attackId];
  if (!svg) return '';
  return `<g class="gear gear-right ${upgraded ? 'gear-upgraded' : ''}" transform="translate(${gx} ${gy})">${glow}${svg}</g>`;
}

function leftGearSvg(defenseId, anchor, trim, upgraded) {
  if (!defenseId || !anchor || defenseId === 'dust-jacket-cloak' || defenseId === 'laminate-coat') return '';
  const [gx, gy] = anchor;
  const glow = upgraded ? `<circle cx="0" cy="0" r="24" fill="#a9f5cc" opacity=".28" class="halo-glow"/>` : '';
  const map = {
    'book-shield': `<path d="M-14 -18 H14 V2 Q14 16 0 22 Q-14 16 -14 2 Z" fill="#16392F" stroke="${INK}" stroke-width="1.8"/><path d="M-10 -14 H10 V1 Q10 11 0 16 Q-10 11 -10 1 Z" fill="none" stroke="${trim}" stroke-width="2"/><circle r="4.5" fill="${trim}" stroke="${INK}" stroke-width="1.2"/>`,
    'bookend-brace': `<path d="M-12 -16 H4 V14 H-12 Z M4 8 H14 V14 H4 Z" fill="${trim}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><rect x="-9" y="-12" width="10" height="20" rx="2" fill="#2f5d50" stroke="${INK}" stroke-width="1"/>`,
    'page-flutter-dodge': `<path d="M-14 -10 Q0 -20 12 -8 M-16 2 Q0 -8 10 4 M-12 14 Q2 4 12 14" fill="none" stroke="${PAGE}" stroke-width="3.6" stroke-linecap="round"/><path d="M-14 -10 Q0 -20 12 -8 M-16 2 Q0 -8 10 4" fill="none" stroke="${trim}" stroke-width="1.4" stroke-linecap="round"/>`,
    'clasp-lock': `<rect x="-13" y="-6" width="26" height="20" rx="4" fill="${trim}" stroke="${INK}" stroke-width="1.7"/><path d="M-7 -6 V-12 A7 7 0 0 1 7 -12 V-6" fill="none" stroke="${INK}" stroke-width="4.5"/><path d="M-7 -6 V-12 A7 7 0 0 1 7 -12 V-6" fill="none" stroke="${trim}" stroke-width="2.2"/><circle cy="4" r="3" fill="${INK}"/>`,
    'glue-mend': `<rect x="-10" y="-4" width="20" height="18" rx="4" fill="${PAGE}" stroke="${INK}" stroke-width="1.5"/><rect x="-7" y="-10" width="14" height="6" rx="2" fill="${trim}" stroke="${INK}" stroke-width="1.2"/><path d="M-6 4 H6" stroke="#176447" stroke-width="3" stroke-linecap="round"/>`,
    'shelf-wall': `<rect x="-14" y="-18" width="28" height="36" rx="3" fill="#5a3f28" stroke="${INK}" stroke-width="1.7"/><rect x="-10" y="-14" width="6" height="12" fill="#7a2e2e" stroke="${INK}" stroke-width=".9"/><rect x="-3" y="-14" width="6" height="12" fill="#2b3f63" stroke="${INK}" stroke-width=".9"/><rect x="4" y="-14" width="6" height="12" fill="#2f5d50" stroke="${INK}" stroke-width=".9"/><line x1="-12" y1="1" x2="12" y2="1" stroke="${trim}" stroke-width="2.5"/><rect x="-9" y="4" width="18" height="10" rx="1" fill="${PAGE}" stroke="${INK}" stroke-width=".9"/>`,
  };
  const svg = map[defenseId];
  if (!svg) return '';
  return `<g class="gear gear-left ${upgraded ? 'gear-upgraded' : ''}" transform="translate(${gx} ${gy})">${glow}${svg}</g>`;
}

function backCloakSvg(defenseId, torso, trim, upgraded) {
  if (defenseId !== 'dust-jacket-cloak' || !torso) return '';
  const x = torso.x;
  const y = torso.y - torso.h * 0.42;
  // Low horizontal frames get a windswept trailing mantle instead of a floor-length cape.
  if (torso.w > torso.h * 1.45) {
    return `<g class="gear gear-cloak ${upgraded ? 'gear-upgraded' : ''}">
      <path d="M${x - 40} ${y - 6} Q${x + 12} ${y - 26} ${x + 56} ${y - 2} L${x - 62} ${y + 34} Q${x - 84} ${y + 12} ${x - 40} ${y - 6} Z" fill="#462b4f" stroke="${INK}" stroke-width="1.8"/>
      <path d="M${x - 32} ${y + 2} L${x - 54} ${y + 22}" stroke="${trim}" stroke-width="2" opacity=".75"/>
    </g>`;
  }
  return `<g class="gear gear-cloak ${upgraded ? 'gear-upgraded' : ''}">
    <path d="M${x - 42} ${y} Q${x} ${y - 8} ${x + 42} ${y} L${x + 62} ${y + 114} Q${x} ${y + 128} ${x - 62} ${y + 114} Z" fill="#462b4f" stroke="${INK}" stroke-width="1.8"/>
    <path d="M${x - 34} ${y + 6} L${x - 48} ${y + 106} M${x + 34} ${y + 6} L${x + 48} ${y + 106}" stroke="${trim}" stroke-width="2" opacity=".75"/>
  </g>`;
}

function laminateSheenSvg(defenseId, torso, upgraded) {
  if (defenseId !== 'laminate-coat' || !torso) return '';
  return `<g class="gear gear-laminate ${upgraded ? 'gear-upgraded' : ''}" opacity=".75">
    <ellipse cx="${torso.x}" cy="${torso.y}" rx="${torso.w * 0.66}" ry="${torso.h * 0.66}" fill="none" stroke="#b9f3ff" stroke-width="${upgraded ? 4 : 2.8}" stroke-dasharray="10 6" class="halo-glow"/>
  </g>`;
}

function ghostShape(p) {
  const shape = p.shape || 'book';
  if (shape === 'core' || shape === 'ring') return `<ellipse rx="${p.w / 2 + 3}" ry="${p.h / 2 + 3}" class="ghost-line"/>`;
  if (shape === 'dome') return `<path d="M${-p.w / 2} ${p.h / 2} Q${-p.w / 2} ${-p.h / 2} 0 ${-p.h / 2} Q${p.w / 2} ${-p.h / 2} ${p.w / 2} ${p.h / 2} Z" class="ghost-line"/>`;
  return `<rect x="${-p.w / 2 - 2}" y="${-p.h / 2 - 2}" width="${p.w + 4}" height="${p.h + 4}" rx="4" class="ghost-line"/>`;
}

const FALLEN_SPOTS = [
  [36, 0, -10], [284, 0, 11], [72, 3, 5], [248, 2, -7], [108, 4, 14], [212, 3, -13], [22, 4, 3], [298, 2, -4], [142, 4, -5], [178, 3, 7],
  [54, 2, 16], [266, 4, -15], [90, 1, -3], [230, 1, 4], [124, 2, 10], [196, 2, -10], [16, 3, 7], [304, 3, -7], [148, 1, 0], [172, 1, 0],
];

function defs(id, coreColor, trim, mood) {
  const glowCol = mood === 'alarm' ? '#ff4a4a' : coreColor;
  return `<defs>
    <radialGradient id="${id}-glow"><stop offset="0" stop-color="${glowCol}" stop-opacity=".95"/><stop offset=".5" stop-color="${glowCol}" stop-opacity=".3"/><stop offset="1" stop-color="${glowCol}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(trim, 0.32)}"/><stop offset=".5" stop-color="${trim}"/><stop offset="1" stop-color="${shade(trim, -0.35)}"/></linearGradient>
    <pattern id="${id}-map" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#efe0bd"/><path d="M0 7h14M7 0v14" stroke="#b99c66" stroke-width=".65"/><path d="M2 11 Q7 8 12 10" fill="none" stroke="#9c7e4c" stroke-width=".6"/></pattern>
  </defs>`;
}

/** Render a single slot (built part, ghost outline, or empty anchor). */
function renderSlot(slot, lay, o, trim, coreColor, id, missing) {
  const p = lay[slot];
  if (!p) return '';
  const bookId = o.parts[slot];
  const tf = `translate(${p.x} ${p.y})${p.r ? ` rotate(${p.r})` : ''}`;
  if (bookId && !missing.has(slot)) {
    const b = o.books[bookId];
    const color = b?.color || '#6b5a45';
    const cls = ['part', o.arriving === slot ? 'arriving' : '', o.snapped === slot ? 'snap-in' : ''].filter(Boolean).join(' ');
    return `<g class="${cls}" data-slot="${slot}" transform="${tf}"><g class="part-inner">${partBody(slot, p, color, trim, shortLabel(b), o.compact, coreColor, o.core, id)}</g></g>`;
  }
  if (o.ghost === slot) return `<g class="ghost" data-slot="${slot}" transform="${tf}">${ghostShape(p)}</g>`;
  return `<g class="empty-slot" data-slot="${slot}" transform="${tf}"></g>`;
}

/**
 * @param {object} o
 * @param {string|null} o.frame
 * @param {string|null} o.core
 * @param {string} o.trim
 * @param {string[]} [o.attacks]
 * @param {string[]} [o.defenses]
 * @param {string|null} [o.upgrade]
 * @param {Object<string,string>} o.parts slot -> bookId
 * @param {Object<string,object>} o.books id -> book
 * @param {string[]} [o.missing] slots knocked off (fights)
 * @param {string|null} [o.ghost] next slot to outline
 * @param {string} [o.mood]
 * @param {boolean} [o.compact] tiny preview (choice cards)
 * @param {string} [o.id] unique id for gradients
 * @param {string} [o.label] accessible label
 * @param {string|null} [o.arriving] slot that is mid-flight (hidden until it lands)
 * @param {string|null} [o.snapped] slot that just landed (snap animation)
 */
export function renderBot(o) {
  const id = o.id || 'bot';
  const { parts: lay, rods, extras, frontExtras, pivots } = layoutFor(o.frame);
  const trim = TRIM_BY_ID[o.trim]?.color || '#E4B64F';
  const coreColor = CORE_BY_ID[o.core]?.color || '#ffd76a';
  const missing = new Set(o.missing || []);
  const built = ALL_PARTS.filter((s) => o.parts[s] && !missing.has(s));
  const power = Math.min(1, built.length / 15);
  const mood = o.mood || 'asleep';
  const atk = o.attacks?.[0] || null;
  const def = o.defenses?.[0] || null;
  const up = o.upgrade || null;
  const slot = (s) => renderSlot(s, lay, o, trim, coreColor, id, missing);

  const skeleton = `<g class="skeleton">
    ${rods.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="rod"/>`).join('')}
    ${rods.map(([x1, y1, x2, y2]) => `<circle cx="${x1}" cy="${y1}" r="4.5" class="bolt"/><circle cx="${x2}" cy="${y2}" r="4.5" class="bolt"/>`).join('')}
  </g>`;

  const backLayer = `
    <g class="bot-back-layer">
      ${o.parts.torso && !missing.has('torso') ? backCloakSvg(def, lay.torso, trim, up && up === def) : ''}
      <g class="bot-wing-l" style="transform-origin:${pivots.wingL[0]}px ${pivots.wingL[1]}px">${slot('wingL')}</g>
      <g class="bot-wing-r" style="transform-origin:${pivots.wingR[0]}px ${pivots.wingR[1]}px">${slot('wingR')}</g>
      ${slot('back')}
      <g class="bot-tail" style="transform-origin:${lay.tail.x - 16}px ${lay.tail.y}px">${slot('tail')}</g>
      <g class="bot-ribbon-l" style="transform-origin:${lay.ribbonL.x}px ${lay.ribbonL.y - lay.ribbonL.h / 2}px">${slot('ribbonL')}</g>
      <g class="bot-ribbon-r" style="transform-origin:${lay.ribbonR.x}px ${lay.ribbonR.y - lay.ribbonR.h / 2}px">${slot('ribbonR')}</g>
    </g>`;

  const legsLayer = `
    <g class="bot-legs-layer">
      <g class="bot-leg-l">${slot('legL')}${slot('kneeL')}${slot('footL')}</g>
      <g class="bot-leg-r">${slot('legR')}${slot('kneeR')}${slot('footR')}</g>
    </g>`;

  const armL = `
    <g class="bot-arm-l" style="transform-origin:${pivots.armL[0]}px ${pivots.armL[1]}px">
      ${slot('armL')}${slot('padL')}${slot('handL')}
      ${o.parts.handL && !missing.has('handL') && !o.compact ? leftGearSvg(def, pivots.gearL, trim, up && up === def) : ''}
    </g>`;

  const torsoLayer = `
    <g class="bot-torso-layer">
      ${slot('base')}${slot('torso')}${slot('chest')}${slot('core')}
      ${o.parts.torso && !missing.has('torso') ? laminateSheenSvg(def, lay.torso, up && up === def) : ''}
    </g>`;

  const headLayer = `
    <g class="bot-head" style="transform-origin:${pivots.head[0]}px ${pivots.head[1]}px">
      ${slot('halo')}${slot('neck')}${slot('head')}${slot('lamp')}${slot('crest')}
    </g>`;

  const armR = `
    <g class="bot-arm-r" style="transform-origin:${pivots.armR[0]}px ${pivots.armR[1]}px">
      ${slot('armR')}${slot('padR')}${slot('handR')}
      ${o.parts.handR && !missing.has('handR') && !o.compact ? rightGearSvg(atk, pivots.gearR, trim, up && up === atk) : ''}
    </g>`;

  const c = lay.core;
  const aura = o.parts.core && !missing.has('core')
    ? `<circle cx="${c.x}" cy="${c.y}" r="${64 + power * 52}" fill="url(#${id}-glow)" opacity="${(0.28 + power * 0.62).toFixed(2)}" class="core-aura"/>`
    : '';

  const fallen = missing.size
    ? `<g class="bot-fallen-layer">${[...missing].map((s, i) => {
      const b = o.books[o.parts[s]];
      if (!b) return '';
      const [fx, dy, rot] = FALLEN_SPOTS[i % FALLEN_SPOTS.length];
      return `<g class="fallen" transform="translate(${fx} ${FLOOR - 9 - dy}) rotate(${rot})">${bookShape({ w: 38, h: 14 }, b.color, trim, '', true)}</g>`;
    }).join('')}</g>`
    : '';

  const label = o.label || describeBot(o);
  const frameCls = o.frame ? `frame-${o.frame}` : 'frame-generic';
  const cls = ['bot', frameCls, `mood-${mood}`, o.compact ? 'compact' : ''].filter(Boolean).join(' ');
  return `<svg class="${cls}" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="${esc(label)}" focusable="false">
    ${defs(id, coreColor, trim, mood)}
    <ellipse class="bot-shadow" cx="160" cy="${FLOOR - 2}" rx="${o.compact ? 94 : 112}" ry="10" fill="rgba(0,0,0,.4)"/>
    <g class="bot-root">
      ${aura}
      <g class="bot-body-rig">
        ${skeleton}
        ${extras && o.frame ? extras(id) : ''}
        ${backLayer}
        ${legsLayer}
        ${armL}
        ${torsoLayer}
        ${frontExtras && o.frame ? frontExtras(id) : ''}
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
