// Ashen Banner — pure tactics rules: movement, combat maths, enemy AI.
import { COLS, ROWS, TERRAIN, CLASSES, WEAPONS, WEAPON_BEATS, BONDS } from './config.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function terrainAt(state, x, y) { return TERRAIN[state.map[y][x]]; }
export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; returns Map key -> {x, y, cost, path:[keys]}
export function reachableTiles(state, unit) {
  const best = new Map();
  const start = key(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, path: [start] });
  const queue = [best.get(start)];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const t = terrainAt(state, x, y);
      if (!isFinite(t.cost)) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.side !== unit.side) continue; // cannot pass enemies
      const cost = cur.cost + t.cost;
      const moveBudget = Math.max(1, unit.move - (unit.slowed ? 2 : 0));
      if (cost > moveBudget) continue;
      const k = key(x, y), prev = best.get(k);
      if (!prev || cost < prev.cost) {
        const node = { x, y, cost, path: [...cur.path, k] };
        best.set(k, node); queue.push(node);
      }
    }
  }
  // cannot stop on an occupied tile (other than own start)
  for (const [k, n] of best) {
    const occ = unitAt(state, n.x, n.y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

export function attackRange(unit, state) {
  const [lo, hi] = CLASSES[unit.cls].range;
  const bonus = state && terrainAt(state, unit.x, unit.y).rangeBonus && hi > 1 ? 1 : 0;
  return [lo, hi + bonus];
}

export function tilesInRange(state, unit, from = unit) {
  const [lo, hi] = attackRange(unit, state);
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= lo && d <= hi) out.push({ x, y });
  }
  return out;
}

// Bonded partner standing adjacent to this unit (heroes only), or null.
export function bondPartner(state, unit) {
  if (unit.side !== 'ally') return null;
  for (const [a, b] of BONDS) {
    const partnerName = unit.name === a ? b : unit.name === b ? a : null;
    if (!partnerName) continue;
    const p = state.units.find(u => u.hp > 0 && u.name === partnerName);
    if (p && dist(p, unit) === 1) return p;
  }
  return null;
}

export function forecast(state, attacker, defender, opts = {}) {
  const ac = CLASSES[attacker.cls], dc = CLASSES[defender.cls];
  const terr = terrainAt(state, defender.x, defender.y);
  let def = dc.def + terr.def;
  if (attacker.cls === 'hexer') def = Math.ceil(def / 2);
  // flanking: another attacker-side unit adjacent to the defender
  // (name check: AI/intent forecasts pass a ghost copy of the attacker)
  const flank = state.units.some(u => u.hp > 0 && u.side === attacker.side && u.name !== attacker.name &&
    Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1);
  // weapon triangle: the right arm for the foe in front of you
  const advantage = WEAPON_BEATS[WEAPONS[attacker.cls]] === WEAPONS[defender.cls];
  const bond = bondPartner(state, attacker);
  // dread banner aura + warlord enrage + difficulty bonus + banner surge
  // combo chain: every hero kill this round feeds the next hero's blow (+1, cap +3)
  const combo = attacker.side === 'ally' ? Math.min(state.combo || 0, 3) : 0;
  let atkMod = (attacker.atkBonus || 0) + (flank ? 3 : 0) + (advantage ? 2 : 0) + (attacker.surge > 0 ? 2 : 0) + combo
    + Math.max(0, (attacker.level || 1) - 1) // RPG growth: each level is +1 ATK
    + (state.omen === 'ember' && attacker.side === 'ally' ? 1 : 0)
    + (state.omen === 'dread' && attacker.side === 'enemy' ? 1 : 0);
  if (attacker.cls === 'warlord' && attacker.enraged) atkMod += 3;
  const aura = attacker.side === 'enemy' && attacker.cls !== 'warlord' &&
    state.units.some(u => u.hp > 0 && u.cls === 'warlord' && dist(u, attacker) <= 2);
  if (aura) atkMod += 2;
  let dmg = Math.max(1, ac.atk + atkMod - def + (opts.bonus || 0));
  if (opts.scale) dmg = Math.max(1, Math.round(dmg * opts.scale));
  const rainPenalty = state.weather === 'rain' && ac.range[1] > 1 ? 5 : 0; // chapel rain
  const highGround = terrainAt(state, attacker.x, attacker.y).rangeBonus ? 10 : 0; // shooting downhill
  const hit = Math.max(35, Math.min(100, ac.hit - terr.avoid + (flank ? 10 : 0) +
    (advantage ? 10 : 0) + (bond ? 5 : 0) + highGround - rainPenalty));
  const crit = (flank ? 16 : 8) + (bond ? 4 : 0);
  const shield = defender.shield || 0;
  return { dmg, hit, crit, flank, aura, advantage, bond, shield, combo, highGround: !!highGround,
           lethal: dmg - shield >= defender.hp };
}

