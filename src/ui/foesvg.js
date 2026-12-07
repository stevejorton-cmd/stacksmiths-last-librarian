// Animated, transparent-background storybook SVG rigs for Fight 1 (Dog-Ear)
// and Fight 2 (Chaos). Built to stand directly on the library arena floor
// facing the student's Stacksmith — zero static white square picture frames,
// zero readable text baked into art. Pure string output (no DOM).

import { esc } from './html.js';

const INK = '#241a11';
const PAGE = '#f5ead3';
const PAGE_SHADE = '#dfd0b0';
const PAGE_LINE = '#baa57e';
const WOOD = '#9b7b56';
const WOOD_DARK = '#765b3d';

function bookSlab(w, h, col, dark, band = '#d9b057') {
  const x = -w / 2;
  const y = -h / 2;
  const ch = Math.max(3.5, h * 0.25);
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.5" fill="${col}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="${x + 12}" y="${y + ch}" width="${w - 14}" height="${h - ch * 2}" rx="1" fill="${PAGE}" stroke="${INK}" stroke-width="1.1"/>
    <line x1="${x + 15}" y1="${y + h * 0.44}" x2="${x + w - 5}" y2="${y + h * 0.44}" stroke="${PAGE_LINE}" stroke-width="1"/>
    <line x1="${x + 15}" y1="${y + h * 0.62}" x2="${x + w - 5}" y2="${y + h * 0.62}" stroke="${PAGE_LINE}" stroke-width="1"/>
    <rect x="${x}" y="${y}" width="${w}" height="${ch + 1}" rx="2.5" fill="${col}" stroke="${INK}" stroke-width="1.3"/>
    <rect x="${x}" y="${y + h - ch}" width="${w}" height="${ch}" rx="2" fill="${dark}" stroke="${INK}" stroke-width="1.2"/>
    <rect x="${x}" y="${y}" width="13" height="${h}" rx="3" fill="${col}" stroke="${INK}" stroke-width="1.5"/>
    <rect x="${x + 10}" y="${y + 1}" width="2.5" height="${h - 2}" fill="${band}"/>`;
}

/** Dog-Ear: lopsided stack of mismatched books, ruler arms, loose ribbons, one big cartoon eye. */
export function renderDogEar({ mood = 'idle', forecast = null, id = 'dogear', label = 'Dog-Ear, a lopsided creature of mismatched books with one big eye.' } = {}) {
  const beaten = mood === 'beaten';
  const hit = mood === 'hit';
  const eyeScale = hit ? 'scale(1.18)' : '';
  const pupilShift = hit ? '0, 0' : '-4, 1';

  const rig = beaten
    ? `<g class="foe-defeated">
        <g transform="translate(112 316) rotate(-8)">${bookSlab(74, 22, '#7d5f77', '#584154')}</g>
        <g transform="translate(198 318) rotate(6)">${bookSlab(80, 22, '#5e6b7a', '#3f4a56')}</g>
        <g transform="translate(154 298) rotate(-4)">${bookSlab(72, 20, '#8d4d46', '#61332e')}</g>
        <g transform="translate(154 282) rotate(5)">${bookSlab(64, 18, '#7a756b', '#524e47')}</g>
        <path d="M90 278 Q106 266 122 276 Q104 286 90 278 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.4" class="drift-sheet"/>
        <path d="M210 264 Q228 254 244 266 Q226 274 210 264 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.4" class="drift-sheet"/>
        <path d="M148 256 Q164 244 180 254 Q162 264 148 256 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.4" class="drift-sheet"/>
      </g>`
    : `<g class="foe-body-rig">
        <!-- Trailing fluttering bookmark ribbons -->
        <g class="foe-ribbon" style="transform-origin:128px 218px">
          <path d="M128 218 Q102 248 112 278 L120 270 L126 280 Q124 248 136 220 Z" fill="${PAGE_SHADE}" stroke="${INK}" stroke-width="1.5"/>
        </g>
        <g class="foe-ribbon" style="transform-origin:206px 214px">
          <path d="M206 214 Q236 244 226 276 L218 268 L212 278 Q216 246 198 218 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.5"/>
        </g>

        <!-- Back wooden arm (holding flapping open mini-book, facing player on left) -->
        <g class="foe-arm-l" style="transform-origin:112px 156px">
          <rect x="74" y="150" width="44" height="16" rx="3" transform="rotate(-18 112 156)" fill="${WOOD}" stroke="${INK}" stroke-width="1.8"/>
          <rect x="64" y="168" width="16" height="40" rx="3" transform="rotate(24 72 178)" fill="${WOOD_DARK}" stroke="${INK}" stroke-width="1.8"/>
          <!-- Open mini-book in left hand -->
          <g class="foe-mini-book" transform="translate(52 154) rotate(-14)">
            <path d="M0 16 L-24 6 L-18 -20 L2 -10 Z" fill="#8f818d" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
            <path d="M0 16 L24 4 L20 -22 L2 -10 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
            <path d="M2 -10 Q14 -16 20 -22 M2 -4 Q14 -10 22 -14" fill="none" stroke="${PAGE_LINE}" stroke-width="1.1"/>
          </g>
        </g>

        <!-- Lopsided legs & stacked book feet -->
        <g class="foe-legs">
          <!-- Left leg: wooden peg on 3 stacked books -->
          <rect x="116" y="226" width="18" height="44" rx="2" transform="rotate(6 125 248)" fill="${WOOD}" stroke="${INK}" stroke-width="1.8"/>
          <g transform="translate(114 316) rotate(-2)">${bookSlab(70, 20, '#6c4f41', '#4a352b')}</g>
          <g transform="translate(116 296) rotate(3)">${bookSlab(64, 19, '#5c6678', '#3c4350')}</g>
          <g transform="translate(118 277) rotate(-4)">${bookSlab(60, 18, '#896658', '#5c4339')}</g>
          <!-- Right leg: bent wooden peg into tilted leather boot -->
          <rect x="184" y="226" width="18" height="58" rx="2" transform="rotate(-8 193 255)" fill="${WOOD}" stroke="${INK}" stroke-width="1.8"/>
          <g transform="translate(194 278) rotate(8)">${bookSlab(28, 34, '#7d5b44', '#523b2b')}</g>
          <g transform="translate(206 314) rotate(2)">${bookSlab(68, 22, '#7c5346', '#53352c')}</g>
        </g>

        <!-- Lopsided torso of mismatched books -->
        <g class="foe-torso">
          <!-- Bottom horizontal belt books -->
          <g transform="translate(160 232) rotate(3)">${bookSlab(112, 22, '#69526f', '#46354a', '#b93b3b')}</g>
          <g transform="translate(158 212) rotate(-2)">${bookSlab(120, 22, '#626c7c', '#404854', '#d9b057')}</g>
          <!-- Vertical book bundle -->
          <g transform="translate(112 162) rotate(-8)">
            <rect x="-20" y="-44" width="40" height="88" rx="4" fill="#7c6882" stroke="${INK}" stroke-width="2"/>
            <rect x="-14" y="-36" width="28" height="72" rx="2" fill="none" stroke="#d9b057" stroke-width="1.6"/>
          </g>
          <g transform="translate(142 162) rotate(-3)">
            <rect x="-15" y="-46" width="30" height="92" rx="3.5" fill="#827b73" stroke="${INK}" stroke-width="2"/>
            <rect x="-14" y="-32" width="28" height="4" fill="#d9b057"/><rect x="-14" y="24" width="28" height="4" fill="#d9b057"/>
          </g>
          <g transform="translate(170 162) rotate(5)">
            <rect x="-16" y="-48" width="32" height="96" rx="3.5" fill="#8a7284" stroke="${INK}" stroke-width="2"/>
            <rect x="-15" y="-34" width="30" height="4" fill="#d9b057"/><rect x="-15" y="28" width="30" height="4" fill="#d9b057"/>
          </g>
          <g transform="translate(198 164) rotate(9)">
            <rect x="-15" y="-44" width="30" height="88" rx="3.5" fill="#6d7989" stroke="${INK}" stroke-width="2"/>
            <rect x="-14" y="-28" width="28" height="4" fill="#d9b057"/><rect x="-14" y="24" width="28" height="4" fill="#d9b057"/>
          </g>
          <!-- Dog-eared torn page scraps peeking out -->
          <path d="M126 124 L118 110 L138 114 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.3"/>
          <path d="M196 196 L214 190 L208 208 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.3"/>
        </g>

        <!-- Front swinging wooden-ruler arm -->
        <g class="foe-arm-r" style="transform-origin:210px 156px">
          <rect x="206" y="148" width="48" height="16" rx="3" transform="rotate(36 210 156)" fill="${WOOD}" stroke="${INK}" stroke-width="1.8"/>
          <rect x="234" y="182" width="16" height="44" rx="3" transform="rotate(-12 242 204)" fill="${WOOD_DARK}" stroke="${INK}" stroke-width="1.8"/>
          <rect x="230" y="218" width="26" height="18" rx="4" fill="#7a5b44" stroke="${INK}" stroke-width="1.6"/>
          <rect x="231" y="234" width="6" height="12" rx="3" fill="${PAGE}" stroke="${INK}" stroke-width="1.3"/>
          <rect x="239" y="235" width="6" height="13" rx="3" fill="${PAGE}" stroke="${INK}" stroke-width="1.3"/>
          <rect x="247" y="234" width="6" height="12" rx="3" fill="${PAGE}" stroke="${INK}" stroke-width="1.3"/>
        </g>

        <!-- 3-Book Stacked Head with ONE BIG GOOGLY EYE -->
        <g class="foe-head" style="transform-origin:160px 112px">
          <g transform="translate(160 108) rotate(3)">${bookSlab(112, 22, '#5a6a82', '#3c4759', '#d9b057')}</g>
          <g transform="translate(158 84) rotate(-2)">${bookSlab(118, 28, '#8a8275', '#5e584e', '#d9b057')}</g>
          <g transform="translate(164 60) rotate(2)">${bookSlab(94, 20, '#8b4e49', '#5e3330', '#d9b057')}</g>
          <!-- Big expressive cartoon eye -->
          <g class="foe-eye" transform="translate(142 84) ${eyeScale}">
            <circle r="19" fill="#fffdf8" stroke="${INK}" stroke-width="2.4"/>
            <g class="foe-pupil" transform="translate(${pupilShift})">
              <circle r="10.5" fill="#18130e"/>
              <circle cx="-3.5" cy="-4" r="3.6" fill="#fffdf8"/>
            </g>
            <rect class="foe-lid" x="-20" y="-20" width="40" height="40" rx="19" fill="#8a8275" style="transform-origin:0px -20px"/>
          </g>
        </g>
      </g>`;

  return `<svg class="foe foe-dogear mood-${mood} ${forecast ? `tele-${forecast}` : ''}" viewBox="0 0 320 350" role="img" aria-label="${esc(label)}" focusable="false">
    <ellipse class="foe-shadow" cx="160" cy="330" rx="92" ry="11" fill="rgba(0,0,0,.38)"/>
    <g class="foe-root">${rig}</g>
  </svg>`;
}

/** Chaos: joyful mischievous whirlwind of swirling sheets, orbiting open books, ribbons & two big eyes. */
export function renderChaos({ mood = 'idle', forecast = null, id = 'chaos', label = 'Chaos, a playful whirlwind of swirling paper sheets, bookmark ribbons, and tumbling open books with two big eyes peeking out.' } = {}) {
  const beaten = mood === 'beaten';
  const hit = mood === 'hit';
  const pupilShift = hit ? '0, 0' : '-4, 0';

  const openBook = (col, dark, rot) => `
    <g transform="rotate(${rot})">
      <path d="M-2 18 L-28 24 L-26 -16 L-2 -10 Z" fill="${col}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-2 18 L22 24 L26 -14 L0 -10 Z" fill="${dark}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M0 16 L26 16 L30 -20 L2 -12 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M0 16 L20 12 L22 -22 L2 -12 Z" fill="#fff9eb" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M-2 18 V-10" stroke="${dark}" stroke-width="3.5"/>
      <path d="M6 -5 L17 -8 M6 1 L17 -2 M6 7 L16 4" stroke="${PAGE_LINE}" stroke-width="1.1"/>
      <path d="M-18 -6 L-8 -4 M-18 2 L-8 4" stroke="#e4c272" stroke-width="1.6" opacity=".7"/>
    </g>`;

  const looseSheet = (w, h, rot) => `
    <g transform="rotate(${rot})">
      <path d="M${-w / 2} ${-h / 2} Q0 ${-h / 2 - 4} ${w / 2} ${-h / 2 + 2} Q${w / 2 - 3} 0 ${w / 2 - 2} ${h / 2} Q0 ${h / 2 - 3} ${-w / 2 + 2} ${h / 2 + 2} Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.5"/>
      <path d="M${-w * 0.28} ${-h * 0.14} H${w * 0.24} M${-w * 0.28} ${h * 0.08} H${w * 0.18} M${-w * 0.28} ${h * 0.26} H${w * 0.22}" stroke="${PAGE_LINE}" stroke-width="1" stroke-linecap="round"/>
    </g>`;

  const rig = beaten
    ? `<g class="foe-defeated">
        <g transform="translate(104 314) rotate(-8)">${openBook('#c59b63', '#8a6638', -12)}</g>
        <g transform="translate(216 312) rotate(10)">${openBook('#6a7b91', '#455366', 14)}</g>
        <g transform="translate(158 318)"><g class="drift-sheet">${looseSheet(38, 26, -6)}</g></g>
        <g transform="translate(132 294)"><g class="drift-sheet">${looseSheet(32, 22, 12)}</g></g>
        <g transform="translate(188 290)"><g class="drift-sheet">${looseSheet(34, 24, -14)}</g></g>
        <g transform="translate(160 270)"><g class="drift-sheet">${looseSheet(28, 20, 4)}</g></g>
      </g>`
    : `<g class="foe-body-rig">
        <!-- Floating confetti sheets swirling above and beside the crown -->
        <g class="chaos-crown-sheets" style="transform-origin:160px 104px">
          <g transform="translate(66 106)">${looseSheet(26, 20, -28)}</g>
          <g transform="translate(106 54)">${looseSheet(30, 22, 16)}</g>
          <g transform="translate(198 58)">${looseSheet(34, 28, 12)}</g>
          <g transform="translate(258 102)">${looseSheet(28, 22, 34)}</g>
          <g transform="translate(76 204)">${looseSheet(22, 18, -36)}</g>
          <g transform="translate(248 214)">${looseSheet(24, 18, 24)}</g>
        </g>

        <!-- Streaming silk bookmark ribbons -->
        <g class="chaos-ribbon" style="transform-origin:112px 134px">
          <path d="M112 134 Q78 138 56 172 L68 168 L72 180 Q92 152 122 146 Z" fill="#8b768f" stroke="${INK}" stroke-width="1.6"/>
        </g>
        <g class="chaos-ribbon" style="transform-origin:208px 130px">
          <path d="M208 130 Q242 138 264 128 L254 140 L266 148 Q236 156 202 142 Z" fill="#b46c6d" stroke="${INK}" stroke-width="1.6"/>
        </g>
        <g class="chaos-ribbon" style="transform-origin:132px 238px">
          <path d="M132 238 Q108 260 118 286 L126 276 L134 284 Q126 260 144 244 Z" fill="#707f95" stroke="${INK}" stroke-width="1.6"/>
        </g>
        <g class="chaos-ribbon" style="transform-origin:188px 240px">
          <path d="M188 240 Q212 260 232 254 L222 264 L230 272 Q204 274 180 250 Z" fill="#bc7566" stroke="${INK}" stroke-width="1.6"/>
        </g>

        <!-- Funnel tornado body built from layered swirling cream paper bands -->
        <!-- Bottom tip swirl -->
        <g class="chaos-ring-b" style="transform-origin:160px 300px">
          <path d="M148 278 Q174 284 176 296 Q178 308 158 318 Q172 316 174 324 Q158 330 150 318 Q166 308 164 298 Q154 292 144 288 Z" fill="${PAGE_SHADE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M138 268 Q166 276 186 270 Q192 280 174 288 Q152 292 140 282 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.8"/>
        </g>

        <!-- Lower funnel rings -->
        <g class="chaos-ring-a" style="transform-origin:160px 248px">
          <path d="M122 236 Q162 248 200 236 Q208 250 188 260 Q156 270 128 256 Z" fill="${PAGE_SHADE}" stroke="${INK}" stroke-width="1.8"/>
          <path d="M112 214 Q162 230 212 214 Q218 230 198 242 Q156 254 118 236 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.8"/>
          <path d="M134 226 Q164 234 196 226" fill="none" stroke="${PAGE_LINE}" stroke-width="1.4"/>
        </g>

        <!-- Mid funnel rings (swirling behind/around the eyes) -->
        <g class="chaos-ring-b" style="transform-origin:160px 186px">
          <path d="M98 184 Q160 206 224 184 Q232 202 208 216 Q160 232 110 212 Z" fill="${PAGE_SHADE}" stroke="${INK}" stroke-width="1.9"/>
          <path d="M92 158 Q160 182 230 158 Q238 178 214 192 Q160 208 102 186 Z" fill="${PAGE}" stroke="${INK}" stroke-width="1.9"/>
          <path d="M112 174 Q160 188 212 172" fill="none" stroke="${PAGE_LINE}" stroke-width="1.4"/>
          <!-- Inner ribbon weaving through the swirl -->
          <path d="M138 192 Q168 206 164 234 L152 228 Q154 208 132 198 Z" fill="#b47582" stroke="${INK}" stroke-width="1.4"/>
        </g>

        <!-- Upper swirling crown funnel -->
        <g class="chaos-ring-a" style="transform-origin:160px 116px">
          <ellipse cx="160" cy="108" rx="84" ry="28" fill="${PAGE_SHADE}" stroke="${INK}" stroke-width="2"/>
          <ellipse cx="160" cy="104" rx="68" ry="18" fill="#d4c3a2" stroke="${INK}" stroke-width="1.5"/>
          <ellipse cx="160" cy="104" rx="44" ry="10" fill="#c1ae8c" stroke="${INK}" stroke-width="1.2"/>
          <path d="M78 112 Q160 144 242 112 Q248 136 226 150 Q160 174 94 150 Q72 136 78 112 Z" fill="${PAGE}" stroke="${INK}" stroke-width="2"/>
          <path d="M88 128 Q160 154 232 128" fill="none" stroke="${PAGE_LINE}" stroke-width="1.6"/>
          <path d="M102 142 Q160 162 218 142" fill="none" stroke="${PAGE_LINE}" stroke-width="1.3"/>
          <!-- Ribbon tucked over the top rim -->
          <path d="M136 108 Q126 122 124 142 L134 136 L142 144 Q142 124 148 110 Z" fill="#9c6a80" stroke="${INK}" stroke-width="1.5"/>
        </g>

        <!-- Two playful peeking cartoon eyes (slightly mismatched & mischievous!) -->
        <g class="foe-eye chaos-eyes" transform="translate(158 156)">
          <!-- Left eye -->
          <g transform="translate(-18 2)">
            <circle r="15" fill="#fffdf8" stroke="${INK}" stroke-width="2.2"/>
            <g class="foe-pupil" transform="translate(${pupilShift})">
              <circle r="7.5" fill="#18130e"/>
              <circle cx="-2.4" cy="-2.8" r="2.6" fill="#fffdf8"/>
            </g>
            <rect class="foe-lid" x="-16" y="-16" width="32" height="32" rx="15" fill="${PAGE_SHADE}" style="transform-origin:0px -16px"/>
          </g>
          <!-- Right eye -->
          <g transform="translate(16 -1)">
            <circle r="16.5" fill="#fffdf8" stroke="${INK}" stroke-width="2.2"/>
            <g class="foe-pupil" transform="translate(${pupilShift})">
              <circle r="8.2" fill="#18130e"/>
              <circle cx="-2.6" cy="-3" r="2.8" fill="#fffdf8"/>
            </g>
            <rect class="foe-lid" x="-18" y="-18" width="36" height="36" rx="17" fill="${PAGE_SHADE}" style="transform-origin:0px -18px"/>
          </g>
          <!-- Cheeky loose sheet tucked beside left eye -->
          <g transform="translate(-44 10)">${looseSheet(26, 30, -22)}</g>
        </g>

        <!-- Two orbiting open hardcover books tumbling around the whirlwind -->
        <g transform="translate(106 224)">
          <g class="chaos-orbit-l">${openBook('#c59b63', '#8a6638', -24)}</g>
        </g>
        <g transform="translate(214 194)">
          <g class="chaos-orbit-r">${openBook('#6a7b91', '#455366', 22)}</g>
        </g>

        <!-- Motion swooshes -->
        <path d="M58 134 Q52 152 62 168 M262 156 Q270 172 260 186 M124 294 Q158 308 200 288" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
      </g>`;

  return `<svg class="foe foe-chaos mood-${mood} ${forecast ? `tele-${forecast}` : ''}" viewBox="0 0 320 350" role="img" aria-label="${esc(label)}" focusable="false">
    <ellipse class="foe-shadow" cx="160" cy="332" rx="76" ry="10" fill="rgba(0,0,0,.34)"/>
    <g class="foe-root">${rig}</g>
  </svg>`;
}

export function renderFoe(fightNum, opts = {}) {
  return Number(fightNum) === 2 ? renderChaos(opts) : renderDogEar(opts);
}
