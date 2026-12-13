// Ashen Banner — canvas rendering: dusk battlefield, unit silhouettes, overlays.
import { COLS, ROWS, TILE, CLASSES } from './config.js';
import { key } from './rules.js';

function hash(x, y, n = 0) {
  let h = (x * 374761393 + y * 668265263 + n * 974634211) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

const GROUND = {
  '.': ['#4d6b3a', '#55763f'], 'f': ['#3c5a34', '#42623a'], 'h': ['#7a7a52', '#86865c'],
  'w': ['#2b5a7a', '#2f6486'], 'b': ['#8a7a66', '#96856e'], 'F': ['#6e6252', '#786a58'],
  'r': ['#5d5a4a', '#66624f'],
};

function drawTile(ctx, state, x, y, time) {
  const px = x * TILE, py = y * TILE, t = state.map[y][x];
  const [a, b] = GROUND[t];
  ctx.fillStyle = (x + y) % 2 ? a : b;
  ctx.fillRect(px, py, TILE, TILE);
  // dusk light gradient
  const g = ctx.createLinearGradient(px, py, px + TILE, py + TILE);
  g.addColorStop(0, 'rgba(255,190,110,0.10)'); g.addColorStop(1, 'rgba(30,20,60,0.16)');
  ctx.fillStyle = g; ctx.fillRect(px, py, TILE, TILE);
  // speckles
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(px + 8 + hash(x, y, i) * 56, py + 8 + hash(y, x, i + 9) * 56, 1.6, 0, 7); ctx.fill();
  }
  if (t === 'w') {
    ctx.strokeStyle = 'rgba(170,220,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 20 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath(); ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + 26, wy - 5, px + 42, wy);
      ctx.quadraticCurveTo(px + 54, wy + 4, px + 64, wy); ctx.stroke();
    }
  }
  if (t === 'b') {
    ctx.fillStyle = 'rgba(60,45,30,0.55)';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3, py + 6 + i * 17, TILE - 6, 3);
    ctx.fillStyle = '#5d4a33'; ctx.fillRect(px, py, 6, TILE); ctx.fillRect(px + TILE - 6, py, 6, TILE);
  }
  if (t === 'h') {
    ctx.fillStyle = 'rgba(70,66,44,0.8)';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 58); ctx.lineTo(px + 36, py + 18); ctx.lineTo(px + 62, py + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,235,210,0.85)';
    ctx.beginPath(); ctx.moveTo(px + 29, py + 29); ctx.lineTo(px + 36, py + 18); ctx.lineTo(px + 43, py + 29);
    ctx.lineTo(px + 38, py + 26); ctx.lineTo(px + 34, py + 30); ctx.closePath(); ctx.fill();
  }
  if (t === 'r') {
    ctx.fillStyle = '#7d7a6e';
    for (let i = 0; i < 4; i++) {
      const rx = px + 12 + hash(x, y, i + 20) * 44, ry = py + 14 + hash(y, x, i + 30) * 42;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 11, ry - 7); ctx.lineTo(rx + 19, ry + 3); ctx.lineTo(rx + 5, ry + 8); ctx.closePath(); ctx.fill();
    }
  }
  if (t === 'F') {
    ctx.fillStyle = '#8d7f6a'; ctx.fillRect(px + 7, py + 9, TILE - 14, TILE - 14);
    ctx.fillStyle = '#6e604e';
    for (let i = 0; i < 4; i++) { ctx.fillRect(px + 9 + i * 15, py + 5, 9, 9); ctx.fillRect(px + 9 + i * 15, py + TILE - 14, 9, 9); }
    ctx.strokeStyle = 'rgba(40,30,20,0.5)'; ctx.lineWidth = 2;
    ctx.strokeRect(px + 16, py + 18, TILE - 32, TILE - 32);
    ctx.fillStyle = '#e8b44a'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('✚', px + TILE / 2, py + TILE / 2 + 6);
  }
  ctx.strokeStyle = 'rgba(20,16,30,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawTree(ctx, cx, cy, s, tone) {
  ctx.fillStyle = '#4a3520'; ctx.fillRect(cx - 2.5 * s, cy + 8 * s, 5 * s, 12 * s);
  for (let i = 0; i < 3; i++) {
    const w = (22 - i * 5) * s, top = cy - (26 - i * 11) * s;
    ctx.fillStyle = ['#24402a', '#2c4f33', '#35603d'][i];
    if (tone) ctx.fillStyle = tone;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, top + 20 * s); ctx.lineTo(cx, top); ctx.lineTo(cx + w / 2, top + 20 * s); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,190,110,0.35)';
  ctx.beginPath(); ctx.moveTo(cx, cy - 26 * s); ctx.lineTo(cx + 6 * s, cy - 12 * s); ctx.lineTo(cx, cy - 12 * s); ctx.closePath(); ctx.fill();
}

