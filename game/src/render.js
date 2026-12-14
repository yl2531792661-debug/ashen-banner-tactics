// Ashen Banner — ABSTRACT POSTER rendering (v10).
// Kandinsky/Bauhaus geometry meets neon-noir poster art: bone paper,
// ash black, ember orange, one accent per faction (cyan heroes, magenta
// warband). Characters are geometric emblems — a bold torso shape, a
// signature weapon glyph and an abstract head design per named hero —
// so every unit reads instantly at tile size and as a poster avatar.
import { COLS, ROWS, TILE, CLASSES, BONDS, faceFor } from './config.js';
import { key } from './rules.js';

export const PAL = {
  ink: '#101014', paper: '#f4ead5', paper2: '#e9d9b8', ember: '#ff4d00',
  gold: '#ffb800', ally: '#00c2b8', enemy: '#ff2e63', blue: '#123b8f',
  green: '#14532d',
};
const FONT = "'Archivo','Helvetica Neue',Helvetica,Arial,sans-serif";

function hash(x, y, n = 0) {
  let h = (x * 374761393 + y * 668265263 + n * 974634211) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function poly(ctx, pts, fill, stroke, lw = 3) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function disc(ctx, x, y, r, fill, stroke, lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function halftone(ctx, x0, y0, cols, rows, gap, r, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const rr = r * (1 - (i + j) / (cols + rows) * 0.75);
    if (rr < 0.4) continue;
    ctx.beginPath(); ctx.arc(x0 + i * gap, y0 + j * gap, rr, 0, 7); ctx.fill();
  }
}

// ---- abstract terrain -----------------------------------------------------
// Bone-paper board, black grid, terrain as bold poster shapes. Cover value
// stays readable: black DEF tags on forest / hill / fort / rubble.
function drawTile(ctx, state, x, y, time) {
  const px = x * TILE, py = y * TILE, t = state.map[y][x];
  const cx = px + TILE / 2, cy = py + TILE / 2;
  ctx.fillStyle = (x + y) % 2 ? PAL.paper : PAL.paper2;
  ctx.fillRect(px, py, TILE, TILE);
  // faint dot grid on open ground — graph paper, not grass
  if (t === '.' || t === 'f' || t === 'h' || t === 'r') {
    ctx.fillStyle = 'rgba(16,16,20,0.16)';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      ctx.beginPath(); ctx.arc(px + 18 + i * 18, py + 18 + j * 18, 1.6, 0, 7); ctx.fill();
    }
  }
  if (t === 'w') { // river: deep blue field, bone wave bars, halftone edge
    ctx.fillStyle = PAL.blue; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wy = py + 18 + i * 18 + Math.sin(time / 620 + x * 1.3 + i * 2) * 2.4;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy); ctx.quadraticCurveTo(px + 24, wy - 8, px + 38, wy);
      ctx.quadraticCurveTo(px + 50, wy + 7, px + 64, wy); ctx.stroke();
    }
    halftone(ctx, px + 8, py + 8, 3, 3, 9, 2.6, 'rgba(244,234,213,0.5)');
  } else if (t === 'b') { // bridge: ember planks, black rails, diagonal slash
    ctx.fillStyle = PAL.blue; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = PAL.ember; ctx.fillRect(px + 7, py, TILE - 14, TILE);
    ctx.fillStyle = PAL.ink;
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 7, py + 8 + i * 17, TILE - 14, 4);
    ctx.fillRect(px + 2, py, 6, TILE); ctx.fillRect(px + TILE - 8, py, 6, TILE);
    poly(ctx, [[px + 12, py + TILE], [px + 34, py], [px + 46, py], [px + 24, py + TILE]], 'rgba(244,234,213,0.35)');
  } else if (t === 'f') { // pinewood: black-green triangle cluster
    drawTree(ctx, px + 20, py + 44, 1.05, time);
    drawTree(ctx, px + 52, py + 38, 0.85, time);
    drawTree(ctx, px + 37, py + 60, 0.72, time);
  } else if (t === 'h') { // high ground: contour rings + summit triangle
    ctx.strokeStyle = 'rgba(16,16,20,0.55)'; ctx.lineWidth = 2.4;
    for (const r of [27, 19, 11]) { ctx.beginPath(); ctx.arc(cx, cy + 8, r, Math.PI, 0); ctx.stroke(); }
    poly(ctx, [[cx - 17, cy + 20], [cx, cy - 24], [cx + 17, cy + 20]], PAL.gold, PAL.ink, 3);
    poly(ctx, [[cx, cy - 24], [cx + 17, cy + 20], [cx, cy + 20]], 'rgba(16,16,20,0.28)');
    disc(ctx, cx + 22, cy - 20, 6, PAL.ember, PAL.ink, 2.4);
  } else if (t === 'r') { // rubble: scattered grey shards
    for (let i = 0; i < 6; i++) {
      const rx = px + 12 + hash(x, y, i + 20) * 44, ry = py + 16 + hash(y, x, i + 30) * 40;
      const s = 7 + hash(x, y, i + 35) * 9;
      poly(ctx, [[rx, ry], [rx + s, ry - s * 0.8], [rx + s * 1.7, ry + s * 0.3], [rx + s * 0.5, ry + s * 0.7]],
           i % 2 ? '#8d8578' : '#5c564c', PAL.ink, 2.2);
    }
  } else if (t === 'F') { // fort: black block, crenellations, ember pennant
    ctx.fillStyle = PAL.ink; ctx.fillRect(px + 9, py + 16, TILE - 18, TILE - 24);
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 9 + i * 14.5, py + 8, 9, 10);
    ctx.fillStyle = PAL.paper; ctx.fillRect(px + 29, py + 34, 14, 22); // gate
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + 36, py + 30); ctx.lineTo(px + 36, py + 4); ctx.stroke();
    const wv = Math.sin(time / 380 + x) * 2;
    poly(ctx, [[px + 36, py + 4], [px + 56, py + 9 + wv], [px + 36, py + 15]], PAL.ember, PAL.ink, 2);
    disc(ctx, cx, cy - 2, 5, PAL.gold, null);
  }
  if (state.fires && state.fires[key(x, y)]) { // burning pinewood: ember triangles, scorch, FIRE tag
    ctx.fillStyle = 'rgba(16,16,20,0.55)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    for (let i = 0; i < 5; i++) {
      const fx = px + 12 + i * 12, fh = (22 + hash(x, y, i + 50) * 20) * (1 + Math.sin(time / 150 + i * 1.7 + x) * 0.16);
      poly(ctx, [[fx - 8, py + TILE - 8], [fx, py + TILE - 8 - fh], [fx + 8, py + TILE - 8]],
           i % 2 ? PAL.ember : PAL.gold, PAL.ink, 2);
    }
    ctx.font = `900 10px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillStyle = PAL.ink; ctx.fillRect(px + 3, py + 3, 34, 14);
    ctx.fillStyle = PAL.gold; ctx.fillText('🔥FIRE', px + 20, py + 14);
  }
  // hard black grid — the poster frame
  ctx.strokeStyle = 'rgba(16,16,20,0.75)'; ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
  const badge = { f: 'DEF+2', h: 'DEF+1', F: 'DEF+3', r: 'DEF+1' }[t];
  if (badge) {
    ctx.font = `900 9.5px ${FONT}`; ctx.textAlign = 'center';
    const bw = ctx.measureText(badge).width + 10;
    ctx.fillStyle = PAL.ink; ctx.fillRect(px + TILE - bw - 3, py + TILE - 16, bw, 13);
    ctx.fillStyle = PAL.paper; ctx.fillText(badge, px + TILE - bw / 2 - 3, py + TILE - 6);
  }
}

function drawTree(ctx, cx, cy, s, time) {
  const sway = Math.sin(time / 1600 + cx * 0.05) * 1.2 * s;
  ctx.fillStyle = PAL.ink; ctx.fillRect(cx - 2 * s, cy + 6 * s, 4 * s, 12 * s);
  poly(ctx, [[cx - 17 * s, cy + 10 * s], [cx + sway, cy - 26 * s], [cx + 17 * s, cy + 10 * s]],
       PAL.green, PAL.ink, 2.6);
  poly(ctx, [[cx + sway, cy - 26 * s], [cx + 17 * s, cy + 10 * s], [cx + 2 * s, cy + 10 * s]],
       'rgba(244,234,213,0.22)');
  disc(ctx, cx + sway, cy - 26 * s, 3 * s, PAL.ember, null);
}

const CLASS_ICON = {
  knight: '⚑', lancer: '➤', archer: '➶', mage: '✦', cleric: '✚',
  brute: '✕', skirm: '»', hexer: '☾', slinger: '●', warlord: '♛',
  cultist: '✙', imp: '✸',
};

// ---- abstract heads -------------------------------------------------------
// One geometric head design per named hero; enemy classes get variants from
// their face data (tusks / eyepatch / mask / pointy ears). r = head radius.
function drawHead(ctx, u, cx, cy, r, time) {
  const f = faceFor(u);
  const c = CLASSES[u.cls];
  ctx.save();
  ctx.translate(cx, cy);
  const S = r / 13; ctx.scale(S, S); // design in a 26px head box
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // signature backdrop shape behind the head (the emblem)
  const haloCol = u.side === 'ally' ? PAL.ally : PAL.enemy;
  if (u.cls === 'mage' || u.cls === 'hexer') disc(ctx, 0, -2, 17, 'none', haloCol, 2.6);
  if (u.cls === 'cleric') disc(ctx, 0, -2, 17.5, 'none', PAL.gold, 3);
  if (u.cls === 'warlord') { // crown shards radiate behind
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.42;
      poly(ctx, [[Math.cos(a) * 12, Math.sin(a) * 12 - 2],
                 [Math.cos(a) * 23, Math.sin(a) * 23 - 2],
                 [Math.cos(a + 0.3) * 12, Math.sin(a + 0.3) * 12 - 2]], PAL.ember, PAL.ink, 2);
    }
  }
  // hair mass behind (ponytail / braid / long hair / wild mane)
  if (f.style === 'ponytail') { // Wren: copper swoosh
    poly(ctx, [[7, -10], [20, -16], [17, 2], [21, 14], [10, 8], [9, -2]], f.hair, PAL.ink, 2.4);
  } else if (f.style === 'braid') { // Tamsin: braid of beads down one side
    for (let i = 0; i < 5; i++) disc(ctx, 12.5 - i * 0.8, -4 + i * 5.2, 3.4 - i * 0.25, f.hair, PAL.ink, 1.8);
    disc(ctx, 8.6, 20, 2.2, PAL.gold, PAL.ink, 1.4);
  } else if (f.style === 'long' || f.style === 'wild') {
    poly(ctx, [[-13, 12], [-14, -8], [-7, -15], [0, -11], [7, -16], [14, -8], [13, 12], [7, 6], [0, 11], [-7, 6]],
         f.hair, PAL.ink, 2.4);
  }
  if (f.ears === 'pointy') { // skirmisher goblin ears
    poly(ctx, [[-10, -4], [-21, -11], [-11, 3]], f.skin, PAL.ink, 2.2);
    poly(ctx, [[10, -4], [21, -11], [11, 3]], f.skin, PAL.ink, 2.2);
  }
  // face shape: square jaw Bram, angular Varg, wide brute, small skirm
  if (u.name === 'Ser Bram') {
    ctx.fillStyle = f.skin; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.roundRect(-11, -13, 22, 26, 5); ctx.fill(); ctx.stroke();
  } else if (u.cls === 'warlord') {
    poly(ctx, [[-11, -12], [11, -12], [13, 2], [6, 14], [-6, 14], [-13, 2]], f.skin, PAL.ink, 2.8);
  } else if (u.cls === 'brute') {
    ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 11.5, 0, 0, 7);
    ctx.fillStyle = f.skin; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.8; ctx.stroke();
  } else {
    disc(ctx, 0, 0, u.cls === 'skirm' ? 11 : 12.5, f.skin, PAL.ink, 2.8);
  }
  // split-face shading: one flat shadow half — pure poster
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, 12.6, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(16,16,20,0.16)'; ctx.fillRect(0, -14, 14, 28);
  ctx.restore();
  // beard masses
  if (f.beard === 'full' || f.beard === 'long') {
    const bl = f.beard === 'long' ? 30 : 15;
    poly(ctx, [[-10, 3], [10, 3], [6, bl], [0, bl + 4], [-6, bl]], f.beardColor || f.hair, PAL.ink, 2.4);
  } else if (f.beard === 'stubble') {
    ctx.fillStyle = 'rgba(16,16,20,0.35)';
    ctx.beginPath(); ctx.arc(0, 3, 10.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
  }
  // hair cap / headgear per class
  if (u.cls === 'knight') { // steel helm band + ember plume slash
    ctx.fillStyle = '#dfe6ee'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -1, 12.8, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.fillRect(-12.8, -3.4, 25.6, 3.6);
    poly(ctx, [[-2, -13], [15, -19], [16, -8], [3, -10]], PAL.ember, PAL.ink, 2);
  } else if (u.cls === 'lancer') { // dawn cap + feather slash
    ctx.fillStyle = c.dark; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -1, 12.8, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.gold; ctx.fillRect(-12.8, -3.2, 25.6, 3.2);
    poly(ctx, [[6, -12], [17, -22], [13, -9]], PAL.gold, PAL.ink, 2);
  } else if (u.cls === 'archer') { // hood point
    poly(ctx, [[-13, -2], [-8, -14], [6, -17], [15, -9], [13, -2], [6, -6], [-6, -6]],
         c.dark, PAL.ink, 2.4);
    poly(ctx, [[9, -13], [18, -20], [14, -9]], PAL.gold, PAL.ink, 1.8);
  } else if (u.cls === 'mage' || u.cls === 'hexer') { // tall triangle hat / crescent
    if (u.cls === 'mage') {
      poly(ctx, [[-14, -6], [3, -34], [8, -20], [14, -6]], c.color, PAL.ink, 2.6);
      ctx.fillStyle = PAL.ink; ctx.fillRect(-16, -8.5, 32, 4.4);
      ctx.fillStyle = PAL.gold; ctx.font = `900 11px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('✦', 1, -15);
    } else {
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(4, -15, 8, Math.PI * 0.7, Math.PI * 1.75); ctx.stroke();
      if (f.mask === 'half') { // porcelain half-mask
        ctx.fillStyle = PAL.paper; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 12.4, -Math.PI / 2, Math.PI / 2); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }
  } else if (u.cls === 'cleric') { // veil arc + bun + circlet gem
    disc(ctx, 0, -15, 5.5, f.hair, PAL.ink, 2.2);
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -1, 13.4, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -1, 12.6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    disc(ctx, 0, -13.4, 3, PAL.ember, PAL.ink, 1.8);
  } else if (u.cls === 'cultist') { // ash hood + magenta cross brand
    poly(ctx, [[-14, 2], [-10, -14], [0, -19], [10, -14], [14, 2], [8, -5], [-8, -5]],
         c.dark, PAL.ink, 2.4);
    ctx.fillStyle = '#ff5fa2';
    ctx.fillRect(-1.6, -17, 3.2, 9); ctx.fillRect(-4.4, -14.4, 8.8, 3);
  } else if (u.cls === 'imp') { // ember horns, flame crest
    poly(ctx, [[-11, -8], [-18, -20], [-5, -13]], PAL.ink, null);
    poly(ctx, [[11, -8], [18, -20], [5, -13]], PAL.ink, null);
    const fl = 1 + Math.sin(time / 180 + u.x) * 0.14;
    poly(ctx, [[-6, -11], [0, -24 * fl], [6, -11]], PAL.ember, PAL.ink, 2);
    poly(ctx, [[-3, -11], [0, -18 * fl], [3, -11]], PAL.gold, null);
  } else if (f.style === 'mohawk') {
    for (let i = -2; i <= 2; i++)
      poly(ctx, [[i * 4.4 - 2.4, -10], [i * 4.4, -21 - (2 - Math.abs(i)) * 2], [i * 4.4 + 2.4, -10]],
           f.hair, PAL.ink, 1.8);
  } else if (u.cls === 'slinger') { // head band
    ctx.fillStyle = c.color; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -1, 12.8, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    poly(ctx, [[11, -8], [19, -3], [12, -1]], c.color, PAL.ink, 2);
  } else if (f.style === 'short' || f.style === 'bun') {
    ctx.fillStyle = f.hair;
    ctx.beginPath(); ctx.arc(0, -2.4, 12.4, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
    if (f.style === 'bun') disc(ctx, 0, -15, 5, f.hair, PAL.ink, 2);
  }
  if (f.crown) { // Varg's jagged ash crown over the shards
    poly(ctx, [[-12, -9], [-9, -20], [-4, -11], [0, -23], [4, -11], [9, -20], [12, -9]],
         PAL.ink, PAL.ember, 2);
    disc(ctx, 0, -13, 2.6, PAL.ember, null);
  }
  // eyes: bold slits/dots; one ember eye for Varg & glow variants
  const eyeY = f.mask === 'cloth' ? -1 : 0;
  for (const s of [-1, 1]) {
    const glow = f.glowEye && s === 1;
    if (f.eyepatch && s === -1) {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(4, 3); ctx.stroke();
      disc(ctx, -5, eyeY, 4.4, PAL.ink, null);
      continue;
    }
    if (f.expr === 'calm' || f.expr === 'gentle') {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(s * 7.4, eyeY); ctx.lineTo(s * 3.4, eyeY); ctx.stroke();
    } else {
      disc(ctx, s * 5.4, eyeY, glow ? 3 : 2.5, glow ? PAL.ember : PAL.ink, null);
      if (glow) disc(ctx, s * 5.4, eyeY, 5.6, 'none', 'rgba(255,77,0,0.55)', 2);
    }
    // brow slash sets the expression
    const tilt = { stern: 2.6, angry: 3.4, menacing: 3.8, wild: -2, grin: -1.2, sly: 1.6 }[f.expr] || 0;
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = f.brow === 'heavy' ? 3.4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(s * 8.6, eyeY - 5.4 - tilt * 0.4);
    ctx.lineTo(s * 2.6, eyeY - 5.4 + tilt * 0.6);
    ctx.stroke();
  }
  if (f.glasses) { // Odo: two bold rings
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 5.6, 0, 5, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-0.8, -1); ctx.lineTo(0.8, -1); ctx.stroke();
  }
  // mouth (hidden by beard / cloth mask)
  if (f.mask === 'cloth') {
    ctx.fillStyle = '#3a3f4a'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 2, 12.2, 0.08 * Math.PI, 0.92 * Math.PI); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-8, 7); ctx.lineTo(8, 7); ctx.stroke();
  } else if (!f.beard || f.beard === 'none' || f.beard === 'stubble') {
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (f.expr === 'grin' || f.expr === 'wild') ctx.arc(0, 4.6, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (f.expr === 'angry' || f.expr === 'menacing') { ctx.moveTo(-4.6, 8.4); ctx.lineTo(4.6, 6.8); }
    else if (f.expr === 'sly') { ctx.moveTo(-4, 7.6); ctx.quadraticCurveTo(2, 9.4, 5.4, 6); }
    else ctx.arc(0, 4.8, 3.8, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
  }
  if (f.tusks) for (const s of [-1, 1])
    poly(ctx, [[s * 7.6, 9], [s * 9.6, 3.4], [s * 4.8, 8]], PAL.paper, PAL.ink, 1.8);
  if (f.freckles) {
    ctx.fillStyle = 'rgba(120,60,30,0.75)';
    for (const [fx, fy] of [[-8, 4], [-5.4, 5.4], [5.4, 5.4], [8, 4], [0, 5.8]]) {
      ctx.beginPath(); ctx.arc(fx, fy, 1, 0, 7); ctx.fill();
    }
  }
  if (f.scar === 'cheek' || f.scar === 'face' || f.scar === 'brow') {
    ctx.strokeStyle = f.scar === 'face' ? PAL.paper : 'rgba(160,60,50,0.9)';
    ctx.lineWidth = f.scar === 'face' ? 2.8 : 2;
    ctx.beginPath();
    if (f.scar === 'face') { ctx.moveTo(-8, -9); ctx.lineTo(6, 10); }
    else if (f.scar === 'brow') { ctx.moveTo(-8.6, -8); ctx.lineTo(-4.6, -2); }
    else { ctx.moveTo(7.6, 2); ctx.lineTo(10, 7.4); }
    ctx.stroke();
    if (f.scar === 'face') { // stitches
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const t = i / 3, sx = -8 + 14 * t, sy = -9 + 19 * t;
        ctx.beginPath(); ctx.moveTo(sx - 2.4, sy + 1.8); ctx.lineTo(sx + 2.4, sy - 1.8); ctx.stroke();
      }
    }
  }
  if (f.earring) disc(ctx, -12.4, 4.6, 2.4, PAL.gold, PAL.ink, 1.4);
  if (f.mole) disc(ctx, 7.4, 6.4, 1.3, PAL.ink, null);
  ctx.restore();
}

