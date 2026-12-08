// Offline Collectible Bot Card PNG exporter. Renders the live SVG Stacksmith
// (with all embedded hand-painted gouache WebP sprites) and full card metadata
// onto a 2x retina HTML5 Canvas and triggers a local PNG download — zero
// external URLs or server calls.

import { FRAME_BY_ID, CORE_BY_ID, ATTACK_BY_ID, DEFENSE_BY_ID, TRIM_BY_ID, typeName, styleName } from '../data/automaton.js';
import { ALL_PARTS, totalBooksBuilt, botSerial } from '../logic/build.js';
import { shortLabel } from './botsvg.js';

async function urlToDataURI(url) {
  if (!url || url.startsWith('data:')) return url;
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read sprite'));
    r.readAsDataURL(blob);
  });
}

async function svgToImage(svgEl) {
  const clone = svgEl.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', '640');
  clone.setAttribute('height', '700');
  // Eyelids are hidden via external CSS (.eye-lid); strip them on standalone SVG rasterization so eyes stay open.
  for (const lid of clone.querySelectorAll('.eye-lid')) lid.remove();
  // Ensure every embedded <image href="..."> is an inline data URI so the canvas stays untainted.
  const imgs = [...clone.querySelectorAll('image')];
  for (const im of imgs) {
    const href = im.getAttribute('href') || im.getAttribute('xlink:href');
    if (href && !href.startsWith('data:')) {
      try {
        const data = await urlToDataURI(href);
        im.setAttribute('href', data);
      } catch { /* keep original if unavailable */ }
    }
  }
  const xml = new XMLSerializer().serializeToString(clone);
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not rasterize bot art'));
    img.src = svgUrl;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, cy); cy += lineH; }
  return cy;
}

export async function downloadBotCardPNG({ svgEl, build, books }) {
  const W = 1440;
  const H = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const trimObj = TRIM_BY_ID[build.trim] || { name: 'Brass', color: '#E4B64F' };
  const trim = trimObj.color;
  const frame = FRAME_BY_ID[build.frame];
  const core = CORE_BY_ID[build.core];

  // Outer card background (warm parchment gradient + trim border)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const grad = ctx.createLinearGradient(0, 0, 120, H);
  grad.addColorStop(0, '#fffdf5');
  grad.addColorStop(0.5, '#FAF1DF');
  grad.addColorStop(1, '#ede0c2');
  roundRect(ctx, 20, 20, W - 40, H - 40, 36);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = trim;
  ctx.stroke();

  // Inner antique filigree border
  roundRect(ctx, 38, 38, W - 76, H - 76, 24);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c9b48a';
  ctx.stroke();

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6B4828';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('STACKSMITH COLLECTIBLE BOT CARD', W / 2, 86);

  ctx.fillStyle = '#16392F';
  ctx.font = '700 58px Georgia, "Times New Roman", serif';
  ctx.fillText(build.name || 'Unnamed Stacksmith', W / 2, 148);

  ctx.fillStyle = '#6B4828';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(typeName(build.frame, build.core), W / 2, 184);

  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 206);
  ctx.lineTo(W - 64, 206);
  ctx.stroke();

  // Left portrait frame
  const px = 68;
  const py = 232;
  const pw = 490;
  const ph = 530;
  const pGrad = ctx.createRadialGradient(px + pw / 2, py + ph / 2, 30, px + pw / 2, py + ph / 2, 320);
  pGrad.addColorStop(0, '#334e44');
  pGrad.addColorStop(0.55, '#1c3029');
  pGrad.addColorStop(1, '#0f1b17');
  roundRect(ctx, px, py, pw, ph, 24);
  ctx.fillStyle = pGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = trim;
  ctx.stroke();

  if (svgEl) {
    try {
      const botImg = await svgToImage(svgEl);
      const scale = Math.min((pw - 24) / 640, (ph - 24) / 700);
      const dw = 640 * scale;
      const dh = 700 * scale;
      ctx.drawImage(botImg, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    } catch { /* fallback without portrait */ }
  }

  // Right details column
  const rx = 594;
  const rw = W - rx - 70;
  ctx.textAlign = 'left';
  let y = 270;

  if (build.attacks[0] && build.defenses[0]) {
    ctx.fillStyle = '#1E1B16';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('Guard style: ', rx, y);
    const lw = ctx.measureText('Guard style: ').width;
    ctx.fillStyle = '#16392F';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(styleName(build.attacks[0], build.defenses[0]), rx + lw, y);
    y += 42;
  }

  if (frame) {
    ctx.fillStyle = '#1E1B16';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    y = wrapText(ctx, `Form trick (${frame.trait}): ${frame.does}`, rx, y, rw, 31) + 12;
  }
  if (core) {
    ctx.fillStyle = '#1E1B16';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    const desc = core.does.replace(/^Power Move:\s*/, '');
    y = wrapText(ctx, `Power Move (${core.special}): ${desc[0].toUpperCase()}${desc.slice(1)}`, rx, y, rw, 31) + 16;
  }

  // Moves list
  const moves = [
    ...build.attacks.map((id) => ({ kind: 'strike', m: ATTACK_BY_ID[id], up: build.upgrade === id })),
    ...build.defenses.map((id) => ({ kind: 'defense', m: DEFENSE_BY_ID[id], up: build.upgrade === id })),
  ];
  for (const mv of moves) {
    const col = mv.kind === 'strike' ? '#8B1E24' : '#16392F';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(rx + 12, y - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1B16';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    const label = mv.up ? mv.m.up : mv.m.name;
    ctx.fillText(label, rx + 32, y);
    if (mv.up) {
      const tw = ctx.measureText(label).width;
      const bx = rx + 44 + tw;
      roundRect(ctx, bx, y - 22, 136, 28, 14);
      ctx.fillStyle = '#E4B64F';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#3B2A04';
      ctx.stroke();
      ctx.fillStyle = '#3B2A04';
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINAL FORM', bx + 68, y - 3);
      ctx.textAlign = 'left';
    }
    y += 40;
  }

  // Trim & serial footer inside right column
  const metaY = Math.max(y + 18, 728);
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx, metaY - 26);
  ctx.lineTo(W - 70, metaY - 26);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#1E1B16';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Trim: ${trimObj.name}`, rx, metaY + 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#16392F';
  ctx.font = '700 22px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(botSerial(build), W - 70, metaY + 6);

  // Bottom built books strip
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 792);
  ctx.lineTo(W - 64, 792);
  ctx.stroke();

  const ids = ALL_PARTS.map((s) => build.parts[s]).filter(Boolean);
  const totalBooks = totalBooksBuilt(build);
  ctx.fillStyle = '#1E1B16';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Built from ${totalBooks} books organized in one night (${ids.length} bound parts):`, 68, 830);

  let cx = 68;
  let cy = 846;
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  for (const id of ids) {
    const b = books[id];
    const lbl = shortLabel(b) || id;
    const chipW = Math.ceil(ctx.measureText(lbl).width) + 34;
    if (cx + chipW > W - 68) {
      cx = 68;
      cy += 42;
    }
    roundRect(ctx, cx, cy, chipW, 32, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c9b48a';
    ctx.stroke();
    ctx.fillStyle = b?.color || '#555';
    ctx.fillRect(cx + 1, cy + 1, 14, 30);
    ctx.fillStyle = '#1E1B16';
    ctx.fillText(lbl, cx + 22, cy + 22);
    cx += chipW + 8;
  }

  const slug = String(build.name || 'stacksmith').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'stacksmith';
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${slug}-bot-card.png`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 120);
  return `${slug}-bot-card.png`;
}
