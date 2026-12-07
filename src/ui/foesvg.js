// Articulated multi-part hand-painted Studio Ghibli gouache rigs for Fight 1
// (Dog-Ear) and Fight 2 (Chaos). Every limb, head, eye, vortex layer, and
// orbiting open storybook is an independent transparent WebP bone inside a
// 320x350 SVG stage, animated cleanly via CSS keyframes and WAAPI combat FX.

import { esc } from './html.js';
import { sprite } from './sprites.js';

/** Fight 1: Dog-Ear — 6 detached painted gouache parts (head, torso, 2 ruler arms, 2 stomping book-pile legs). */
export function renderDogEar({ mood = 'idle', forecast = null, id = 'dogear', label = 'Dog-Ear, a lopsided creature of mismatched painted books with one big eye.' } = {}) {
  const beaten = mood === 'beaten';
  const rig = beaten
    ? `<g class="foe-defeated">
        <image href="${sprite('foe-dogear-beaten')}" x="56" y="214" width="208" height="124" preserveAspectRatio="xMidYMid meet"/>
      </g>`
    : `<g class="foe-body-rig">
        <!-- Independent alternating stomping legs -->
        <g class="foe-leg-l" style="transform-origin:132px 232px">
          <image href="${sprite('foe-dogear-leg-l')}" x="96" y="220" width="60" height="114" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g class="foe-leg-r" style="transform-origin:188px 232px">
          <image href="${sprite('foe-dogear-leg-r')}" x="158" y="220" width="72" height="114" preserveAspectRatio="xMidYMid meet"/>
        </g>

        <!-- Back swinging wooden-ruler arm holding open illustrated book (mirrored to face player on left) -->
        <g class="foe-arm-l" style="transform-origin:112px 158px">
          <g transform="translate(116 142) scale(-1 1)">
            <image href="${sprite('foe-dogear-arm-l')}" x="-8" y="-26" width="114" height="76" preserveAspectRatio="xMidYMid meet"/>
          </g>
        </g>

        <!-- Crooked bookmark-tied antique leather book torso -->
        <g class="foe-torso" style="transform-origin:160px 186px">
          <image href="${sprite('foe-dogear-torso')}" x="88" y="124" width="146" height="116" preserveAspectRatio="xMidYMid meet"/>
        </g>

        <!-- Front swinging wooden-ruler arm with paper fingers -->
        <g class="foe-arm-r" style="transform-origin:204px 160px">
          <image href="${sprite('foe-dogear-arm-r')}" x="192" y="130" width="110" height="74" preserveAspectRatio="xMidYMid meet"/>
        </g>

        <!-- 4-Book Stacked Head with peeking googly cartoon eye + natural blink lid -->
        <g class="foe-head" style="transform-origin:160px 128px">
          <image href="${sprite('foe-dogear-head')}" x="90" y="26" width="138" height="120" preserveAspectRatio="xMidYMid meet"/>
          <ellipse class="foe-lid" cx="169" cy="92" rx="14" ry="13" fill="#c79546" stroke="#241a11" stroke-width="1.5" style="transform-origin:169px 80px"/>
        </g>
      </g>`;

  return `<svg class="foe foe-dogear mood-${mood} ${forecast ? `tele-${forecast}` : ''}" viewBox="0 0 320 350" role="img" aria-label="${esc(label)}" focusable="false">
    <ellipse class="foe-shadow" cx="160" cy="332" rx="92" ry="11" fill="rgba(12,7,3,.46)"/>
    <g class="foe-root">${rig}</g>
  </svg>`;
}