// Enemy AI: pick a destination + optional target for one enemy unit.
// Scores tiles by: can attack (best expected damage, prefer kills/weak targets),
// then closing distance to nearest ally, terrain defence, and not overextending.
export function planEnemyMove(state, unit) {
  const allies = state.units.filter(u => u.hp > 0 && u.side === 'ally');
  if (!allies.length) return null;
  const reach = reachableTiles(state, unit);
  if (unit.cls === 'cultist') { // Ashen Rite: mend the most wounded warband ally in reach of 3
    const patients = state.units.filter(u => u.hp > 0 && u.side === 'enemy' && u !== unit && u.hp < u.maxHp);
    let best = null;
    for (const node of reach.values()) {
      let score = terrainAt(state, node.x, node.y).def * 1.5
        - Math.min(...allies.map(a => dist(node, a))) * -0.6; // keeps her distance
      let target = null, targetScore = -Infinity;
      for (const p of patients) {
        if (dist(node, p) > 3) continue;
        const s = (p.maxHp - p.hp) + (p.cls === 'warlord' ? 12 : 0);
        if (s > targetScore) { targetScore = s; target = p; }
      }
      if (target) score += 40 + targetScore;
      if (!best || score > best.score) best = { node, target, heal: !!target, score };
    }
    return best;
  }
  let best = null;
  for (const node of reach.values()) {
    const ghost = { ...unit, x: node.x, y: node.y };
    const [lo, hi] = attackRange(ghost, state);
    let score = -Math.min(...allies.map(a => dist(node, a))) * 2;
    score += terrainAt(state, node.x, node.y).def * 1.5;
    if (node.x === unit.x && node.y === unit.y) score += 0.5;
    let target = null, targetScore = -Infinity;
    for (const a of allies) {
      const d = dist(node, a);
      if (d < lo || d > hi) continue;
      const f = forecast(state, ghost, a);
      let s = f.dmg * f.hit / 100 + (f.lethal ? 30 : 0) + (a.cls === 'cleric' ? 4 : 0) - a.hp * 0.08;
      if (s > targetScore) { targetScore = s; target = a; }
    }
    if (target) score += 40 + targetScore;
    if (!best || score > best.score) best = { node, target, score };
  }
  return best;
}

// Every tile any living enemy could attack next turn (move + weapon range).
export function threatTiles(state) {
  const out = new Set();
  for (const e of state.units) {
    if (e.hp <= 0 || e.side !== 'enemy' || e.stunned) continue;
    for (const node of reachableTiles(state, e).values()) {
      for (const t of tilesInRange(state, e, node)) out.add(key(t.x, t.y));
    }
  }
  return out;
}

// Enemy intent telegraphs: what each foe currently plans to do on its turn —
// where it will move and whom it will strike, with the forecast damage.
// Perfect information, honestly labelled: plans are recomputed as the board
// changes, so editing the board (kills, blocks, stuns) edits the future.
export function enemyIntents(state) {
  const out = [];
  for (const e of state.units) {
    if (e.hp <= 0 || e.side !== 'enemy' || e.stunned || e.acted) continue;
    const plan = planEnemyMove(state, e);
    if (!plan) continue;
    const ghost = { ...e, x: plan.node.x, y: plan.node.y };
    const f = plan.target && !plan.heal ? forecast(state, ghost, plan.target) : null;
    out.push({ unit: e, dest: { x: plan.node.x, y: plan.node.y }, target: plan.target,
               heal: !!plan.heal, dmg: plan.heal ? 8 : f ? f.dmg : 0,
               hit: f ? f.hit : 0, lethal: !!(f && f.lethal) });
  }
  return out;
}

export function turnOrder(units) {
  return units.filter(u => u.hp > 0)
    .slice()
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || (a.side === 'ally' ? -1 : 1));
}