function drawUnitBody(ctx, u, cx, cy, time) {
  const c = CLASSES[u.cls];
  const bob = Math.sin(time / 480 + u.x * 1.7 + u.y) * 1.6;
  cy += bob;
  // shadow + team ring
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 21, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'ally' ? '#7fc4ff' : '#ff8a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 23, 22, 8, 0, 0, 7); ctx.stroke();
  const foe = u.side === 'enemy';
  const skin = foe ? '#c98a6a' : '#e8b98d';
  // cloak / body
  ctx.fillStyle = c.dark;
  ctx.beginPath(); ctx.moveTo(cx - 15, cy + 23); ctx.quadraticCurveTo(cx - 17, cy - 6, cx - 8, cy - 13);
  ctx.lineTo(cx + 8, cy - 13); ctx.quadraticCurveTo(cx + 17, cy - 6, cx + 15, cy + 23); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.moveTo(cx - 11, cy + 23); ctx.quadraticCurveTo(cx - 12, cy - 4, cx - 6, cy - 11);
  ctx.lineTo(cx + 6, cy - 11); ctx.quadraticCurveTo(cx + 12, cy - 4, cx + 11, cy + 23); ctx.closePath(); ctx.fill();
  // belt
  ctx.fillStyle = 'rgba(30,20,14,0.85)'; ctx.fillRect(cx - 10, cy + 9, 20, 4);
  ctx.fillStyle = '#e8b44a'; ctx.fillRect(cx - 3, cy + 9, 6, 4);
  // head
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(cx, cy - 19, 9, 0, 7); ctx.fill();
  // eyes
  ctx.fillStyle = '#241a12';
  ctx.fillRect(cx - 4.5, cy - 20, 2.4, 2.4); ctx.fillRect(cx + 2.2, cy - 20, 2.4, 2.4);
  const steel = '#cfd6de', steelD = '#8d97a3', wood = '#7a5636';
  ctx.lineCap = 'round';
  switch (u.cls) {
    case 'knight': case 'brute': case 'warlord': {
      // helm with crest / horns
      ctx.fillStyle = steelD; ctx.beginPath(); ctx.arc(cx, cy - 21, 10, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 10, cy - 22, 20, 4);
      if (u.cls === 'knight') {
        ctx.fillStyle = '#e0653a';
        ctx.beginPath(); ctx.moveTo(cx - 2, cy - 31); ctx.quadraticCurveTo(cx + 12, cy - 34, cx + 13, cy - 24);
        ctx.quadraticCurveTo(cx + 5, cy - 27, cx - 2, cy - 26); ctx.closePath(); ctx.fill();
      } else {
        ctx.strokeStyle = '#e8dcc2'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx - 9, cy - 26); ctx.quadraticCurveTo(cx - 19, cy - 30, cx - 18, cy - 38); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 9, cy - 26); ctx.quadraticCurveTo(cx + 19, cy - 30, cx + 18, cy - 38); ctx.stroke();
      }
      // shield
      ctx.fillStyle = c.dark; ctx.strokeStyle = '#e8b44a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 21, cy - 8); ctx.lineTo(cx - 9, cy - 8); ctx.lineTo(cx - 9, cy + 8);
      ctx.quadraticCurveTo(cx - 15, cy + 17, cx - 21, cy + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b44a'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(u.cls === 'knight' ? '⚑' : '✦', cx - 15, cy + 5);
      // sword / axe
      ctx.strokeStyle = steel; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 13, cy + 6); ctx.lineTo(cx + 24, cy - 16); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 10, cy + 10); ctx.lineTo(cx + 14, cy + 4); ctx.stroke();
      if (u.cls !== 'knight') {
        ctx.fillStyle = steelD;
        ctx.beginPath(); ctx.moveTo(cx + 20, cy - 20); ctx.quadraticCurveTo(cx + 32, cy - 14, cx + 27, cy - 2);
        ctx.quadraticCurveTo(cx + 21, cy - 8, cx + 20, cy - 12); ctx.closePath(); ctx.fill();
      }
      if (u.cls === 'warlord') { // dread banner
        ctx.strokeStyle = wood; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 16, cy + 20); ctx.lineTo(cx - 16, cy - 42); ctx.stroke();
        ctx.fillStyle = '#8c2b2b';
        ctx.beginPath(); ctx.moveTo(cx - 16, cy - 42); ctx.lineTo(cx + 4, cy - 37); ctx.lineTo(cx - 16, cy - 30); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'lancer': case 'skirm': {
      ctx.fillStyle = c.dark; ctx.beginPath(); ctx.arc(cx, cy - 22, 9.5, Math.PI, 0); ctx.fill(); // hood/cap
      ctx.strokeStyle = wood; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + 8, cy + 16); ctx.lineTo(cx + 22, cy - 34); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath(); ctx.moveTo(cx + 22, cy - 42); ctx.lineTo(cx + 27, cy - 30); ctx.lineTo(cx + 18, cy - 31); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8b44a';
      ctx.beginPath(); ctx.moveTo(cx + 21, cy - 30); ctx.lineTo(cx + 12, cy - 24); ctx.lineTo(cx + 20, cy - 22); ctx.closePath(); ctx.fill();
      break;
    }
    case 'archer': case 'slinger': {
      ctx.fillStyle = c.dark; ctx.beginPath(); ctx.arc(cx, cy - 22, 9.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#e8b44a'; ctx.beginPath(); ctx.ellipse(cx + 7, cy - 30, 6, 2.6, -0.7, 0, 7); ctx.fill(); // feather
      ctx.strokeStyle = wood; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx + 15, cy - 4, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
      const bx = cx + 15 + Math.cos(1.25) * 17, by = cy - 4 + Math.sin(1.25) * 17;
      const tx = cx + 15 + Math.cos(-1.25) * 17, ty = cy - 4 + Math.sin(-1.25) * 17;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(cx + 12, cy - 4); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = steel; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + 10, cy - 4); ctx.lineTo(cx + 30, cy - 4); ctx.stroke();
      break;
    }
    case 'mage': case 'hexer': {
      ctx.fillStyle = c.dark; // pointed hat
      ctx.beginPath(); ctx.moveTo(cx - 13, cy - 24); ctx.lineTo(cx + 3, cy - 48); ctx.lineTo(cx + 12, cy - 24); ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - 15, cy - 26, 30, 4);
      ctx.fillStyle = '#e8b44a'; ctx.font = '10px Georgia'; ctx.textAlign = 'center'; ctx.fillText('✦', cx - 1, cy - 32);
      ctx.strokeStyle = wood; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy + 18); ctx.lineTo(cx + 19, cy - 26); ctx.stroke();
      const glow = ctx.createRadialGradient(cx + 20, cy - 31, 1, cx + 20, cy - 31, 13);
      glow.addColorStop(0, 'rgba(255,220,150,0.95)'); glow.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx + 20, cy - 31, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(cx + 20, cy - 31, 4.6, 0, 7); ctx.fill();
      break;
    }
    case 'cleric': {
      ctx.fillStyle = '#f3e9d2'; ctx.beginPath(); ctx.arc(cx, cy - 22, 10, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 10, cy - 23, 20, 4);
      ctx.strokeStyle = wood; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy + 18); ctx.lineTo(cx + 17, cy - 22); ctx.stroke();
      const glow = ctx.createRadialGradient(cx + 18, cy - 28, 1, cx + 18, cy - 28, 15);
      glow.addColorStop(0, 'rgba(255,240,180,0.95)'); glow.addColorStop(1, 'rgba(255,210,90,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx + 18, cy - 28, 15, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8b44a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✚', cx + 18, cy - 22);
      break;
    }
  }
  if (u.stunned) {
    ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('✦ ✦', cx, cy - 44 + Math.sin(time / 200) * 2);
  }
}