/** Fight 2: Chaos — 6 independently animated painted gouache whirlwind layers & orbiting illustrated storybooks. */
export function renderChaos({ mood = 'idle', forecast = null, id = 'chaos', label = 'Chaos, a playful whirlwind of swirling painted paper sheets, colorful ribbons, and orbiting open storybooks with two big curious eyes.' } = {}) {
  const beaten = mood === 'beaten';
  const rig = beaten
    ? `<g class="foe-defeated">
        <g transform="translate(96 292) rotate(-8)"><image href="${sprite('foe-chaos-book1')}" x="-56" y="-40" width="112" height="80" preserveAspectRatio="xMidYMid meet"/></g>
        <g transform="translate(216 294) rotate(7)"><image href="${sprite('foe-chaos-book2')}" x="-56" y="-42" width="112" height="84" preserveAspectRatio="xMidYMid meet"/></g>
        <g transform="translate(158 268)"><g class="drift-sheet"><path d="M-18 -10 Q0 -16 18 -8 Q15 6 16 12 Q0 8 -16 12 Z" fill="#FAF1DF" stroke="#241a11" stroke-width="1.5"/></g></g>
        <g transform="translate(132 246)"><g class="drift-sheet"><path d="M-14 -8 Q0 -13 14 -6 Q12 5 13 9 Q0 6 -13 9 Z" fill="#f2e2be" stroke="#241a11" stroke-width="1.4"/></g></g>
      </g>`
    : `<g class="foe-body-rig">
        <!-- Bottom pointed swirling paper vortex tip -->
        <g class="chaos-ring-b chaos-tip" style="transform-origin:160px 272px">
          <image href="${sprite('foe-chaos-tip')}" x="96" y="218" width="128" height="116" preserveAspectRatio="xMidYMid meet"/>
        </g>

        <!-- Mid tapered ribbon-wrapped vortex funnel -->
        <g class="chaos-ring-a chaos-mid" style="transform-origin:160px 192px">
          <image href="${sprite('foe-chaos-mid')}" x="68" y="132" width="184" height="122" preserveAspectRatio="xMidYMid meet"/>
        </g>

        <!-- Wide upper illustrated-page spinning crown -->
        <g class="chaos-crown-sheets chaos-crown" style="transform-origin:160px 104px">
          <image href="${sprite('foe-chaos-crown')}" x="48" y="18" width="224" height="162" preserveAspectRatio="xMidYMid meet"/>
        </g>

        <!-- Big playful peeking cartoon eyes on curled paper fold + blink lids -->
        <g class="chaos-eyes" style="transform-origin:160px 150px">
          <image href="${sprite('foe-chaos-eyes')}" x="106" y="112" width="108" height="78" preserveAspectRatio="xMidYMid meet"/>
          <ellipse class="foe-lid" cx="144" cy="160" rx="13" ry="13" fill="#f2e2be" style="transform-origin:144px 148px"/>
          <ellipse class="foe-lid" cx="177" cy="158" rx="13" ry="13" fill="#f2e2be" style="transform-origin:177px 146px"/>
        </g>

        <!-- Two orbiting painted open illustrated storybooks -->
        <g transform="translate(68 220)">
          <g class="chaos-orbit-l">
            <image href="${sprite('foe-chaos-book1')}" x="-50" y="-36" width="100" height="72" preserveAspectRatio="xMidYMid meet"/>
          </g>
        </g>
        <g transform="translate(248 186)">
          <g class="chaos-orbit-r">
            <image href="${sprite('foe-chaos-book2')}" x="-48" y="-38" width="96" height="74" preserveAspectRatio="xMidYMid meet"/>
          </g>
        </g>
      </g>`;

  return `<svg class="foe foe-chaos mood-${mood} ${forecast ? `tele-${forecast}` : ''}" viewBox="0 0 320 350" role="img" aria-label="${esc(label)}" focusable="false">
    <ellipse class="foe-shadow" cx="160" cy="332" rx="82" ry="10" fill="rgba(12,7,3,.42)"/>
    <g class="foe-root">${rig}</g>
  </svg>`;
}

export function renderFoe(fightNum, opts = {}) {
  return Number(fightNum) === 2 ? renderChaos(opts) : renderDogEar(opts);
}
