// Ashen Banner — canvas rendering: a dusk battlefield with painted terrain,
// rim-lit unit sprites, glowing overlays and juicy combat effects.
import { COLS, ROWS, TILE, CLASSES, BONDS, faceFor } from './config.js';
import { key } from './rules.js';

function hash(x, y, n = 0) {
  let h = (x * 374761393 + y * 668265263 + n * 974634211) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

const GROUND = {
  '.': ['#55763c', '#5f8143'], 'f': ['#3d5c33', '#45663a'], 'h': ['#7d7c54', '#8a885e'],
  'w': ['#24506e', '#2b5f80'], 'b': ['#8a7a66', '#96856e'], 'F': ['#6e6252', '#786a58'],
  'r': ['#605c4c', '#6a6654'],
};

function tileBase(ctx, state, x, y) {
  const px = x * TILE, py = y * TILE, t = state.map[y][x];
  const [a, b] = GROUND[t];
  ctx.fillStyle = (x + y) % 2 ? a : b;
  ctx.fillRect(px, py, TILE, TILE);
  // per-tile tonal patch so the meadow never looks like a chessboard
  const v = hash(x, y, 77);
  ctx.fillStyle = v > 0.5 ? `rgba(255,214,140,${(v - 0.5) * 0.13})` : `rgba(18,26,40,${(0.5 - v) * 0.15})`;
  ctx.beginPath();
  ctx.ellipse(px + 14 + hash(x, y, 78) * 44, py + 14 + hash(y, x, 79) * 44, 26, 15, hash(x, y, 80) * 3, 0, 7);
  ctx.fill();
  return t;
}

function grassDetail(ctx, x, y) {
  const px = x * TILE, py = y * TILE;
  // painted ground texture: earth speckles + worn dirt flecks
  for (let i = 0; i < 14; i++) {
    const sx = px + 4 + hash(x, y, i + 110) * 64, sy = py + 4 + hash(y, x, i + 130) * 64;
    ctx.fillStyle = i % 3 ? 'rgba(24,40,20,0.28)' : 'rgba(214,190,130,0.20)';
    ctx.beginPath(); ctx.ellipse(sx, sy, 2.6 + hash(x, y, i + 150) * 3.4, 1.5, hash(x, y, i) * 3, 0, 7); ctx.fill();
  }
  ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const gx = px + 6 + hash(x, y, i + 40) * 60, gy = py + 10 + hash(y, x, i + 50) * 54;
    ctx.strokeStyle = i % 3 ? 'rgba(30,52,26,0.55)' : 'rgba(168,196,110,0.5)';
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 6, gx + 5, gy - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx + 4, gy);
    ctx.quadraticCurveTo(gx + 5, gy - 5, gx + 9, gy - 7); ctx.stroke();
  }
  if (hash(x, y, 61) > 0.72) { // dusk wildflowers
    for (let i = 0; i < 4; i++) {
      const fx = px + 12 + hash(x, y, i + 62) * 48, fy = py + 14 + hash(y, x, i + 66) * 44;
      ctx.fillStyle = ['#f2c14e', '#e88bb0', '#f3e9d2'][i % 3];
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(fx, fy, 1, 0, 7); ctx.fill();
    }
  }
}

function waterDetail(ctx, state, x, y, time) {
  const px = x * TILE, py = y * TILE;
  const g = ctx.createLinearGradient(px, py, px, py + TILE);
  g.addColorStop(0, 'rgba(96,164,205,0.35)'); g.addColorStop(0.5, 'rgba(30,80,115,0.10)');
  g.addColorStop(1, 'rgba(16,44,74,0.38)');
  ctx.fillStyle = g; ctx.fillRect(px, py, TILE, TILE);
  // sunset glitter path
  for (let i = 0; i < 7; i++) {
    const sx = px + 8 + hash(x, y, i + 90) * 56;
    const sy = py + 8 + ((hash(y, x, i + 95) * 56 + time / 90) % 56);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time / 480 + i * 1.7 + x));
    ctx.fillStyle = `rgba(255,196,110,${0.5 * tw})`;
    ctx.fillRect(sx, sy, 7 + hash(x, y, i) * 9, 2);
  }
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wy = py + 16 + i * 20 + Math.sin(time / 700 + x + i) * 2.5;
    ctx.strokeStyle = 'rgba(190,230,255,0.55)';
    ctx.beginPath(); ctx.moveTo(px + 7, wy);
    ctx.quadraticCurveTo(px + 25, wy - 6, px + 42, wy);
    ctx.quadraticCurveTo(px + 54, wy + 5, px + 65, wy); ctx.stroke();
  }
  // foam where water meets land
  ctx.fillStyle = 'rgba(230,245,255,0.5)';
  const land = (dx, dy) => {
    const nx = x + dx, ny = y + dy;
    return nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || state.map[ny][nx] !== 'w';
  };
  if (land(-1, 0)) for (let i = 0; i < 5; i++) ctx.fillRect(px + 1, py + 6 + i * 14 + Math.sin(time / 500 + i) * 2, 3, 7);
  if (land(1, 0)) for (let i = 0; i < 5; i++) ctx.fillRect(px + TILE - 4, py + 6 + i * 14 + Math.cos(time / 500 + i) * 2, 3, 7);
  if (land(0, -1)) ctx.fillRect(px, py + 1, TILE, 3);
  if (land(0, 1)) ctx.fillRect(px, py + TILE - 4, TILE, 3);
}

function bridgeDetail(ctx, x, y) {
  const px = x * TILE, py = y * TILE;
  ctx.fillStyle = '#6d5a40'; ctx.fillRect(px, py, TILE, TILE);
  for (let i = 0; i < 5; i++) {
    const py2 = py + 3 + i * 14;
    const g = ctx.createLinearGradient(px, py2, px, py2 + 12);
    g.addColorStop(0, '#a0845e'); g.addColorStop(1, '#7d6547');
    ctx.fillStyle = g; ctx.fillRect(px + 4, py2, TILE - 8, 11);
    ctx.fillStyle = 'rgba(40,28,16,0.8)';
    ctx.beginPath(); ctx.arc(px + 11, py2 + 5.5, 1.8, 0, 7); ctx.arc(px + TILE - 11, py2 + 5.5, 1.8, 0, 7); ctx.fill();
  }
  // rails + posts with lantern glow
  ctx.fillStyle = '#4e3b26'; ctx.fillRect(px, py, 7, TILE); ctx.fillRect(px + TILE - 7, py, 7, TILE);
  ctx.fillStyle = '#63492c'; ctx.fillRect(px + 1, py, 5, TILE); ctx.fillRect(px + TILE - 6, py, 5, TILE);
  for (const lx of [px + 3.5, px + TILE - 3.5]) {
    const glow = ctx.createRadialGradient(lx, py + 10, 1, lx, py + 10, 17);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, py + 10, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(lx, py + 10, 3.2, 0, 7); ctx.fill();
  }
}