// ---- signature weapon glyphs ----------------------------------------------
// Big abstract shapes at the unit's right hand. The bow keeps its draw
// animation (string + arrow pull back on attack).
function drawWeapon(ctx, u, cx, cy, time) {
  const c = CLASSES[u.cls];
  ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const draw = u.drawAnim ? Math.sin(Math.min(1, u.drawAnim.t) * Math.PI) : 0;
  switch (u.cls) {
    case 'knight': { // diagonal banner sword
      ctx.rotate(0.5);
      poly(ctx, [[14, -34], [19, -14], [13, -12], [10, -30]], '#eef3f8', PAL.ink, 2.6);
      ctx.fillStyle = PAL.gold; ctx.fillRect(4, -13, 17, 4.6);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.strokeRect(4, -13, 17, 4.6);
      ctx.fillStyle = PAL.ink; ctx.fillRect(10.6, -8.4, 4.4, 10);
      disc(ctx, 12.8, 4.6, 3.6, PAL.ember, PAL.ink, 2);
      break;
    }
    case 'lancer': { // long dawn lance, pennant triangle
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(10, 24); ctx.lineTo(24, -34); ctx.stroke();
      poly(ctx, [[24, -44], [30, -28], [19, -30]], PAL.paper, PAL.ink, 2.4);
      poly(ctx, [[21, -30], [36, -24], [20, -17]], PAL.gold, PAL.ink, 2.2);
      disc(ctx, 9, 26, 4, PAL.ink, null);
      break;
    }
    case 'archer': case 'slinger': { // great arc bow, string, arrow
      const bone = u.cls === 'slinger';
      const gx = 17, gy = -2, pull = 3 + draw * 11;
      ctx.strokeStyle = bone ? PAL.paper : '#5a3a1a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(gx - 6, gy, 27, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gx - 6, gy, 30.4, -1.15, 1.15); ctx.stroke();
      const top = [gx - 6 + Math.cos(-1.15) * 27, gy + Math.sin(-1.15) * 27];
      const bot = [gx - 6 + Math.cos(1.15) * 27, gy + Math.sin(1.15) * 27];
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(gx - pull, gy);
      ctx.lineTo(bot[0], bot[1]); ctx.stroke();
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(gx - pull - 3, gy); ctx.lineTo(gx + 22, gy); ctx.stroke();
      poly(ctx, [[gx + 31, gy], [gx + 20, gy - 4.6], [gx + 20, gy + 4.6]], PAL.ember, PAL.ink, 2);
      poly(ctx, [[gx - pull - 3, gy], [gx - pull - 10, gy - 5], [gx - pull - 8, gy]], PAL.gold, PAL.ink, 1.6);
      poly(ctx, [[gx - pull - 3, gy], [gx - pull - 10, gy + 5], [gx - pull - 8, gy]], c.color, PAL.ink, 1.6);
      disc(ctx, gx + 2, gy, 3.4, PAL.gold, PAL.ink, 1.8); // rune stud
      break;
    }
    case 'mage': case 'hexer': { // staff: black rod, orbiting orb
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(15, 26); ctx.lineTo(21, -22); ctx.stroke();
      const pulse = 1 + Math.sin(time / 300 + u.x) * 0.12;
      disc(ctx, 22, -29, 8.5 * pulse, u.cls === 'mage' ? PAL.ember : '#ff5fa2', PAL.ink, 2.6);
      disc(ctx, 19.4, -32, 2.6, PAL.paper, null);
      ctx.strokeStyle = u.cls === 'mage' ? PAL.gold : PAL.paper; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(22, -29, 13.5, time / 700, time / 700 + 4.2); ctx.stroke();
      break;
    }
    case 'cleric': { // lantern on a crook — a glowing circle, her emblem
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(14, 26); ctx.lineTo(19, -26);
      ctx.quadraticCurveTo(19, -34, 27, -33); ctx.stroke();
      const sway = Math.sin(time / 520 + u.y) * 2;
      disc(ctx, 27 + sway, -20, 10.5, PAL.gold, PAL.ink, 2.8);
      disc(ctx, 27 + sway, -20, 5, PAL.ember, null);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(27 + sway, -33); ctx.lineTo(27 + sway, -30.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(27 + sway, -20, 14.5, 0, 7);
      ctx.strokeStyle = 'rgba(255,184,0,0.5)'; ctx.stroke();
      break;
    }
    case 'brute': case 'warlord': { // crescent axe wedge
      const big = u.cls === 'warlord' ? 1.22 : 1;
      ctx.scale(big, big);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(12, 26); ctx.lineTo(20, -26); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(20, -30); ctx.quadraticCurveTo(40, -26, 38, -4);
      ctx.quadraticCurveTo(30, -12, 21, -12); ctx.closePath();
      ctx.fillStyle = '#eef3f8'; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.8; ctx.stroke();
      poly(ctx, [[20, -30], [12, -24], [20, -18]], PAL.ink, null);
      if (u.cls === 'warlord') disc(ctx, 17, -2, 3.2, PAL.ember, null);
      break;
    }
    case 'cultist': { // ash censer staff: black rod, magenta cross orb
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(15, 26); ctx.lineTo(20, -24); ctx.stroke();
      const pulse = 1 + Math.sin(time / 360 + u.x) * 0.1;
      disc(ctx, 21, -30, 9 * pulse, '#ff5fa2', PAL.ink, 2.6);
      ctx.fillStyle = PAL.paper;
      ctx.fillRect(19.4, -36, 3.2, 12); ctx.fillRect(15, -32.6, 12, 3.2);
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(21, -30, 14, time / 800, time / 800 + 4); ctx.stroke();
      break;
    }
    case 'imp': { // living bomb: ember flame orb, sparking fuse
      const pulse = 1 + Math.sin(time / 160 + u.x * 2) * 0.16;
      poly(ctx, [[16, -8], [24, -30 * pulse], [30, -14], [34, -26], [34, -4], [24, 4]],
           PAL.ember, PAL.ink, 2.6);
      poly(ctx, [[21, -8], [26, -20 * pulse], [30, -8]], PAL.gold, null);
      disc(ctx, 26, -34 * pulse, 3, PAL.paper, null);
      break;
    }
    case 'skirm': { // fang dagger, two slashes
      poly(ctx, [[13, 8], [30, -14], [32, -2], [19, 12]], PAL.paper, PAL.ink, 2.6);
      ctx.fillStyle = PAL.ink; ctx.fillRect(9, 8, 10, 4.6);
      ctx.strokeStyle = PAL.enemy; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(24, 2); ctx.lineTo(36, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(32, 0); ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// Torso silhouettes: the body shape IS the class.
const TORSO = {
  knight:  [[-16, 26], [-15, -4], [-8, -10], [8, -10], [15, -4], [16, 26]],
  lancer:  [[-11, 26], [-13, -2], [-4, -12], [7, -10], [12, 4], [10, 26]],
  archer:  [[-10, 26], [-11, -4], [-5, -11], [6, -11], [11, -2], [10, 26]],
  mage:    [[-15, 26], [-8, -8], [0, -13], [8, -8], [15, 26]],
  cleric:  [[-14, 26], [-12, -4], [-6, -11], [6, -11], [12, -4], [14, 26]],
  brute:   [[-19, 26], [-18, -2], [-10, -11], [10, -11], [18, -2], [19, 26]],
  skirm:   [[0, 27], [-13, 6], [-8, -9], [8, -9], [13, 6]],
  hexer:   [[-12, 26], [-7, -10], [0, -15], [7, -10], [12, 26]],
  slinger: [[-11, 26], [-12, -3], [-5, -11], [6, -11], [12, -1], [11, 26]],
  warlord: [[-19, 26], [-18, -5], [-9, -12], [9, -12], [18, -5], [19, 26]],
  cultist: [[-15, 26], [-9, -9], [0, -14], [9, -9], [15, 26]],
  imp:     [[0, 24], [-12, 8], [-7, -7], [7, -7], [12, 8]],
};

export function drawUnitBody(ctx, u, cx, cy, time, opts = {}) {
  const c = CLASSES[u.cls];
  const boss = !!c.boss;
  const S = (boss ? 1.24 : 1.06) * (opts.scale || 1);
  const bob = opts.avatar ? 0 : Math.sin(time / 480 + u.x * 1.7 + u.y) * 1.6;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(S, S);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const faction = u.side === 'ally' ? PAL.ally : PAL.enemy;
  if (!opts.avatar) {
    // hard poster shadow + faction base ring
    ctx.fillStyle = 'rgba(16,16,20,0.85)';
    ctx.beginPath(); ctx.ellipse(4, 28, 24, 7.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = faction; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.ellipse(0, 26, 23, 8, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = PAL.paper;
    ctx.beginPath(); ctx.ellipse(0, 26, 19, 6, 0, 0, 7); ctx.fill();
  }
  if (boss) { // dread sun-disc behind Varg, flares when enraged
    const pulse = (u.enraged ? 1.12 : 1) + Math.sin(time / (u.enraged ? 190 : 420)) * 0.05;
    disc(ctx, 0, -6, 34 * pulse, u.enraged ? PAL.ember : 'rgba(255,46,99,0.85)', PAL.ink, 3);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + time / 4000;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 36 * pulse, -6 + Math.sin(a) * 36 * pulse);
      ctx.lineTo(Math.cos(a) * 43 * pulse, -6 + Math.sin(a) * 43 * pulse);
      ctx.stroke();
    }
  }
  // cape: two black triangles fanning behind (warlord / knight / hexer)
  if (u.cls === 'warlord' || u.cls === 'knight' || u.cls === 'hexer') {
    const sway = Math.sin(time / 620 + u.x) * 2;
    poly(ctx, [[-8, -8], [-26 + sway, 26], [-4, 26]], PAL.ink, null);
    poly(ctx, [[8, -8], [24 + sway, 26], [4, 26]], PAL.ink, null);
  }
  // torso colour field with diagonal slash + chest emblem
  const torso = TORSO[u.cls] || TORSO.knight;
  poly(ctx, torso, c.color, PAL.ink, 3.2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(torso[0][0], torso[0][1]);
  for (const p of torso.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath(); ctx.clip();
  poly(ctx, [[-20, 26], [6, -14], [16, -14], [-6, 26]], 'rgba(244,234,213,0.30)');
  ctx.fillStyle = 'rgba(16,16,20,0.30)'; ctx.fillRect(4, -14, 18, 42); // split shade
  ctx.fillStyle = PAL.ink; ctx.fillRect(-20, 12, 40, 5); // belt bar
  ctx.restore();
  disc(ctx, 0, 2, 6.4, PAL.paper, PAL.ink, 2.4);
  ctx.fillStyle = PAL.ink; ctx.font = `900 10px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(CLASS_ICON[u.cls] || '✦', 0, 5.6);
  // shield glyph for the front line
  if (u.cls === 'knight' || u.cls === 'brute' || u.cls === 'warlord') {
    poly(ctx, [[-24, -8], [-11, -8], [-11, 8], [-17.5, 17], [-24, 8]],
         u.cls === 'knight' ? PAL.paper : PAL.ink, PAL.ink, 2.8);
    ctx.fillStyle = u.cls === 'knight' ? PAL.ember : PAL.enemy;
    ctx.font = `900 11px ${FONT}`;
    ctx.fillText(u.cls === 'knight' ? '⚑' : '☠', -17.5, 5);
  }
  drawWeapon(ctx, u, 4, 0, time);
  drawHead(ctx, u, 0, -21, boss ? 15 : 13.5, time);
  if (u.stunned) {
    ctx.fillStyle = PAL.gold; ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    const sy = -52 + Math.sin(time / 200) * 2.5;
    ctx.strokeText('✦ ✦', 0, sy); ctx.fillText('✦ ✦', 0, sy);
  }
  ctx.restore();
}

// ---- avatar heads (victory lineup + panel) --------------------------------
// A poster plate: class-colour field, black diagonal, bone disc, halftone
// corner, and the hero's abstract HEAD huge in the middle. Album-cover
// energy; the fallen are greyed by CSS.
export function drawBustPortrait(ctx, u, w, h, time = 900) {
  const c = CLASSES[u.cls];
  const faction = u.side === 'ally' ? PAL.ally : PAL.enemy;
  ctx.fillStyle = c.color; ctx.fillRect(0, 0, w, h);
  // diagonal black slash + ember counter-slash
  poly(ctx, [[-w * 0.2, h], [w * 0.55, 0], [w * 0.78, 0], [w * 0.03, h]], PAL.ink);
  poly(ctx, [[w * 0.62, h], [w * 1.05, h * 0.32], [w, h * 0.32], [w * 0.78, h]], PAL.ember);
  halftone(ctx, w * 0.06, h * 0.06, 5, 5, w * 0.055, w * 0.02, 'rgba(16,16,20,0.55)');
  halftone(ctx, w * 0.72, h * 0.74, 4, 4, w * 0.055, w * 0.018, 'rgba(244,234,213,0.65)');
  // radiating poster rays behind the head
  ctx.save();
  ctx.translate(w / 2, h * 0.46);
  ctx.strokeStyle = 'rgba(244,234,213,0.5)'; ctx.lineWidth = Math.max(2, w * 0.014);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + 0.26;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * w * 0.30, Math.sin(a) * w * 0.30);
    ctx.lineTo(Math.cos(a) * w * 0.40, Math.sin(a) * w * 0.40);
    ctx.stroke();
  }
  ctx.restore();
  // bone disc + faction ring
  disc(ctx, w / 2, h * 0.46, w * 0.335, PAL.paper, PAL.ink, Math.max(3, w * 0.02));
  ctx.strokeStyle = faction; ctx.lineWidth = Math.max(3, w * 0.024);
  ctx.beginPath(); ctx.arc(w / 2, h * 0.46, w * 0.375, Math.PI * 0.72, Math.PI * 1.62); ctx.stroke();
  ctx.strokeStyle = PAL.ember;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.46, w * 0.375, -Math.PI * 0.28, Math.PI * 0.38); ctx.stroke();
  // shoulders trapezoid at the base so the head sits on a body hint
  poly(ctx, [[w * 0.24, h], [w * 0.36, h * 0.80], [w * 0.64, h * 0.80], [w * 0.76, h]],
       PAL.ink, null);
  poly(ctx, [[w * 0.36, h * 0.80], [w * 0.64, h * 0.80], [w * 0.68, h], [w * 0.32, h]],
       c.dark, null);
  // THE HEAD — huge, abstract, unmistakably theirs
  drawHead(ctx, { ...u, x: 0, y: 0 }, w / 2, h * 0.46, w * 0.235, time);
  // class glyph chip + hard frame
  disc(ctx, w * 0.845, h * 0.145, w * 0.085, PAL.ink, PAL.paper, Math.max(2, w * 0.014));
  ctx.fillStyle = PAL.paper; ctx.font = `900 ${Math.round(w * 0.085)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(CLASS_ICON[u.cls] || '✦', w * 0.845, h * 0.145 + w * 0.032);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = Math.max(4, w * 0.03);
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
}
export { drawBustPortrait as drawAvatarPortrait };

// ---- board ------------------------------------------------------------------
function overlayTiles(ctx, tiles, fill, stroke, time, chevrons) {
  for (const t of tiles) {
    const px = t.x * TILE, py = t.y * TILE;
    ctx.fillStyle = fill;
    ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    if (stroke) {
      ctx.strokeStyle = stroke; ctx.lineWidth = 3;
      ctx.strokeRect(px + 4.5, py + 4.5, TILE - 9, TILE - 9);
    }
    if (chevrons) {
      const a = 0.45 + 0.45 * Math.abs(Math.sin(time / 420 + t.x + t.y));
      ctx.strokeStyle = `rgba(255,46,99,${a})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const cx = px + TILE / 2, cy = py + TILE / 2;
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy - 7); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx + 11, cy - 7);
      ctx.stroke();
    }
  }
}

export function drawBoard(ctx, state, view) {
  const { time } = view;
  const W = COLS * TILE, H = ROWS * TILE;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (view.shake > 0.2) {
    const s = view.shake;
    ctx.translate(Math.sin(time / 17) * s, Math.cos(time / 13) * s * 0.7);
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y, time);
  // poster composition over the field: ember sun-disc top-left, contour
  // arcs, halftone corner — graphic, never hiding a unit
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  disc(ctx, 54, 40, 92, 'rgba(255,77,0,0.20)', null);
  ctx.restore();
  ctx.strokeStyle = 'rgba(16,16,20,0.35)'; ctx.lineWidth = 2.4;
  for (const r of [104, 122, 140]) { ctx.beginPath(); ctx.arc(54, 40, r, 0.15, 1.5); ctx.stroke(); }
  halftone(ctx, W - 118, H - 104, 6, 5, 17, 4.6, 'rgba(16,16,20,0.28)');

  // enemy threat range: magenta hatch tiles
  if (view.threat) {
    ctx.save();
    for (const k of view.threat) {
      const [tx, ty] = k.split(',').map(Number);
      const px = tx * TILE, py = ty * TILE;
      ctx.fillStyle = 'rgba(255,46,99,0.16)';
      ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(255,46,99,0.65)'; ctx.lineWidth = 2.6;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.fillStyle = PAL.enemy; ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('⚠', px + TILE - 13, py + 18);
    }
    ctx.restore();
  }
  // enemy intent telegraphs: bold magenta arrow foe -> victim
  if (view.intents) {
    ctx.save();
    for (const it of view.intents) {
      if (!it.target) continue;
      const ex = it.unit.x * TILE + 36, ey = it.unit.y * TILE + 30;
      const tx = it.target.x * TILE + 36, ty = it.target.y * TILE + 30;
      const urgent = it.lethal;
      ctx.lineCap = 'round';
      ctx.strokeStyle = PAL.paper; ctx.lineWidth = urgent ? 8 : 7;
      ctx.setLineDash([8, 7]); ctx.lineDashOffset = -time / 34;
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + tx) / 2, Math.min(ey, ty) - 34, tx, ty); ctx.stroke();
      ctx.strokeStyle = it.heal ? '#1fae54' : urgent ? '#ff1e1e' : PAL.enemy;
      ctx.lineWidth = urgent ? 4.6 : 3.8;
      ctx.setLineDash([8, 7]); ctx.lineDashOffset = -time / 34;
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + tx) / 2, Math.min(ey, ty) - 34, tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(ty - (Math.min(ey, ty) - 34), tx - (ex + tx) / 2);
      poly(ctx, [[tx + Math.cos(ang) * 5, ty + Math.sin(ang) * 5],
                 [tx + Math.cos(ang + 2.6) * 15, ty + Math.sin(ang + 2.6) * 15],
                 [tx + Math.cos(ang - 2.6) * 15, ty + Math.sin(ang - 2.6) * 15]],
           it.heal ? '#1fae54' : urgent ? '#ff1e1e' : PAL.enemy, PAL.ink, 2);
      const gx = it.dest.x * TILE + 36, gy = it.dest.y * TILE + 50;
      ctx.strokeStyle = it.heal ? '#1fae54' : PAL.enemy; ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.ellipse(gx, gy, 25, 9.5, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const label = it.heal ? '✙ +' + it.dmg : (urgent ? '☠ ' : '⚔ ') + it.dmg;
      ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center';
      const bw = ctx.measureText(label).width + 16;
      const pulse = urgent ? 1 + Math.sin(time / 180) * 0.09 : 1;
      ctx.save(); ctx.translate(tx + 28, ty - 36); ctx.scale(pulse, pulse); ctx.rotate(-0.06);
      ctx.fillStyle = it.heal ? '#146c38' : urgent ? '#c40000' : PAL.ink;
      ctx.strokeStyle = PAL.paper; ctx.lineWidth = 2;
      ctx.fillRect(-bw / 2, -12, bw, 23); ctx.strokeRect(-bw / 2, -12, bw, 23);
      ctx.fillStyle = PAL.paper; ctx.fillText(label, 0, 5);
      ctx.restore();
    }
    ctx.restore();
  }
  // support bonds: cyan dashed thread + diamond
  ctx.save();
  for (const [aName, bName] of BONDS) {
    const a = state.units.find(u => u.hp > 0 && u.name === aName);
    const b = state.units.find(u => u.hp > 0 && u.name === bName);
    if (!a || !b || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) continue;
    const ax = a.x * TILE + 36, ay = a.y * TILE + 14, bx = b.x * TILE + 36, by = b.y * TILE + 14;
    ctx.strokeStyle = PAL.ally; ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]); ctx.lineDashOffset = -time / 40;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 18, bx, by); ctx.stroke(); ctx.setLineDash([]);
    const beat = 1 + Math.sin(time / 300) * 0.18;
    ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2 - 17); ctx.scale(beat, beat);
    poly(ctx, [[0, -8], [7, 0], [0, 8], [-7, 0]], PAL.gold, PAL.ink, 2);
    ctx.restore();
  }
  ctx.restore();
  if (view.reachable) overlayTiles(ctx, [...view.reachable.values()], 'rgba(0,194,184,0.34)', PAL.ally, time);
  if (view.attackTiles) overlayTiles(ctx, view.attackTiles, 'rgba(255,46,99,0.20)', 'rgba(255,46,99,0.75)', time, true);
  if (view.abilityTiles) overlayTiles(ctx, view.abilityTiles, 'rgba(255,184,0,0.34)', PAL.gold, time);

  // marching path: black dots with bone core + arrowhead
  if (view.path && view.path.length > 1) {
    const pts = view.path.map(k => { const [x, y] = k.split(',').map(Number); return [x * TILE + TILE / 2, y * TILE + TILE / 2]; });
    ctx.lineCap = 'round';
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 7;
    ctx.setLineDash([0.1, 13]); ctx.lineDashOffset = -time / 26;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4;
    ctx.setLineDash([0.1, 13]); ctx.lineDashOffset = -time / 26;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.stroke(); ctx.setLineDash([]);
    const [lx, ly] = pts[pts.length - 1], [px2, py2] = pts[pts.length - 2];
    const ang = Math.atan2(ly - py2, lx - px2);
    poly(ctx, [[lx + Math.cos(ang) * 13, ly + Math.sin(ang) * 13],
               [lx + Math.cos(ang + 2.5) * 10, ly + Math.sin(ang + 2.5) * 10],
               [lx + Math.cos(ang - 2.5) * 10, ly + Math.sin(ang - 2.5) * 10]], PAL.ember, PAL.ink, 2.4);
  }

  const active = view.active;
  if (active && active.hp > 0) { // active unit: gold corner brackets + chevron
    const cx = active.px ?? active.x * TILE + TILE / 2, cy = active.py ?? active.y * TILE + TILE / 2;
    const pulse = 1 + Math.sin(time / 260) * 0.05;
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5; ctx.lineCap = 'square';
    const R = 34 * pulse, L = 15;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * R, cy + sy * R - sy * L);
      ctx.lineTo(cx + sx * R, cy + sy * R);
      ctx.lineTo(cx + sx * R - sx * L, cy + sy * R);
      ctx.stroke();
    }
    const ay = cy - 68 + Math.sin(time / 300) * 3.5;
    poly(ctx, [[cx - 11, ay], [cx + 11, ay], [cx, ay + 14]], PAL.gold, PAL.ink, 2.6);
  }
  if (view.hover) {
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.4;
    ctx.strokeRect(view.hover.x * TILE + 2, view.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (view.targets) for (const t of view.targets) { // target: magenta brackets
    const cx = t.x * TILE + TILE / 2, cy = t.y * TILE + TILE / 2;
    const R = 32 + Math.sin(time / 200) * 2.4, L = 14;
    ctx.strokeStyle = PAL.enemy; ctx.lineWidth = 5; ctx.lineCap = 'square';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * R, cy + sy * R - sy * L);
      ctx.lineTo(cx + sx * R, cy + sy * R);
      ctx.lineTo(cx + sx * R - sx * L, cy + sy * R);
      ctx.stroke();
    }
  }

  const units = state.units.filter(u => u.hp > 0).slice().sort((a, b) => (a.py ?? a.y) - (b.py ?? b.y));
  for (const u of units) {
    let cx = u.px ?? u.x * TILE + TILE / 2;
    let cy = u.py ?? u.y * TILE + TILE / 2;
    if (u.lunge) { const k = Math.sin(Math.min(1, u.lunge.t) * Math.PI); cx += u.lunge.dx * k; cy += u.lunge.dy * k; }
    if (u.recoil) { const k = Math.sin(Math.min(1, u.recoil.t) * Math.PI); cx += u.recoil.dx * k; cy += u.recoil.dy * k; }
    if (u.surge > 0) { // surge: gold rays burst behind the hero
      ctx.save(); ctx.translate(cx, cy);
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + time / 900;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
        ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
        ctx.stroke();
      }
      ctx.restore();
      ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillStyle = PAL.ember;
      ctx.fillText('⚑', cx - 32, cy - 52 + Math.sin(time / 300 + u.x) * 2.5);
    }
    if (u.shield > 0) { // shield: cyan hexagon bubble
      const sp = 1 + Math.sin(time / 420 + u.x) * 0.03, R = 40 * sp;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 - Math.PI / 2;
        const hx = cx + Math.cos(a) * R, hy = cy - 4 + Math.sin(a) * R;
        i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,194,184,0.14)'; ctx.fill();
      ctx.strokeStyle = PAL.ally; ctx.lineWidth = 3; ctx.stroke();
    }
    if (u.flash > 0) ctx.globalAlpha = 0.5 + (u.flash % 2) * 0.3;
    drawUnitBody(ctx, u, cx, cy, time);
    ctx.globalAlpha = 1;
    const icons = (u.burn ? '🔥' : '') + (u.slowed ? '❄' : '') + (u.shield ? '🛡' : '') + (u.enraged ? '♛' : '');
    if (icons) {
      ctx.font = '15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(icons, cx + 32, cy - 54 + Math.sin(time / 340 + u.x * 2) * 2);
    }
    // name plate: black poster tag, faction slash
    const boss = !!CLASSES[u.cls].boss;
    ctx.font = `900 ${boss ? 13 : 12}px ${FONT}`; ctx.textAlign = 'center';
    const label = u.name.replace('Warlord ', '♛ ').toUpperCase();
    const w = ctx.measureText(label).width + 18;
    const ny = cy - (boss ? 84 : 74);
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(cx - w / 2, ny, w, 18);
    ctx.fillStyle = u.side === 'ally' ? PAL.ally : PAL.enemy;
    poly(ctx, [[cx - w / 2, ny + 18], [cx - w / 2 + 7, ny], [cx - w / 2 + 13, ny], [cx - w / 2 + 6, ny + 18]], ctx.fillStyle);
    ctx.fillStyle = PAL.paper;
    ctx.fillText(label, cx + 3, ny + 13.5);
    if (u.level > 1) {
      ctx.fillStyle = PAL.gold; ctx.font = `900 12px ${FONT}`; ctx.textAlign = 'left';
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
      const lt = '★'.repeat(u.level - 1);
      ctx.strokeText(lt, cx + w / 2 + 3, ny + 13.5); ctx.fillText(lt, cx + w / 2 + 3, ny + 13.5);
      ctx.textAlign = 'center';
    }
    // HP: hard segmented bar, faction colour, black frame
    const bw = boss ? 60 : 52, frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(cx - bw / 2 - 2, cy + 33, bw + 4, 10);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.4;
    ctx.strokeRect(cx - bw / 2 - 2, cy + 33, bw + 4, 10);
    ctx.fillStyle = frac > 0.5 ? (u.side === 'ally' ? PAL.ally : PAL.enemy)
                  : frac > 0.25 ? PAL.gold : '#ff1e1e';
    if (frac > 0) ctx.fillRect(cx - bw / 2, cy + 35, Math.max(4, bw * frac), 6);
    ctx.fillStyle = PAL.ink;
    for (let sIdx = 1; sIdx < 5; sIdx++) ctx.fillRect(cx - bw / 2 + bw * sIdx / 5 - 1, cy + 35, 2, 6);
    if (u.acted && u !== active) {
      ctx.fillStyle = 'rgba(16,16,20,0.45)';
      ctx.fillRect(cx - 30, cy - 52, 60, 84);
      ctx.fillStyle = PAL.paper; ctx.font = `900 20px ${FONT}`;
      ctx.fillText('✓', cx, cy + 2);
    }
  }

  // shockwave rings -> expanding geometric rings
  for (const r of view.rings || []) {
    ctx.globalAlpha = Math.max(0, r.life) * 0.95;
    ctx.strokeStyle = r.color; ctx.lineWidth = 3 + r.life * 6;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
    ctx.globalAlpha = Math.max(0, r.life) * 0.30;
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.8, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // slash arcs: thick poster strokes
  for (const s of view.slashes || []) {
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.strokeStyle = s.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(s.x, s.y, 31, s.a0, s.a0 + 1.9 * (1.25 - s.life)); ctx.stroke();
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(s.x, s.y, 31, s.a0, s.a0 + 1.9 * (1.25 - s.life)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // projectiles: orb = ember sun, arrow = black dart with ember head
  for (const p of view.projectiles || []) {
    const t = Math.min(1, p.t);
    const px = p.x0 + (p.x1 - p.x0) * t;
    const arc = Math.sin(t * Math.PI) * (46 + Math.abs(p.x1 - p.x0) * 0.16);
    const py = p.y0 + (p.y1 - p.y0) * t - arc;
    for (let i = 1; i <= 5; i++) {
      const tt = Math.max(0, t - i * 0.035);
      const tx = p.x0 + (p.x1 - p.x0) * tt;
      const ty = p.y0 + (p.y1 - p.y0) * tt - Math.sin(tt * Math.PI) * (46 + Math.abs(p.x1 - p.x0) * 0.16);
      ctx.globalAlpha = 0.4 - i * 0.06;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(tx, ty, p.kind === 'orb' ? 6 - i * 0.8 : 3 - i * 0.4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (p.kind === 'orb') {
      disc(ctx, px, py, 13, p.color, PAL.ink, 3);
      disc(ctx, px - 3, py - 3, 4.5, PAL.paper, null);
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + time / 160;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * 16, py + Math.sin(a) * 16);
        ctx.lineTo(px + Math.cos(a) * 23, py + Math.sin(a) * 23);
        ctx.stroke();
      }
    } else {
      const t2 = Math.min(1, t + 0.02);
      const nx = p.x0 + (p.x1 - p.x0) * t2;
      const ny = p.y0 + (p.y1 - p.y0) * t2 - Math.sin(t2 * Math.PI) * (46 + Math.abs(p.x1 - p.x0) * 0.16);
      const ang = Math.atan2(ny - py, nx - px);
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(10, 0); ctx.stroke();
      poly(ctx, [[19, 0], [9, -5], [9, 5]], PAL.ember, PAL.ink, 2);
      poly(ctx, [[-15, 0], [-9, -6], [-6, 0], [-9, 6]], PAL.gold, PAL.ink, 1.8);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    if (p.streak) {
      ctx.strokeStyle = p.color; ctx.lineWidth = p.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.055, p.y - p.vy * 0.055); ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); // square confetti sparks
    }
  }
  ctx.globalAlpha = 1;
  // floating combat text: poster numerals with hard offset shadow
  for (const f of view.floats || []) {
    const age = 1.4 - f.life;
    const pop = age < 0.16 ? 0.6 + age / 0.16 * 0.55 : 1.15 - Math.min(0.15, (age - 0.16) * 0.3);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `900 ${Math.round((f.size || 21) * pop)}px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillStyle = PAL.ink; ctx.fillText(f.text, f.x + 2.5, f.y + 2.5);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  // battle barks: rectangular poster tags
  for (const b of view.barks || []) {
    const age = 2.2 - b.life;
    const pop = age < 0.18 ? 0.55 + age / 0.18 * 0.45 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
    ctx.translate(b.x, b.y - age * 7); ctx.scale(pop, pop); ctx.rotate(-0.02);
    ctx.font = `900 14px ${FONT}`;
    const w = ctx.measureText(b.text.toUpperCase()).width + 24;
    const bx = Math.max(-b.x + w / 2 + 4, Math.min(W - b.x - w / 2 - 4, 0));
    ctx.fillStyle = b.side === 'ally' ? PAL.paper : PAL.ink;
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;
    ctx.fillRect(bx - w / 2, -17, w, 30); ctx.strokeRect(bx - w / 2, -17, w, 30);
    ctx.fillStyle = b.side === 'ally' ? PAL.ally : PAL.enemy;
    ctx.fillRect(bx - w / 2, 9, w, 4);
    poly(ctx, [[-6, 13], [0, 25], [7, 13]], b.side === 'ally' ? PAL.paper : PAL.ink, PAL.ink, 2.2);
    ctx.fillStyle = b.side === 'ally' ? PAL.ink : PAL.paper;
    ctx.textAlign = 'center';
    ctx.fillText(b.text.toUpperCase(), bx, 3.5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // weather, abstracted: rain = cyan diagonals, ember storm = square sparks
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(0,140,190,0.55)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 80; i++) {
      const rx = ((hash(i, 21, 1) * (W + 120) + time / 2.6) % (W + 120)) - 60;
      const ry = ((hash(i, 21, 2) * H + time / 1.15) % H);
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(18,59,143,0.10)'; ctx.fillRect(0, 0, W, H);
  } else if (state.weather === 'emberstorm') {
    for (let i = 0; i < 46; i++) {
      const ex = ((hash(i, 31, 1) * W + time / 22 * (0.7 + hash(i, 31, 2))) % W);
      const ey = H - ((hash(i, 31, 3) * H + time / 34 * (0.6 + hash(i, 31, 4))) % H);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time / 380 + i * 1.9));
      ctx.fillStyle = `rgba(255,${90 + Math.round(hash(i, 31, 5) * 60)},0,${tw})`;
      const s = 3 + hash(i, 31, 6) * 4;
      ctx.fillRect(ex, ey, s, s);
    }
    ctx.fillStyle = 'rgba(255,77,0,0.06)'; ctx.fillRect(0, 0, W, H);
  }
  // drifting ash squares + grain
  for (let i = 0; i < 30; i++) {
    const ax = ((hash(i, 9, 1) * W + time / 90 * (0.6 + hash(i, 9, 2))) % W);
    const ay = ((hash(i, 9, 3) * H + time / 130 * (0.5 + hash(i, 9, 4))) % H);
    ctx.fillStyle = `rgba(16,16,20,${0.14 + hash(i, 9, 5) * 0.26})`;
    const s = 2 + hash(i, 9, 6) * 3;
    ctx.fillRect(ax, ay, s, s);
  }
  // night deepens: ink wash + bone moon disc with ember bite
  const night = Math.min(0.16, Math.max(0, (state.round - 1)) * 0.028);
  if (night > 0) { ctx.fillStyle = `rgba(16,16,32,${night})`; ctx.fillRect(0, 0, W, H); }
  disc(ctx, W - 62, 46, 21, PAL.paper, PAL.ink, 3);
  disc(ctx, W - 52, 39, 16, PAL.ember, null);
  ctx.restore();
  // counter-hit flash + letterbox title card
  if (view.flashT > 0) {
    ctx.fillStyle = `rgba(255,244,214,${Math.min(0.36, view.flashT * 0.62)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const lb = Math.max(0, Math.min(1, view.letterbox || 0));
  if (lb > 0.01) {
    const barH = 56 * lb;
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(0, 0, W, barH); ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = PAL.ember;
    ctx.fillRect(0, barH - 4, W, 4); ctx.fillRect(0, H - barH, W, 4);
    if (view.cineText && lb > 0.5) {
      ctx.globalAlpha = (lb - 0.5) * 2;
      ctx.font = `900 27px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillStyle = PAL.paper;
      ctx.fillText(view.cineText.toUpperCase(), W / 2, H - barH / 2 + 10);
      ctx.globalAlpha = 1;
    }
  }
}
export { key };