export function drawBoard(ctx, state, view) {
  const { time } = view;
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y, time);

  const paint = (tiles, fill, stroke) => {
    for (const t of tiles) {
      ctx.fillStyle = fill; ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6); }
    }
  };
  if (view.reachable) paint([...view.reachable.values()], 'rgba(74,155,232,0.34)', 'rgba(150,205,255,0.75)');
  if (view.attackTiles) paint(view.attackTiles, 'rgba(224,74,74,0.26)', 'rgba(255,140,120,0.55)');
  if (view.abilityTiles) paint(view.abilityTiles, 'rgba(232,180,74,0.30)', 'rgba(255,220,140,0.8)');

  // path preview
  if (view.path && view.path.length > 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const k of view.path.slice(1)) {
      const [x, y] = k.split(',').map(Number);
      ctx.beginPath(); ctx.arc(x * TILE + TILE / 2, y * TILE + TILE / 2, 5, 0, 7); ctx.fill();
    }
  }

  // trees behind units on forest tiles (offset corners)
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (state.map[y][x] !== 'f') continue;
    drawTree(ctx, x * TILE + 17, y * TILE + 30, 0.85);
    drawTree(ctx, x * TILE + 55, y * TILE + 44, 0.7);
  }

  // active unit marker
  const active = view.active;
  if (active && active.hp > 0) {
    const cx = active.px ?? active.x * TILE + TILE / 2, cy = active.py ?? active.y * TILE + TILE / 2;
    const pulse = 1 + Math.sin(time / 260) * 0.07;
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 27 * pulse, 10 * pulse, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    const ay = cy - 58 + Math.sin(time / 300) * 3;
    ctx.beginPath(); ctx.moveTo(cx - 8, ay); ctx.lineTo(cx + 8, ay); ctx.lineTo(cx, ay + 11); ctx.closePath(); ctx.fill();
  }
  if (view.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(view.hover.x * TILE + 2, view.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (view.targets) for (const t of view.targets) {
    const cx = t.x * TILE + TILE / 2, cy = t.y * TILE + TILE / 2;
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 27 + Math.sin(time / 200) * 2, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 22, cy); ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 34, cy);
    ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 22); ctx.moveTo(cx, cy + 22); ctx.lineTo(cx, cy + 34);
    ctx.stroke();
  }

  // units sorted by row for overlap
  const units = state.units.filter(u => u.hp > 0).slice().sort((a, b) => (a.py ?? a.y) - (b.py ?? b.y));
  for (const u of units) {
    const cx = u.px ?? u.x * TILE + TILE / 2;
    const cy = u.py ?? u.y * TILE + TILE / 2;
    if (u.flash > 0) { ctx.globalAlpha = 0.55; }
    drawUnitBody(ctx, u, cx, cy, time);
    ctx.globalAlpha = 1;
    // name + hp bar
    ctx.font = 'bold 11.5px Georgia'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const label = u.name.replace('Warlord ', '');
    const w = ctx.measureText(label).width + 10;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - 62, w, 15, 7); ctx.fill();
    ctx.fillStyle = u.side === 'ally' ? '#bfe0ff' : '#ffc4b8';
    ctx.fillText(label, cx, cy - 50.5);
    const bw = 46, frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(10,8,16,0.8)'; ctx.fillRect(cx - bw / 2 - 1, cy + 27, bw + 2, 8);
    ctx.fillStyle = frac > 0.5 ? '#57c96b' : frac > 0.25 ? '#e8b44a' : '#e04a4a';
    ctx.fillRect(cx - bw / 2, cy + 28, bw * frac, 6);
    if (u.acted && u !== active) {
      ctx.fillStyle = 'rgba(16,12,24,0.42)';
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfc2a4'; ctx.font = 'bold 13px Georgia'; ctx.fillText('✓', cx, cy + 4);
    }
  }

  // particles + floating text
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floats || []) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.size || 21}px Georgia`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,8,0.85)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // vignette
  const v = ctx.createRadialGradient(COLS * TILE / 2, ROWS * TILE / 2, 260, COLS * TILE / 2, ROWS * TILE / 2, 640);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(12,8,24,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
}
export { key };