function hillDetail(ctx, x, y) {
  const px = x * TILE, py = y * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(px + 38, py + 62, 27, 7, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(px + 8, py + 58, px + 40, py + 12);
  g.addColorStop(0, '#5d5a40'); g.addColorStop(0.55, '#8a865e'); g.addColorStop(1, '#a39d70');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(px + 7, py + 60); ctx.lineTo(px + 36, py + 13); ctx.lineTo(px + 65, py + 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,110,0.30)'; // sunlit face
  ctx.beginPath(); ctx.moveTo(px + 36, py + 13); ctx.lineTo(px + 65, py + 60); ctx.lineTo(px + 40, py + 60); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,56,36,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(px + 20, py + 42); ctx.quadraticCurveTo(px + 36, py + 36, px + 52, py + 42); ctx.stroke();
  ctx.fillStyle = 'rgba(246,240,218,0.95)';
  ctx.beginPath(); ctx.moveTo(px + 28, py + 26); ctx.lineTo(px + 36, py + 13); ctx.lineTo(px + 44, py + 26);
  ctx.lineTo(px + 39, py + 22); ctx.lineTo(px + 35, py + 27); ctx.lineTo(px + 31, py + 22); ctx.closePath(); ctx.fill();
}

function rubbleDetail(ctx, x, y) {
  const px = x * TILE, py = y * TILE;
  for (let i = 0; i < 6; i++) {
    const rx = px + 9 + hash(x, y, i + 20) * 46, ry = py + 16 + hash(y, x, i + 30) * 42, s = 0.8 + hash(x, y, i + 35) * 0.7;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(rx + 8 * s, ry + 7 * s, 11 * s, 3.5 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = i % 2 ? '#8a877a' : '#7d7a6e';
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 11 * s, ry - 8 * s); ctx.lineTo(rx + 20 * s, ry + 2 * s);
    ctx.lineTo(rx + 6 * s, ry + 8 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,0.35)';
    ctx.beginPath(); ctx.moveTo(rx + 11 * s, ry - 8 * s); ctx.lineTo(rx + 20 * s, ry + 2 * s); ctx.lineTo(rx + 11 * s, ry + 1); ctx.closePath(); ctx.fill();
  }
}

function fortDetail(ctx, x, y, time) {
  const px = x * TILE, py = y * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(px + 9, py + 13, TILE - 12, TILE - 10);
  const g = ctx.createLinearGradient(px, py, px, py + TILE);
  g.addColorStop(0, '#9a8a70'); g.addColorStop(1, '#77694f');
  ctx.fillStyle = g; ctx.fillRect(px + 6, py + 8, TILE - 12, TILE - 14);
  ctx.strokeStyle = 'rgba(52,42,28,0.55)'; ctx.lineWidth = 1.4;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath(); ctx.moveTo(px + 6, py + 20 + r * 12); ctx.lineTo(px + TILE - 6, py + 20 + r * 12); ctx.stroke();
    for (let cix = 0; cix < 3; cix++) {
      const bx = px + 18 + cix * 18 + (r % 2) * 8;
      ctx.beginPath(); ctx.moveTo(bx, py + 8 + r * 12); ctx.lineTo(bx, py + 20 + r * 12); ctx.stroke();
    }
  }
  ctx.fillStyle = '#6e604e';
  for (let i = 0; i < 4; i++) { ctx.fillRect(px + 8 + i * 15, py + 3, 10, 10); ctx.fillRect(px + 8 + i * 15, py + TILE - 15, 10, 10); }
  ctx.fillStyle = 'rgba(255,200,120,0.28)'; ctx.fillRect(px + 6, py + 8, TILE - 12, 4);
  // tattered banner + torch — the warband's torn sigil, our signature motif
  ctx.strokeStyle = '#4e3b26'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(px + 36, py + 26); ctx.lineTo(px + 36, py + 6); ctx.stroke();
  ctx.fillStyle = '#8c2b2b';
  const wave = Math.sin(time / 420 + x) * 2;
  ctx.beginPath(); ctx.moveTo(px + 36, py + 6); ctx.lineTo(px + 53, py + 9 + wave);
  ctx.lineTo(px + 46, py + 12 + wave); ctx.lineTo(px + 52, py + 15 + wave);
  ctx.lineTo(px + 36, py + 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(243,233,210,0.9)'; ctx.font = 'bold 8px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('☠', px + 42, py + 14 + wave * 0.6);
  const flick = 0.75 + Math.sin(time / 130 + x * 3) * 0.25;
  const glow = ctx.createRadialGradient(px + 36, py + 42, 2, px + 36, py + 42, 26 * flick);
  glow.addColorStop(0, 'rgba(255,222,150,0.8)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px + 36, py + 42, 26 * flick, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe2a0'; ctx.font = 'bold 19px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('✚', px + 36, py + 49);
}

function drawTile(ctx, state, x, y, time) {
  const px = x * TILE, py = y * TILE;
  const t = tileBase(ctx, state, x, y);
  if (t === '.' || t === 'f') grassDetail(ctx, x, y);
  if (t === 'w') waterDetail(ctx, state, x, y, time);
  if (t === 'b') bridgeDetail(ctx, x, y);
  if (t === 'h') hillDetail(ctx, x, y);
  if (t === 'r') rubbleDetail(ctx, x, y);
  if (t === 'F') fortDetail(ctx, x, y, time);
  if (t === 'f') { // shaded forest floor
    ctx.fillStyle = 'rgba(16,34,22,0.30)';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 52, 31, 13, 0, 0, 7); ctx.fill();
  }
  // warm dusk wash, stronger toward the sunset (top-left)
  const sun = Math.max(0, 1 - (x + y) / (COLS + ROWS));
  ctx.fillStyle = `rgba(255,176,96,${0.03 + sun * 0.07})`;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(20,16,30,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  // terrain bonus badge so cover value reads at a glance
  const badge = { f: '🛡2', h: '🛡1', F: '🛡3', r: '🛡1' }[t];
  if (badge) {
    ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center';
    const bw = ctx.measureText(badge).width + 9;
    ctx.fillStyle = 'rgba(14,20,16,0.62)';
    ctx.beginPath(); ctx.roundRect(px + TILE - bw - 3, py + TILE - 17, bw, 14, 7); ctx.fill();
    ctx.fillStyle = '#cfe8c8'; ctx.fillText(badge, px + TILE - bw / 2 - 3, py + TILE - 6.5);
  }
}

function drawTree(ctx, cx, cy, s, time) {
  const sway = Math.sin(time / 1600 + cx * 0.05) * 1.4 * s;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(cx + 4 * s, cy + 21 * s, 15 * s, 4.5 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#45301d'; ctx.fillRect(cx - 2.5 * s, cy + 8 * s, 5 * s, 13 * s);
  for (let i = 0; i < 3; i++) {
    const w = (25 - i * 5.5) * s, top = cy - (29 - i * 12) * s, off = sway * (i + 1) * 0.5;
    const g = ctx.createLinearGradient(cx - w / 2, top, cx + w / 2, top + 22 * s);
    g.addColorStop(0, ['#2c4f33', '#35603d', '#3f7047'][i]);
    g.addColorStop(1, ['#1d3824', '#24402a', '#2c4f33'][i]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx - w / 2 + off, top + 22 * s); ctx.lineTo(cx + off, top);
    ctx.lineTo(cx + w / 2 + off, top + 22 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,110,0.30)'; // rim light on the sun side
    ctx.beginPath(); ctx.moveTo(cx + off, top); ctx.lineTo(cx + w / 2 + off, top + 22 * s);
    ctx.lineTo(cx + w * 0.18 + off, top + 22 * s); ctx.closePath(); ctx.fill();
  }
}

const CLASS_ICON = {
  knight: '⚑', lancer: '➤', archer: '➶', mage: '✦', cleric: '✚',
  brute: '✕', skirm: '»', hexer: '☾', slinger: '●', warlord: '♛',
};

// ---- distinct faces -------------------------------------------------------
// One drawing routine serves the board sprite and the larger panel portrait
// (same code, scaled), so a hero looks like themselves at every size.
// hy = head centre. Base = ears/skin/eyes/brows; trim (drawn after class
// headgear) = hair, beard, mouth and each character's signature mark.
function drawFaceBase(ctx, cx, hy, f) {
  const outline = 'rgba(24,16,26,0.85)';
  // ears — pointy for goblin skirmishers, round for everyone else
  ctx.fillStyle = f.skin; ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (f.ears === 'pointy') {
      ctx.moveTo(cx + s * 8, hy - 3); ctx.lineTo(cx + s * 16, hy - 7); ctx.lineTo(cx + s * 9, hy + 3);
    } else {
      ctx.ellipse(cx + s * 9.6, hy + 0.5, 2.6, 3.4, 0, 0, 7);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // head with jaw shading and warm rim light
  ctx.fillStyle = f.skin; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, hy, 9.8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(120,60,30,0.18)';
  ctx.beginPath(); ctx.arc(cx, hy + 3.4, 8.2, 0.35, Math.PI - 0.35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, hy, 9.8, -2.4, -0.9); ctx.stroke();
  // cheeks
  ctx.fillStyle = 'rgba(232,120,90,0.28)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 6.2, hy + 3.4, 2.4, 1.5, 0, 0, 7); ctx.fill(); }
  if (f.freckles) {
    ctx.fillStyle = 'rgba(150,80,40,0.75)';
    for (const [dx, dy] of [[-5, 2.6], [-3.4, 3.4], [-1.6, 2.8], [1.6, 2.8], [3.4, 3.4], [5, 2.6], [0, 3.6]]) {
      ctx.beginPath(); ctx.arc(cx + dx, hy + dy, 0.65, 0, 7); ctx.fill();
    }
  }
  // nose
  ctx.strokeStyle = 'rgba(110,60,35,0.65)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + 0.6, hy + 0.6); ctx.lineTo(cx - 0.4, hy + 3); ctx.stroke();
  // eyes: almond white, coloured iris, highlight — expression tilts them
  const angry = f.expr === 'angry' || f.expr === 'menacing';
  for (const s of [-1, 1]) {
    const ex = cx + s * 3.7, ey = hy - 0.6;
    ctx.fillStyle = '#fdf6ea';
    ctx.beginPath(); ctx.ellipse(ex, ey, 2.1, angry ? 1.5 : 1.9, s * (angry ? -0.35 : 0), 0, 7); ctx.fill();
    ctx.fillStyle = f.glowEye && s < 0 ? '#ff3a2a' : f.eyes;
    ctx.beginPath(); ctx.arc(ex, ey + 0.15, 1.25, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath(); ctx.arc(ex, ey + 0.15, 0.62, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(ex - 0.45, ey - 0.4, 0.42, 0, 7); ctx.fill();
    if (f.glowEye && s < 0) { // Varg's ember eye smoulders through the gloom
      const g = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, 6.5);
      g.addColorStop(0, 'rgba(255,90,50,0.75)'); g.addColorStop(1, 'rgba(255,60,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, 6.5, 0, 7); ctx.fill();
    }
  }
  // brows carry the personality
  ctx.strokeStyle = f.brow === 'singed' ? 'rgba(200,190,170,0.55)' : f.hair;
  ctx.lineWidth = f.brow === 'heavy' ? 2.1 : 1.5;
  for (const s of [-1, 1]) {
    const bx = cx + s * 3.7;
    let y0 = hy - 3.9, y1 = hy - 3.9;
    if (angry) { y0 = hy - 4.6; y1 = hy - 3.1; }                    // slanted down to centre
    else if (f.expr === 'wild' || f.expr === 'grin') { y0 = y1 = hy - 4.7; } // raised
    else if (f.expr === 'sly' && s > 0) { y0 = y1 = hy - 5; }       // one cocked brow
    else if (f.brow === 'arched') { y0 = hy - 4.1; y1 = hy - 4.9; }
    ctx.beginPath();
    ctx.moveTo(bx - s * 2.5, s < 0 ? y1 : y0);
    ctx.quadraticCurveTo(bx, Math.min(y0, y1) - 0.7, bx + s * 2.5, s < 0 ? y0 : y1);
    ctx.stroke();
  }
}

function drawFaceTrim(ctx, u, cx, hy, f, time) {
  const outline = 'rgba(24,16,26,0.85)';
  ctx.lineCap = 'round';
  // ---- hair (fringe + sides show under every helm, cap and hat) ----
  ctx.fillStyle = f.hair; ctx.strokeStyle = outline; ctx.lineWidth = 1;
  const sideLock = (s, len, w = 3.4) => {
    ctx.beginPath();
    ctx.moveTo(cx + s * 9.4, hy - 4);
    ctx.quadraticCurveTo(cx + s * (9.4 + w), hy + len * 0.4, cx + s * 8.6, hy + len);
    ctx.quadraticCurveTo(cx + s * 6.8, hy + len * 0.4, cx + s * 7.2, hy - 3.4);
    ctx.closePath(); ctx.fill();
  };
  switch (f.style) {
    case 'short':
      sideLock(-1, 3); sideLock(1, 3);
      ctx.beginPath(); ctx.arc(cx, hy - 1, 9.8, Math.PI * 1.12, Math.PI * 1.88);
      ctx.quadraticCurveTo(cx, hy - 6.4, cx - 9.2, hy - 3.4); ctx.closePath(); ctx.fill();
      break;
    case 'mohawk': // crest rides over caps and between brute horns
      ctx.beginPath();
      ctx.moveTo(cx - 3.4, hy - 8);
      for (let i = 0; i <= 4; i++) ctx.lineTo(cx - 3.4 + i * 1.7, hy - 15.5 - (i % 2) * 3.4);
      ctx.lineTo(cx + 3.4, hy - 8); ctx.quadraticCurveTo(cx, hy - 10.5, cx - 3.4, hy - 8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      sideLock(-1, 2, 2.4); sideLock(1, 2, 2.4);
      break;
    case 'ponytail': { // Wren's copper tail, tied and swinging
      const sway = Math.sin(time / 420 + u.x) * 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + 7.5, hy - 7);
      ctx.quadraticCurveTo(cx + 15 + sway, hy + 2, cx + 12.5 + sway, hy + 15);
      ctx.quadraticCurveTo(cx + 9 + sway, hy + 6, cx + 5.5, hy - 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3ec6b8'; ctx.fillRect(cx + 6.4, hy - 7.6, 4.6, 2.6);
      ctx.fillStyle = f.hair; sideLock(-1, 4); sideLock(1, 2, 2.4);
      break;
    }
    case 'braid': // segmented braid over one shoulder (Tamsin)
      for (let i = 0; i < 5; i++) {
        const bx = cx - 9.6 + (i % 2) * 1.8, by = hy + 1 + i * 4.4;
        ctx.beginPath(); ctx.ellipse(bx, by, 3.1, 2.7, (i % 2 ? -0.5 : 0.5), 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#e8b44a'; ctx.fillRect(cx - 11.4, hy + 21.5, 4.4, 2.4);
      ctx.fillStyle = f.hair; sideLock(1, 5);
      break;
    case 'bun':
      ctx.beginPath(); ctx.arc(cx + 7.8, hy - 8.6, 4.4, 0, 7); ctx.fill(); ctx.stroke();
      sideLock(-1, 6, 2.8); sideLock(1, 4, 2.4);
      break;
    case 'long':
      sideLock(-1, 17, 4.2); sideLock(1, 17, 4.2);
      break;
    case 'wild': // untamed spikes escaping every helm rim
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.08 + i * 0.14);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 8.6, hy + Math.sin(a) * 8.6);
        ctx.lineTo(cx + Math.cos(a) * 14.5, hy + Math.sin(a) * 14.5 - 2);
        ctx.lineTo(cx + Math.cos(a + 0.13) * 8.6, hy + Math.sin(a + 0.13) * 8.6);
        ctx.closePath(); ctx.fill();
      }
      sideLock(-1, 6); sideLock(1, 6);
      break;
    case 'bald': // polished shine (Odo, the odd brute)
      ctx.strokeStyle = 'rgba(255,240,210,0.75)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, hy - 0.6, 7.6, -2.5, -1.7); ctx.stroke();
      break;
  }
  // ---- beard ----
  if (f.beard === 'full' || f.beard === 'long') {
    const len = f.beard === 'long' ? 21 : 11.5;
    ctx.fillStyle = f.beardColor || f.hair; ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 9.2, hy + 0.5);
    ctx.quadraticCurveTo(cx - 9.8, hy + len * 0.62, cx, hy + len);
    ctx.quadraticCurveTo(cx + 9.8, hy + len * 0.62, cx + 9.2, hy + 0.5);
    ctx.quadraticCurveTo(cx + 5.4, hy + 5.6, cx, hy + 5.2);
    ctx.quadraticCurveTo(cx - 5.4, hy + 5.6, cx - 9.2, hy + 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1.2; // grey streaks
    for (const dx of [-4.6, 0, 4.6]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, hy + 6.4);
      ctx.quadraticCurveTo(cx + dx * 1.15, hy + len * 0.7, cx + dx * 0.4, hy + len - 2.4); ctx.stroke();
    }
  } else if (f.beard === 'stubble') {
    ctx.fillStyle = 'rgba(40,30,24,0.30)';
    ctx.beginPath(); ctx.arc(cx, hy + 3.2, 8.4, 0.3, Math.PI - 0.3); ctx.closePath(); ctx.fill();
  }
  // ---- mouth, by expression (drawn over beard so it always reads) ----
  const my = hy + 5.1;
  ctx.strokeStyle = 'rgba(90,40,30,0.9)'; ctx.lineWidth = 1.5;
  if (f.expr === 'grin' || f.expr === 'wild') {
    ctx.fillStyle = '#6e2f26';
    ctx.beginPath(); ctx.arc(cx, my - 0.8, 3.6, 0.12, Math.PI - 0.12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fdf6ea'; ctx.fillRect(cx - 3.2, my - 0.8, 6.4, 1.9); // teeth
  } else if (f.expr === 'angry' || f.expr === 'menacing') {
    ctx.beginPath(); ctx.moveTo(cx - 3, my + 1.2); ctx.quadraticCurveTo(cx, my - 1.1, cx + 3, my + 1.2); ctx.stroke();
  } else if (f.expr === 'sly') {
    ctx.beginPath(); ctx.moveTo(cx - 2.8, my + 0.4); ctx.quadraticCurveTo(cx + 0.8, my + 1.7, cx + 3.4, my - 0.7); ctx.stroke();
  } else if (f.expr === 'stern') {
    ctx.beginPath(); ctx.moveTo(cx - 2.8, my + 0.5); ctx.lineTo(cx + 2.8, my + 0.5); ctx.stroke();
  } else { // calm / gentle smile
    ctx.beginPath(); ctx.arc(cx, my - 1.6, 3.1, 0.35, Math.PI - 0.35); ctx.stroke();
  }
  // ---- signature marks ----
  if (f.tusks) {
    ctx.fillStyle = '#f3e9d2'; ctx.strokeStyle = outline; ctx.lineWidth = 0.9;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 4.6, hy + 7.6); ctx.lineTo(cx + s * 5.9, hy + 2.6); ctx.lineTo(cx + s * 6.8, hy + 7.4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  if (f.scar) {
    ctx.strokeStyle = 'rgba(240,190,170,0.95)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (f.scar === 'face') { ctx.moveTo(cx - 6.4, hy - 5.4); ctx.lineTo(cx + 1.8, hy + 4.6); }
    else if (f.scar === 'brow') { ctx.moveTo(cx + 4.9, hy - 6); ctx.lineTo(cx + 3.4, hy - 1.4); }
    else { ctx.moveTo(cx - 7.4, hy + 1.2); ctx.lineTo(cx - 4.6, hy + 5.6); }
    ctx.stroke();
    ctx.lineWidth = 0.9;
    for (let i = 1; i <= 2; i++) { // stitch ticks
      const t = i / 3;
      const sx = f.scar === 'face' ? cx - 6.4 + 8.2 * t : cx - 7.4 + 2.8 * t;
      const sy = f.scar === 'face' ? hy - 5.4 + 10 * t : hy + 1.2 + 4.4 * t;
      ctx.beginPath(); ctx.moveTo(sx - 1.1, sy + 0.8); ctx.lineTo(sx + 1.1, sy - 0.8); ctx.stroke();
    }
  }
  if (f.eyepatch) {
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(cx - 9, hy - 7.5); ctx.lineTo(cx + 9.4, hy + 1.5); ctx.stroke();
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.ellipse(cx + 3.7, hy - 0.6, 3.3, 2.9, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8b44a'; ctx.font = 'bold 5px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 3.7, hy + 1.1);
  }
  if (f.mask === 'cloth') { // slinger's dust mask, eyes do the talking
    ctx.fillStyle = '#7a4a3a'; ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 9.4, hy + 2.2); ctx.quadraticCurveTo(cx, hy + 4.6, cx + 9.4, hy + 2.2);
    ctx.quadraticCurveTo(cx + 8.6, hy + 10.6, cx, hy + 10.2);
    ctx.quadraticCurveTo(cx - 8.6, hy + 10.6, cx - 9.4, hy + 2.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,180,0.5)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(cx - 8.4, hy + 5); ctx.quadraticCurveTo(cx, hy + 7.2, cx + 8.4, hy + 5); ctx.stroke();
  } else if (f.mask === 'half') { // hexer's porcelain half-mask
    ctx.fillStyle = '#efe6da'; ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(cx, hy, 9.8, Math.PI * 0.52, Math.PI * 1.48);
    ctx.quadraticCurveTo(cx - 1.5, hy, cx - 0.4, hy + 9.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1a26';
    ctx.beginPath(); ctx.ellipse(cx - 3.7, hy - 0.6, 2.3, 1.7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b678e8';
    ctx.beginPath(); ctx.arc(cx - 3.7, hy - 0.45, 1.05, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c94a7a'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx - 6.8, hy + 4.4); ctx.quadraticCurveTo(cx - 4.4, hy + 6.2, cx - 1.6, hy + 5.2); ctx.stroke();
  }
  if (f.glasses) { // Odo's round spectacles, forever slightly singed
    ctx.strokeStyle = '#8c6a2a'; ctx.lineWidth = 1.3;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 3.7, hy - 0.6, 3.3, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 0.5, hy - 1); ctx.lineTo(cx + 0.5, hy - 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 5.6, hy + 0.9); ctx.lineTo(cx - 2.6, hy - 2.4); ctx.stroke();
  }
  if (f.circlet) { // Pell's lantern circlet
    ctx.strokeStyle = '#e8b44a'; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.arc(cx, hy - 1.2, 9.4, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    const g = ctx.createRadialGradient(cx, hy - 9.6, 0.5, cx, hy - 9.6, 5.5);
    g.addColorStop(0, 'rgba(255,240,190,0.95)'); g.addColorStop(1, 'rgba(255,210,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, hy - 9.6, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.moveTo(cx, hy - 12); ctx.lineTo(cx + 2.2, hy - 9.4); ctx.lineTo(cx, hy - 6.8);
    ctx.lineTo(cx - 2.2, hy - 9.4); ctx.closePath(); ctx.fill();
  }
  if (f.crown) { // Varg's crown of ash — jagged spikes, ember gems
    ctx.fillStyle = '#3a3238'; ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 8.6, hy - 8.2);
    for (let i = 0; i <= 4; i++) {
      ctx.lineTo(cx - 8.6 + i * 4.3, hy - 15.5 - (i === 2 ? 3.4 : (i % 2) * 1.8));
      if (i < 4) ctx.lineTo(cx - 6.45 + i * 4.3, hy - 10.6);
    }
    ctx.lineTo(cx + 8.6, hy - 8.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = u.enraged ? '#ff7a3a' : '#c94a2a';
    for (const dx of [-4.3, 0, 4.3]) { ctx.beginPath(); ctx.arc(cx + dx, hy - 9.6, 1.25, 0, 7); ctx.fill(); }
  }
  if (f.earring) {
    ctx.strokeStyle = '#e8b44a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx - 10.2, hy + 4.6, 2.1, 0, 7); ctx.stroke();
  }
  if (f.mole) {
    ctx.fillStyle = 'rgba(60,35,25,0.9)';
    ctx.beginPath(); ctx.arc(cx + 5.6, hy + 5, 0.85, 0, 7); ctx.fill();
  }
}

export function drawUnitBody(ctx, u, cx, cy, time) {
  const c = CLASSES[u.cls];
  const boss = !!c.boss;
  const S = boss ? 1.34 : 1.16; // sprite scale — units must read at a glance
  const bob = Math.sin(time / 480 + u.x * 1.7 + u.y) * 1.7;
  cy += bob;
  const breathe = 1 + Math.sin(time / 720 + u.x * 2.1) * 0.012; // idle life
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(S * breathe, S / breathe); ctx.translate(-cx, -cy);
  // boss dread aura (flares when enraged)
  if (boss) {
    const pulse = (u.enraged ? 0.95 : 0.5) + Math.sin(time / (u.enraged ? 190 : 380)) * 0.22;
    const aura = ctx.createRadialGradient(cx, cy + 4, 6, cx, cy + 4, 44);
    aura.addColorStop(0, `rgba(224,60,50,${0.30 * pulse + 0.12})`); aura.addColorStop(1, 'rgba(224,60,50,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(cx, cy + 4, 44, 0, 7); ctx.fill();
  }
  // soft contact shadow + long dusk shadow stretching from the sunset
  const sh = ctx.createRadialGradient(cx + 3, cy + 26, 2, cx + 3, cy + 26, 26);
  sh.addColorStop(0, 'rgba(8,6,16,0.52)'); sh.addColorStop(1, 'rgba(8,6,16,0)');
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.ellipse(cx + 3, cy + 26, 26, 9.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(20,14,30,0.20)';
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy + 27); ctx.lineTo(cx + 34, cy + 40); ctx.lineTo(cx + 44, cy + 34); ctx.lineTo(cx + 10, cy + 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = u.side === 'ally' ? '#8fd0ff' : '#ff9a86'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 23, 8.5, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 19.5, 6.8, 0, 0, 7); ctx.stroke();
  const face = faceFor(u); // every character wears their own face
  const outline = 'rgba(24,16,26,0.85)';
  // flowing cloak behind
  const sway = Math.sin(time / 620 + u.x) * 2.2;
  ctx.fillStyle = c.dark; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 24); ctx.quadraticCurveTo(cx - 20 + sway, cy - 2, cx - 9, cy - 13);
  ctx.lineTo(cx + 9, cy - 13); ctx.quadraticCurveTo(cx + 19 + sway, cy - 2, cx + 15, cy + 24);
  ctx.quadraticCurveTo(cx, cy + 18, cx - 15, cy + 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  // tunic with painted shading
  const tg = ctx.createLinearGradient(cx - 12, cy - 12, cx + 12, cy + 24);
  tg.addColorStop(0, c.color); tg.addColorStop(1, c.dark);
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(cx - 11, cy + 23); ctx.quadraticCurveTo(cx - 12, cy - 4, cx - 6, cy - 11);
  ctx.lineTo(cx + 6, cy - 11); ctx.quadraticCurveTo(cx + 12, cy - 4, cx + 11, cy + 23); ctx.closePath(); ctx.fill(); ctx.stroke();
  // faction trim: heroes wear banner-gold, the warband ash-grey
  ctx.strokeStyle = u.side === 'ally' ? 'rgba(255,210,110,0.95)' : 'rgba(190,185,175,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(cx - 10.5, cy + 21); ctx.quadraticCurveTo(cx, cy + 25.5, cx + 10.5, cy + 21); ctx.stroke();
  // chest emblem + trim
  ctx.strokeStyle = 'rgba(255,230,180,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx - 6, cy - 10); ctx.lineTo(cx, cy - 3); ctx.lineTo(cx + 6, cy - 10); ctx.stroke();
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(CLASS_ICON[u.cls] || '✦', cx, cy + 7);
  // belt
  ctx.fillStyle = 'rgba(30,20,14,0.9)'; ctx.fillRect(cx - 10, cy + 10, 20, 4.5);
  ctx.fillStyle = '#e8b44a'; ctx.fillRect(cx - 3, cy + 10, 6, 4.5);
  // head: distinct face per character (skin, eyes, brows, expression)
  drawFaceBase(ctx, cx, cy - 19, face);
  const steel = '#dde5ee', steelD = '#97a3b1', wood = '#7a5636';
  ctx.lineCap = 'round';
  switch (u.cls) {
    case 'knight': case 'brute': case 'warlord': {
      const hg = ctx.createLinearGradient(cx - 10, cy - 32, cx + 10, cy - 18);
      hg.addColorStop(0, steel); hg.addColorStop(1, steelD);
      ctx.fillStyle = hg; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy - 21, 10.5, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillRect(cx - 10.5, cy - 22.5, 21, 4.5);
      if (u.cls === 'knight') {
        ctx.fillStyle = '#e0653a';
        ctx.beginPath(); ctx.moveTo(cx - 2, cy - 32); ctx.quadraticCurveTo(cx + 14, cy - 36, cx + 15, cy - 24);
        ctx.quadraticCurveTo(cx + 6, cy - 28, cx - 2, cy - 27); ctx.closePath(); ctx.fill();
      } else {
        ctx.strokeStyle = '#efe3c8'; ctx.lineWidth = 4.4;
        ctx.beginPath(); ctx.moveTo(cx - 9, cy - 26); ctx.quadraticCurveTo(cx - 21, cy - 31, cx - 20, cy - 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 9, cy - 26); ctx.quadraticCurveTo(cx + 21, cy - 31, cx + 20, cy - 40); ctx.stroke();
      }
      // heater shield with painted device
      const sg = ctx.createLinearGradient(cx - 22, cy - 9, cx - 8, cy + 16);
      sg.addColorStop(0, c.color); sg.addColorStop(1, c.dark);
      ctx.fillStyle = sg; ctx.strokeStyle = '#e8b44a'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx - 22, cy - 9); ctx.lineTo(cx - 8, cy - 9); ctx.lineTo(cx - 8, cy + 8);
      ctx.quadraticCurveTo(cx - 15, cy + 18, cx - 22, cy + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(u.cls === 'knight' ? '⚑' : '✦', cx - 15, cy + 6);
      // blade with glint
      ctx.strokeStyle = steel; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(cx + 13, cy + 6); ctx.lineTo(cx + 25, cy - 17); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx + 16, cy); ctx.lineTo(cx + 25, cy - 17); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(cx + 10, cy + 11); ctx.lineTo(cx + 14, cy + 4); ctx.stroke();
      if (u.cls !== 'knight') {
        ctx.fillStyle = steelD; ctx.strokeStyle = outline; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(cx + 20, cy - 21); ctx.quadraticCurveTo(cx + 34, cy - 15, cx + 28, cy - 1);
        ctx.quadraticCurveTo(cx + 21, cy - 8, cx + 20, cy - 13); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      if (u.cls === 'warlord') {
        ctx.strokeStyle = wood; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx - 17, cy + 21); ctx.lineTo(cx - 17, cy - 46); ctx.stroke();
        const wv = Math.sin(time / 380) * 2.4;
        ctx.fillStyle = '#9c2f2f'; ctx.strokeStyle = outline; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(cx - 17, cy - 46); ctx.lineTo(cx + 6, cy - 40 + wv);
        ctx.lineTo(cx - 17, cy - 32); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f3e9d2'; ctx.font = 'bold 10px Georgia'; ctx.fillText('☠', cx - 11, cy - 36 + wv * 0.4);
      }
      break;
    }
    case 'lancer': case 'skirm': {
      ctx.fillStyle = c.dark; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy - 22, 10, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b44a'; ctx.fillRect(cx - 10, cy - 24, 20, 2.6);
      ctx.strokeStyle = wood; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(cx + 8, cy + 17); ctx.lineTo(cx + 23, cy - 36); ctx.stroke();
      ctx.fillStyle = steel; ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(cx + 23, cy - 45); ctx.lineTo(cx + 28.5, cy - 32); ctx.lineTo(cx + 18.5, cy - 33); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = u.side === 'ally' ? '#3ec6b8' : '#e8843a';
      const wv = Math.sin(time / 340 + u.x) * 2;
      ctx.beginPath(); ctx.moveTo(cx + 22, cy - 32); ctx.lineTo(cx + 10, cy - 25 + wv); ctx.lineTo(cx + 21, cy - 22); ctx.closePath(); ctx.fill();
      break;
    }
    case 'archer': case 'slinger': {
      ctx.fillStyle = c.dark; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy - 22, 10, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.ellipse(cx + 8, cy - 31, 7, 2.8, -0.7, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5d4023'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx + 15, cy - 4, 18, -1.3, 1.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
      const bx = cx + 15 + Math.cos(1.3) * 18, by = cy - 4 + Math.sin(1.3) * 18;
      const tx = cx + 15 + Math.cos(-1.3) * 18, ty = cy - 4 + Math.sin(-1.3) * 18;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(cx + 11, cy - 4); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = steel; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx + 9, cy - 4); ctx.lineTo(cx + 32, cy - 4); ctx.stroke();
      ctx.fillStyle = '#e0653a';
      ctx.beginPath(); ctx.moveTo(cx + 9, cy - 4); ctx.lineTo(cx + 14, cy - 8); ctx.lineTo(cx + 15, cy - 4); ctx.lineTo(cx + 14, cy); ctx.closePath(); ctx.fill();
      break;
    }
    case 'mage': case 'hexer': {
      const hg = ctx.createLinearGradient(cx - 13, cy - 48, cx + 12, cy - 23);
      hg.addColorStop(0, c.color); hg.addColorStop(1, c.dark);
      ctx.fillStyle = hg; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx - 13, cy - 24); ctx.quadraticCurveTo(cx - 2, cy - 40, cx + 5, cy - 50);
      ctx.quadraticCurveTo(cx + 6, cy - 38, cx + 12, cy - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(cx - 15.5, cy - 26.5, 31, 4.5);
      ctx.fillStyle = '#ffe27a'; ctx.font = '11px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✦', cx - 2, cy - 33); ctx.fillText('✦', cx + 4, cy - 41);
      ctx.strokeStyle = wood; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy + 19); ctx.lineTo(cx + 20, cy - 27); ctx.stroke();
      const pulse = 1 + Math.sin(time / 300 + u.x) * 0.16;
      const glow = ctx.createRadialGradient(cx + 21, cy - 32, 1, cx + 21, cy - 32, 16 * pulse);
      glow.addColorStop(0, 'rgba(255,228,160,0.98)'); glow.addColorStop(0.45, 'rgba(255,150,60,0.55)');
      glow.addColorStop(1, 'rgba(255,120,50,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx + 21, cy - 32, 16 * pulse, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(cx + 21, cy - 32, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.arc(cx + 21, cy - 32, 2.6, 0, 7); ctx.fill();
      for (let i = 0; i < 3; i++) { // magic motes orbiting the orb
        const a = time / 340 + i * 2.1 + u.x;
        ctx.fillStyle = `rgba(255,190,110,${0.55 + Math.sin(a * 2) * 0.3})`;
        ctx.beginPath(); ctx.arc(cx + 21 + Math.cos(a) * 12, cy - 32 + Math.sin(a) * 7, 1.8, 0, 7); ctx.fill();
      }
      break;
    }
    case 'cleric': {
      ctx.fillStyle = '#f7efdb'; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy - 22, 10.5, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillRect(cx - 10.5, cy - 23.5, 21, 4.5);
      ctx.strokeStyle = wood; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy + 19); ctx.lineTo(cx + 18, cy - 23); ctx.stroke();
      const pulse = 1 + Math.sin(time / 360) * 0.14;
      const glow = ctx.createRadialGradient(cx + 19, cy - 29, 1, cx + 19, cy - 29, 18 * pulse);
      glow.addColorStop(0, 'rgba(255,246,200,0.98)'); glow.addColorStop(1, 'rgba(255,210,90,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx + 19, cy - 29, 18 * pulse, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8b44a'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✚', cx + 19, cy - 23);
      break;
    }
  }
  // hair, beard, mouth and signature marks ride over the headgear
  drawFaceTrim(ctx, u, cx, cy - 19, face, time);
  if (u.stunned) {
    ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('✦ ✦', cx, cy - 46 + Math.sin(time / 200) * 2.5);
  }
  ctx.restore();
}

function overlayTiles(ctx, tiles, fill, stroke, time, chevrons) {
  for (const t of tiles) {
    const px = t.x * TILE, py = t.y * TILE;
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(px + 3, py + 3, TILE - 6, TILE - 6, 9); ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(px + 4.5, py + 4.5, TILE - 9, TILE - 9, 8); ctx.stroke();
    }
    if (chevrons) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time / 420 + t.x + t.y));
      ctx.strokeStyle = `rgba(255,170,140,${a})`; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      const cx = px + TILE / 2, cy = py + TILE / 2;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 6); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx + 9, cy - 6);
      ctx.stroke();
    }
  }
}

export function drawBoard(ctx, state, view) {
  const { time } = view;
  const W = COLS * TILE, H = ROWS * TILE;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (view.shake > 0.2) { // impact shake, decays in the frame loop
    const s = view.shake;
    ctx.translate(Math.sin(time / 17) * s, Math.cos(time / 13) * s * 0.7);
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y, time);

  // enemy threat range: hatched red tiles any foe could strike next turn
  if (view.threat) {
    ctx.save();
    for (const k of view.threat) {
      const [tx, ty] = k.split(',').map(Number);
      const px = tx * TILE, py = ty * TILE;
      ctx.fillStyle = 'rgba(224,58,58,0.11)';
      ctx.beginPath(); ctx.roundRect(px + 3, py + 3, TILE - 6, TILE - 6, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,92,74,0.20)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(px + 4, py + 4, TILE - 8, TILE - 8, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,110,90,0.75)';
      ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('⚠', px + TILE - 12, py + 16);
    }
    ctx.restore();
  }
  // enemy intent telegraphs: dashed arrow foe -> victim, ghost ring on the
  // tile it will strike from, damage badge on the hero it means to hurt
  if (view.intents) {
    ctx.save();
    for (const it of view.intents) {
      if (!it.target) continue;
      const ex = it.unit.x * TILE + 36, ey = it.unit.y * TILE + 30;
      const tx = it.target.x * TILE + 36, ty = it.target.y * TILE + 30;
      const urgent = it.lethal;
      ctx.strokeStyle = 'rgba(30,10,10,0.55)'; ctx.lineWidth = urgent ? 6 : 5; ctx.lineCap = 'round';
      ctx.setLineDash([7, 6]); ctx.lineDashOffset = -time / 34;
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + tx) / 2, Math.min(ey, ty) - 34, tx, ty); ctx.stroke();
      ctx.strokeStyle = urgent ? 'rgba(255,60,50,0.95)' : 'rgba(255,130,95,0.88)';
      ctx.lineWidth = urgent ? 3.6 : 2.8;
      ctx.setLineDash([7, 6]); ctx.lineDashOffset = -time / 34;
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + tx) / 2, Math.min(ey, ty) - 34, tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(ty - (Math.min(ey, ty) - 34), tx - (ex + tx) / 2);
      ctx.fillStyle = urgent ? '#ff3c32' : '#ff8a6a';
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(ang) * 4, ty + Math.sin(ang) * 4);
      ctx.lineTo(tx + Math.cos(ang + 2.6) * 13, ty + Math.sin(ang + 2.6) * 13);
      ctx.lineTo(tx + Math.cos(ang - 2.6) * 13, ty + Math.sin(ang - 2.6) * 13);
      ctx.closePath(); ctx.fill();
      // ghost ring where the foe will stand to strike
      const gx = it.dest.x * TILE + 36, gy = it.dest.y * TILE + 48;
      ctx.strokeStyle = 'rgba(255,140,110,0.8)'; ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.ellipse(gx, gy, 24, 9, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      // damage badge on the intended victim
      const label = (urgent ? '☠ ' : '⚔ ') + it.dmg;
      ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
      const bw = ctx.measureText(label).width + 14;
      const pulse = urgent ? 1 + Math.sin(time / 180) * 0.08 : 1;
      ctx.save(); ctx.translate(tx + 27, ty - 34); ctx.scale(pulse, pulse);
      ctx.fillStyle = urgent ? 'rgba(140,18,18,0.94)' : 'rgba(58,18,18,0.88)';
      ctx.strokeStyle = urgent ? '#ff6a5c' : 'rgba(255,150,130,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(-bw / 2, -11, bw, 21, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd9d0'; ctx.fillText(label, 0, 4.5);
      ctx.restore();
    }
    ctx.restore();
  }
  // support bonds: a soft heart thread between bonded heroes standing together
  ctx.save();
  for (const [aName, bName] of BONDS) {
    const a = state.units.find(u => u.hp > 0 && u.name === aName);
    const b = state.units.find(u => u.hp > 0 && u.name === bName);
    if (!a || !b || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) continue;
    const ax = a.x * TILE + 36, ay = a.y * TILE + 18, bx = b.x * TILE + 36, by = b.y * TILE + 18;
    ctx.strokeStyle = 'rgba(255,170,200,0.55)'; ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]); ctx.lineDashOffset = -time / 40;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 16, bx, by); ctx.stroke(); ctx.setLineDash([]);
    const beat = 1 + Math.sin(time / 300) * 0.16;
    ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2 - 15); ctx.scale(beat, beat);
    ctx.font = '15px Georgia'; ctx.textAlign = 'center'; ctx.fillText('💛', 0, 5);
    ctx.restore();
  }
  ctx.restore();
  if (view.reachable) overlayTiles(ctx, [...view.reachable.values()], 'rgba(74,155,232,0.30)', 'rgba(160,212,255,0.85)', time);
  if (view.attackTiles) overlayTiles(ctx, view.attackTiles, 'rgba(224,74,74,0.22)', 'rgba(255,150,130,0.5)', time, true);
  if (view.abilityTiles) overlayTiles(ctx, view.abilityTiles, 'rgba(232,180,74,0.28)', 'rgba(255,224,150,0.9)', time);

  // dashed path with marching dots and an arrowhead
  if (view.path && view.path.length > 1) {
    const pts = view.path.map(k => { const [x, y] = k.split(',').map(Number); return [x * TILE + TILE / 2, y * TILE + TILE / 2]; });
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.setLineDash([2, 11]); ctx.lineDashOffset = -time / 26;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.stroke(); ctx.setLineDash([]);
    const [lx, ly] = pts[pts.length - 1], [px2, py2] = pts[pts.length - 2];
    const ang = Math.atan2(ly - py2, lx - px2);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(lx + Math.cos(ang) * 11, ly + Math.sin(ang) * 11);
    ctx.lineTo(lx + Math.cos(ang + 2.5) * 9, ly + Math.sin(ang + 2.5) * 9);
    ctx.lineTo(lx + Math.cos(ang - 2.5) * 9, ly + Math.sin(ang - 2.5) * 9);
    ctx.closePath(); ctx.fill();
  }

  // forest canopy: a dark back layer for depth, then the lit trees
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (state.map[y][x] !== 'f') continue;
    ctx.fillStyle = 'rgba(14,30,22,0.55)';
    ctx.beginPath();
    ctx.moveTo(x * TILE + 2, y * TILE + 30); ctx.lineTo(x * TILE + 20, y * TILE - 6);
    ctx.lineTo(x * TILE + 38, y * TILE + 30); ctx.lineTo(x * TILE + 54, y * TILE - 2);
    ctx.lineTo(x * TILE + 70, y * TILE + 30); ctx.closePath(); ctx.fill();
    drawTree(ctx, x * TILE + 16, y * TILE + 26, 0.92, time);
    drawTree(ctx, x * TILE + 56, y * TILE + 40, 0.74, time);
    drawTree(ctx, x * TILE + 36, y * TILE + 58, 0.6, time);
  }

  const active = view.active;
  if (active && active.hp > 0) {
    const cx = active.px ?? active.x * TILE + TILE / 2, cy = active.py ?? active.y * TILE + TILE / 2;
    const pulse = 1 + Math.sin(time / 260) * 0.08;
    ctx.strokeStyle = 'rgba(255,217,74,0.35)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 31 * pulse, 12 * pulse, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 30 * pulse, 11.5 * pulse, 0, 0, 7); ctx.stroke();
    const ay = cy - 66 + Math.sin(time / 300) * 3.5;
    ctx.fillStyle = '#ffd94a'; ctx.strokeStyle = 'rgba(90,60,10,0.9)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 9, ay); ctx.lineTo(cx + 9, ay); ctx.lineTo(cx, ay + 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  if (view.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(view.hover.x * TILE + 2, view.hover.y * TILE + 2, TILE - 4, TILE - 4, 9); ctx.stroke();
  }
  if (view.targets) for (const t of view.targets) {
    const cx = t.x * TILE + TILE / 2, cy = t.y * TILE + TILE / 2;
    const r = 29 + Math.sin(time / 200) * 2.4;
    ctx.strokeStyle = 'rgba(255,90,74,0.35)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 37, cy); ctx.lineTo(cx - 23, cy); ctx.moveTo(cx + 23, cy); ctx.lineTo(cx + 37, cy);
    ctx.moveTo(cx, cy - 37); ctx.lineTo(cx, cy - 23); ctx.moveTo(cx, cy + 23); ctx.lineTo(cx, cy + 37);
    ctx.stroke();
  }

  const units = state.units.filter(u => u.hp > 0).slice().sort((a, b) => (a.py ?? a.y) - (b.py ?? b.y));
  for (const u of units) {
    let cx = u.px ?? u.x * TILE + TILE / 2;
    let cy = u.py ?? u.y * TILE + TILE / 2;
    if (u.lunge) { const k = Math.sin(Math.min(1, u.lunge.t) * Math.PI); cx += u.lunge.dx * k; cy += u.lunge.dy * k; }
    if (u.recoil) { const k = Math.sin(Math.min(1, u.recoil.t) * Math.PI); cx += u.recoil.dx * k; cy += u.recoil.dy * k; }
    if (u.surge > 0) { // banner-surge halo: gold flames licking upward
      const sp = 1 + Math.sin(time / 240 + u.x) * 0.07;
      const halo = ctx.createRadialGradient(cx, cy + 16, 4, cx, cy + 16, 46 * sp);
      halo.addColorStop(0, 'rgba(255,210,110,0.34)'); halo.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy + 16, 46 * sp, 0, 7); ctx.fill();
      ctx.font = '16px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('⚑', cx - 30, cy - 50 + Math.sin(time / 300 + u.x) * 2.5);
    }
    if (u.shield > 0) { // translucent shield bubble
      const sp = 1 + Math.sin(time / 420 + u.x) * 0.03;
      ctx.strokeStyle = 'rgba(150,205,255,0.75)'; ctx.lineWidth = 2.4;
      ctx.fillStyle = 'rgba(120,190,255,0.13)';
      ctx.beginPath(); ctx.arc(cx, cy - 4, 37 * sp, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 37 * sp, -2.5, -1.5); ctx.stroke();
    }
    if (u.flash > 0) ctx.globalAlpha = 0.5 + (u.flash % 2) * 0.3;
    drawUnitBody(ctx, u, cx, cy, time);
    ctx.globalAlpha = 1;
    // status icons bobbing over the name plate
    const icons = (u.burn ? '🔥' : '') + (u.slowed ? '❄' : '') + (u.shield ? '🛡' : '') + (u.enraged ? '♛' : '');
    if (icons) {
      ctx.font = '15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(icons, cx + 30, cy - 52 + Math.sin(time / 340 + u.x * 2) * 2);
    }
    // name plate with team tint
    const boss = !!CLASSES[u.cls].boss;
    ctx.font = `bold ${boss ? 13 : 12}px Georgia`; ctx.textAlign = 'center';
    const label = u.name.replace('Warlord ', '♛ ');
    const w = ctx.measureText(label).width + 14;
    const ny = cy - (boss ? 78 : 68);
    ctx.fillStyle = u.side === 'ally' ? 'rgba(16,34,58,0.82)' : 'rgba(52,16,16,0.82)';
    ctx.strokeStyle = u.side === 'ally' ? 'rgba(127,196,255,0.75)' : 'rgba(255,138,122,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, ny, w, 17, 8.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = u.side === 'ally' ? '#d6ecff' : '#ffd9d0';
    ctx.fillText(label, cx, ny + 12.5);
    if (u.level > 1) { // earned level pips beside the name plate
      ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'left';
      ctx.fillText('★'.repeat(u.level - 1), cx + w / 2 + 3, ny + 12.5);
      ctx.textAlign = 'center';
    }
    // segmented HP bar
    const bw = boss ? 58 : 50, frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(10,8,16,0.85)';
    ctx.beginPath(); ctx.roundRect(cx - bw / 2 - 1.5, cy + 31, bw + 3, 9.5, 4.5); ctx.fill();
    const hg = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
    if (frac > 0.5) { hg.addColorStop(0, '#3fae57'); hg.addColorStop(1, '#7fe08a'); }
    else if (frac > 0.25) { hg.addColorStop(0, '#d99a2b'); hg.addColorStop(1, '#f2c14e'); }
    else { hg.addColorStop(0, '#c23a3a'); hg.addColorStop(1, '#ff7a5c'); }
    ctx.fillStyle = hg;
    if (frac > 0) { ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy + 32.5, Math.max(5, bw * frac), 6.5, 3.2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1;
    for (let sIdx = 1; sIdx < 5; sIdx++) {
      const sx = cx - bw / 2 + bw * sIdx / 5;
      ctx.beginPath(); ctx.moveTo(sx, cy + 32.5); ctx.lineTo(sx, cy + 39); ctx.stroke();
    }
    if (u.acted && u !== active) {
      ctx.fillStyle = 'rgba(16,12,24,0.40)';
      ctx.beginPath(); ctx.arc(cx, cy, 32, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8dcc2'; ctx.font = 'bold 14px Georgia'; ctx.fillText('✓', cx, cy + 5);
    }
  }

  // shockwave rings (fireball / heal / death)
  for (const r of view.rings || []) {
    ctx.globalAlpha = Math.max(0, r.life) * 0.9;
    ctx.strokeStyle = r.color; ctx.lineWidth = 3 + r.life * 5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
    ctx.globalAlpha = Math.max(0, r.life) * 0.35;
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.82, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // slash arcs
  for (const s of view.slashes || []) {
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.strokeStyle = s.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(s.x, s.y, 30, s.a0, s.a0 + 1.9 * (1.25 - s.life)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, 30, s.a0, s.a0 + 1.9 * (1.25 - s.life)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // arcing projectiles with trails (arrows + spell orbs)
  for (const p of view.projectiles || []) {
    const t = Math.min(1, p.t);
    const px = p.x0 + (p.x1 - p.x0) * t;
    const arc = Math.sin(t * Math.PI) * (46 + Math.abs(p.x1 - p.x0) * 0.16);
    const py = p.y0 + (p.y1 - p.y0) * t - arc;
    for (let i = 1; i <= 5; i++) {
      const tt = Math.max(0, t - i * 0.035);
      const tx = p.x0 + (p.x1 - p.x0) * tt;
      const ty = p.y0 + (p.y1 - p.y0) * tt - Math.sin(tt * Math.PI) * (46 + Math.abs(p.x1 - p.x0) * 0.16);
      ctx.globalAlpha = 0.34 - i * 0.055;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(tx, ty, p.kind === 'orb' ? 5 - i * 0.7 : 2.6 - i * 0.35, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (p.kind === 'orb') {
      const glow = ctx.createRadialGradient(px, py, 1, px, py, 22);
      glow.addColorStop(0, 'rgba(255,240,200,0.98)'); glow.addColorStop(0.4, p.color);
      glow.addColorStop(1, 'rgba(255,120,50,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 22, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, 7); ctx.fill();
    } else {
      const t2 = Math.min(1, t + 0.02);
      const nx = p.x0 + (p.x1 - p.x0) * t2;
      const ny = p.y0 + (p.y1 - p.y0) * t2 - Math.sin(t2 * Math.PI) * (46 + Math.abs(p.x1 - p.x0) * 0.16);
      const ang = Math.atan2(ny - py, nx - px);
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
      ctx.strokeStyle = '#e8dcc2'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(9, 0); ctx.stroke();
      ctx.fillStyle = '#dde5ee';
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(7, -3.6); ctx.lineTo(7, 3.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e0653a';
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-8, -4.6); ctx.lineTo(-6, 0); ctx.lineTo(-8, 4.6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  // particles (sparks, embers, streaks)
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    if (p.streak) {
      ctx.strokeStyle = p.color; ctx.lineWidth = p.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.055, p.y - p.vy * 0.055); ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // floating combat text with a pop-in scale
  for (const f of view.floats || []) {
    const age = 1.4 - f.life;
    const pop = age < 0.16 ? 0.6 + age / 0.16 * 0.55 : 1.15 - Math.min(0.15, (age - 0.16) * 0.3);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${Math.round((f.size || 21) * pop)}px Georgia`; ctx.textAlign = 'center';
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(20,12,8,0.88)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  // battle barks: little speech bubbles with a tail
  for (const b of view.barks || []) {
    const age = 2.2 - b.life;
    const pop = age < 0.18 ? 0.55 + age / 0.18 * 0.45 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
    ctx.translate(b.x, b.y - age * 7); ctx.scale(pop, pop);
    ctx.font = 'italic bold 14.5px Georgia';
    const w = ctx.measureText(b.text).width + 22;
    const bx = Math.max(-b.x + w / 2 + 4, Math.min(W - b.x - w / 2 - 4, 0));
    ctx.fillStyle = b.side === 'ally' ? 'rgba(248,242,222,0.96)' : 'rgba(46,20,22,0.94)';
    ctx.strokeStyle = b.side === 'ally' ? 'rgba(150,110,50,0.9)' : 'rgba(255,130,110,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(bx - w / 2, -17, w, 30, 13); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 11); ctx.lineTo(0, 24); ctx.lineTo(7, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.side === 'ally' ? '#3a2a18' : '#ffd9d0';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, bx, 3.5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // mission weather: chapel rain streaks / a fiercer ember storm
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,215,255,0.42)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = ((hash(i, 21, 1) * (W + 120) + time / 2.6) % (W + 120)) - 60;
      const ry = ((hash(i, 21, 2) * H + time / 1.15) % H);
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17);
    }
    ctx.stroke();
    // rain splash rings blooming on the wet ground
    for (let i = 0; i < 26; i++) {
      const ph = (time / 640 + hash(i, 41, 1)) % 1;
      const sx = hash(i, 41, 2) * W, sy = hash(i, 41, 3) * H;
      ctx.strokeStyle = `rgba(190,220,255,${0.5 * (1 - ph)})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(sx, sy, 3 + ph * 11, (3 + ph * 11) * 0.36, 0, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,100,150,0.10)'; ctx.fillRect(0, 0, W, H);
  } else if (state.weather === 'emberstorm') {
    for (let i = 0; i < 46; i++) {
      const ex = ((hash(i, 31, 1) * W + time / 22 * (0.7 + hash(i, 31, 2))) % W);
      const ey = H - ((hash(i, 31, 3) * H + time / 34 * (0.6 + hash(i, 31, 4))) % H);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time / 380 + i * 1.9));
      ctx.fillStyle = `rgba(255,${140 + Math.round(hash(i, 31, 5) * 70)},70,${tw})`;
      ctx.beginPath(); ctx.arc(ex, ey, 1.7 + hash(i, 31, 6) * 2.2, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(224,90,40,0.07)'; ctx.fillRect(0, 0, W, H);
  }

  // drifting dusk embers across the whole field
  for (let i = 0; i < 26; i++) {
    const ex = ((hash(i, 3, 1) * W + time / 46 * (0.5 + hash(i, 3, 2))) % W);
    const ey = H - ((hash(i, 3, 3) * H + time / 60 * (0.4 + hash(i, 3, 4))) % H);
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(time / 700 + i * 2.1));
    ctx.fillStyle = `rgba(255,190,110,${tw})`;
    ctx.beginPath(); ctx.arc(ex, ey, 1.4 + hash(i, 3, 5) * 1.6, 0, 7); ctx.fill();
  }
  // low mist bands over the river
  for (let i = 0; i < 3; i++) {
    const my = H * (0.28 + i * 0.24) + Math.sin(time / 2400 + i * 2) * 9;
    const mg = ctx.createLinearGradient(0, my - 26, 0, my + 26);
    mg.addColorStop(0, 'rgba(210,220,240,0)'); mg.addColorStop(0.5, 'rgba(210,220,240,0.07)');
    mg.addColorStop(1, 'rgba(210,220,240,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, my - 26, W, 52);
  }
  // sunset glow + vignette
  const sun = ctx.createRadialGradient(60, -40, 40, 60, -40, 560);
  sun.addColorStop(0, 'rgba(255,170,90,0.20)'); sun.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H / 2, 250, W / 2, H / 2, 650);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(12,8,24,0.46)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  // night deepens as rounds pass; a pale moon rises top-right
  const night = Math.min(0.20, Math.max(0, (state.round - 1)) * 0.035);
  if (night > 0) { ctx.fillStyle = `rgba(14,18,44,${night})`; ctx.fillRect(0, 0, W, H); }
  const moonA = Math.min(0.85, 0.3 + state.round * 0.12);
  const mg2 = ctx.createRadialGradient(W - 66, 44, 4, W - 66, 44, 58);
  mg2.addColorStop(0, `rgba(240,244,255,${0.5 * moonA})`); mg2.addColorStop(1, 'rgba(240,244,255,0)');
  ctx.fillStyle = mg2; ctx.beginPath(); ctx.arc(W - 66, 44, 58, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(246,248,255,${moonA})`;
  ctx.beginPath(); ctx.arc(W - 66, 44, 15, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(30,36,60,${moonA * 0.55})`;
  ctx.beginPath(); ctx.arc(W - 59, 39, 12.5, 0, 7); ctx.fill();
  // drifting ash flakes — the warband's namesake weather
  for (let i = 0; i < 34; i++) {
    const ax = ((hash(i, 9, 1) * W + time / 90 * (0.6 + hash(i, 9, 2))) % W);
    const ay = ((hash(i, 9, 3) * H + time / 130 * (0.5 + hash(i, 9, 4))) % H);
    ctx.fillStyle = `rgba(226,222,214,${0.16 + hash(i, 9, 5) * 0.3})`;
    ctx.beginPath(); ctx.arc(ax, ay, 1.1 + hash(i, 9, 6) * 1.7, 0, 7); ctx.fill();
  }
  // per-mission colour grade: amber dusk / blue-grey rain / ember red
  const grade = { ashfall: 'rgba(255,150,70,0.07)', rain: 'rgba(90,130,190,0.10)',
                  emberstorm: 'rgba(230,80,40,0.10)' }[state.weather];
  if (grade) { ctx.fillStyle = grade; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  // counter-hit flash, then cinematic letterbox with its title card
  if (view.flashT > 0) {
    ctx.fillStyle = `rgba(255,240,205,${Math.min(0.34, view.flashT * 0.6)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const lb = Math.max(0, Math.min(1, view.letterbox || 0));
  if (lb > 0.01) {
    const barH = 54 * lb;
    ctx.fillStyle = 'rgba(8,6,14,0.96)';
    ctx.fillRect(0, 0, W, barH); ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = 'rgba(232,180,74,0.85)';
    ctx.fillRect(0, barH - 2, W, 2); ctx.fillRect(0, H - barH, W, 2);
    if (view.cineText && lb > 0.5) {
      ctx.globalAlpha = (lb - 0.5) * 2;
      ctx.font = 'bold 25px Georgia'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(view.cineText, W / 2, H - barH / 2 + 9);
      ctx.globalAlpha = 1;
    }
  }
}
export { key };
