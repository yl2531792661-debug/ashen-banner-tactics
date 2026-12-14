// Ashen Banner — game state, input, turn flow, enemy phase, screenshot staging.
import { COLS, ROWS, TILE, CLASSES, MISSIONS, TERRAIN, PERSONALITIES, GENERIC_BARKS, WEAPONS, WEAPON_ICON, RELICS, OMENS } from './config.js';
import { reachableTiles, tilesInRange, forecast, planEnemyMove, turnOrder, unitAt, terrainAt, dist, key, threatTiles, enemyIntents, bondPartner } from './rules.js';
import { drawBoard, drawUnitBody, drawBustPortrait } from './render.js';
import { sfx, setSound } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7);
function rng() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

let state, view, missionIdx = 0, soundOn = true, busy = false, hardMode = false;
let stats = { kills: 0, damage: 0, rounds: 1 };
let threatOn = false, intentOn = true, undoMove = null, slowmo = 0, tutorialDone = false;
let hitstop = 0; // fighting-game freeze frame on counter hits and kills
let progress = { stars: [0, 0, 0], relic: null };
try {
  const saved = JSON.parse(localStorage.getItem('ashen-banner-progress') || 'null');
  if (saved && Array.isArray(saved.stars)) progress.stars = MISSIONS.map((_, i) => saved.stars[i] | 0);
  if (saved && RELICS.some(r => r.id === saved.relic)) progress.relic = saved.relic;
  tutorialDone = !!localStorage.getItem('ashen-banner-tutorial');
} catch (e) { /* storage is optional */ }
function saveProgress() {
  try { localStorage.setItem('ashen-banner-progress', JSON.stringify(progress)); } catch (e) { /* optional */ }
}

function makeUnit(cls, name, x, y, side) {
  const c = CLASSES[cls];
  return { cls, name, x, y, side, hp: c.hp, maxHp: c.hp, atk: c.atk, move: c.move,
           acted: false, stunned: false, flash: 0, px: null, py: null, movedTiles: 0,
           burn: 0, slowed: false, shield: 0, enraged: false, atkBonus: 0, lunge: null, surge: 0,
           level: 1, xp: 0, recoil: null };
}

function newGame(idx) {
  missionIdx = idx;
  const m = MISSIONS[idx];
  undoMove = null; slowmo = 0;
  state = {
    map: [...m.map], round: 1, over: false, weather: m.weather, bannerPower: 30,
    omen: null, roundKills: 0, firstBlood: false,
    fires: {}, combo: 0, allyHurt: false, objectiveWon: false,
    hold: m.hold ? { need: m.hold.need, held: 0 } : null,
    units: [
      ...m.allies.map(([cls, name, x, y]) => makeUnit(cls, name, x, y, 'ally')),
      ...m.enemies.map(([cls, name, x, y]) => makeUnit(cls, name, x, y, 'enemy')),
    ],
  };
  // the claimed relic rides with the banner into every later battle
  const relic = RELICS.find(r => r.id === progress.relic);
  if (relic) for (const u of state.units) if (u.side === 'ally') {
    if (relic.id === 'ember-heart') { u.maxHp += 5; u.hp += 5; }
    if (relic.id === 'dawn-boots') u.move += 1;
    if (relic.id === 'lantern-sigil') u.shield += 7;
  }
  if (hardMode) for (const u of state.units) if (u.side === 'enemy') {
    u.maxHp = u.hp = Math.round(u.maxHp * 1.25); u.atkBonus = 1;
  }
  stats = { kills: 0, damage: 0, rounds: 1 };
  view = { time: 0, hover: null, reachable: null, attackTiles: null, abilityTiles: null,
           path: null, targets: null, particles: [], floats: [], rings: [], slashes: [],
           projectiles: [], barks: [], threat: null, intents: null, shake: 0, active: null, mode: 'move',
           letterbox: 0, letterboxT: 0, cineText: '', flashT: 0 };
  $('mission-line').textContent = m.name + [' — rout the Ashen Warband', ' — hold the chapel', ' — the last stand'][idx]
    + ' · ' + m.weatherLabel;
  $('objective').textContent = m.objective + (hardMode ? ' · Hard' : '');
  $('campaign').classList.add('hidden');
  $('tutorial').classList.toggle('hidden', tutorialDone || !!SHOT);
  $('btn-mission').textContent = ['Mission II ▸', 'Mission III ▸', '◂ Mission I'][idx];
  $('overlay').classList.add('hidden');
  $('log').innerHTML = '';
  log(`<b>${m.name}</b> — the warband holds the far bank.`, 'sys');
  if (relic) log(`${relic.icon} Relic carried: <b>${relic.name}</b> — ${relic.text}`, 'sys');
  log('👁 Red arrows telegraph enemy intent — edit the future before it lands.', 'sys');
  if (state.hold) log(`⚑ <b>Hold the chapel:</b> end rounds with a hero on a fort tile — ${state.hold.need} rounds wins the battle outright.`, 'sys');
  if (state.units.some(u => u.cls === 'cultist')) log('✙ An <b class="enemy">Ash Cultist</b> mends her warband — the green arrow marks her patient.', 'sys');
  if (state.units.some(u => u.cls === 'imp')) log('💥 <b class="enemy">Ember Imps</b> explode when slain — shove them into their own ranks!', 'sys');
  startRound(true);
}

function order() { return turnOrder(state.units); }
function activeUnit() { return view.active; }

// Cinematic letterbox for the big moments: surge, enrage, boss fall, victory.
function cine(text, secs = 1.6) {
  view.cineText = text; view.letterboxT = SHOT ? 999 : secs;
}
function startRound(first = false) {
  state.roundKills = 0;
  // Ash Omen: from round 2 the battlefield rolls a new term each round
  const omen = first ? null : OMENS[(state.round - 2) % OMENS.length];
  state.omen = omen ? omen.id : null;
  for (const u of state.units) { u.acted = false; u.movedTiles = 0; if (!first && u.surge > 0) u.surge--; }
  if (omen && omen.id === 'still') for (const u of state.units) {
    if (u.side === 'ally' && u.hp > 0 && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + 2); addFloat(u, '🕯 +2', '#ffe9a8', 16);
    }
  }
  // fort healing at round start
  if (!first) for (const u of state.units) {
    const t = terrainAt(state, u.x, u.y);
    if (u.hp > 0 && t.heal && u.hp < u.maxHp) {
      const amt = Math.min(t.heal, u.maxHp - u.hp); u.hp += amt;
      addFloat(u, '+' + amt, '#8fe388');
    }
  }
  if (!first) {
    state.combo = 0; state.allyHurt = false; // combo chain is per-round
    spreadFires();
    if (state.hold && !state.over) { // hold-the-chapel objective ticks at round start
      const holder = state.units.find(u => u.side === 'ally' && u.hp > 0 && state.map[u.y][u.x] === 'F');
      if (holder) {
        state.hold.held++; chargeBanner(10);
        addFloat(holder, `⚑ HELD ${state.hold.held}/${state.hold.need}`, '#ffe27a', 20);
        ring(holder, '#ffe27a', 56); sfx.star();
        log(`⚑ <b class="ally">${holder.name}</b> holds the chapel — <b>${state.hold.held}/${state.hold.need} rounds</b>.`, 'sys');
        if (state.hold.held >= state.hold.need) {
          state.objectiveWon = true;
          banner('⚑  THE CHAPEL HOLDS!');
          log('⚑ The chapel bell rings out — the warband breaks!', 'sys');
        }
      } else if (state.hold.held > 0) {
        state.hold.held--;
        log(`⚑ The chapel stands empty — hold slips to <b>${state.hold.held}/${state.hold.need}</b>.`, 'sys');
      }
    }
  }
  stats.rounds = state.round;
  banner(state.round === 1 ? '⚔  Battle begins'
    : omen ? `${omen.icon}  ${omen.name} — Round ${state.round}` : `— Round ${state.round} —`);
  if (omen) { sfx.omen(); log(`${omen.icon} <b>Ash Omen — ${omen.name}:</b> ${omen.text}`, 'sys'); }
  advance();
}

function banner(text) {
  const b = $('banner'); b.textContent = text; b.classList.remove('hidden');
  clearTimeout(banner._t); banner._t = setTimeout(() => b.classList.add('hidden'), SHOT ? 60000 : 1500);
}

function updateThreat() { view.threat = threatOn && !state.over ? threatTiles(state) : null; }
// Intent telegraphs refresh whenever the board changes, so the arrows always
// tell the truth about the current plan (kill/stun/block a foe, arrow dies).
function updateIntents() { view.intents = intentOn && !state.over ? enemyIntents(state) : null; }
function chargeBanner(amount) {
  if (state.over) return;
  if (state.omen === 'lantern') amount *= 2; // Lantern Hour
  const was = state.bannerPower;
  state.bannerPower = Math.max(0, Math.min(100, state.bannerPower + amount));
  if (was < 100 && state.bannerPower >= 100) {
    banner('⚑  BANNER SURGE READY — press B!');
    sfx.star();
    log('⚑ <b>Banner Power full!</b> Press <b>B</b> to unleash the Surge: heal 5, shield 5, +2 damage.', 'sys');
  }
}

function advance() {
  if (state.over) return;
  if (state.objectiveWon) { checkEnd(); return; }
  undoMove = null;
  clearModes();
  updateThreat(); updateIntents();
  const next = order().find(u => !u.acted);
  if (!next) {
    // perfect turn: foes felled and not a hero scratched all round
    if (state.roundKills > 0 && !state.allyHurt && !SHOT) {
      banner('✦  PERFECT TURN!');
      chargeBanner(15); sfx.star();
      log('✦ <b>Perfect turn!</b> Foes felled, no hero harmed — Banner Power +15.', 'sys');
    }
    state.round++; startRound(); return;
  }
  view.active = next;
  if (state.fires[key(next.x, next.y)] && next.hp > 0) { // standing in a burning pinewood
    const absorbed = Math.min(next.shield, 4); next.shield -= absorbed;
    next.hp = Math.max(0, next.hp - (4 - absorbed));
    if (next.side === 'ally' && 4 - absorbed > 0) state.allyHurt = true;
    addFloat(next, '🔥 FIRE -' + (4 - absorbed), '#ff6a1e', 19);
    burst(next, '#ff6a1e', 12); sfx.burn();
    log(`<b class="${next.side}">${next.name}</b> stands in the burning pinewood (<span class="dmg">${4 - absorbed}</span>).`);
    if (next.hp <= 0) {
      next.acted = true; onUnitDeath(null, next); refreshPanel();
      if (checkEnd()) return;
      setTimeout(advance, SHOT ? 0 : 650); return;
    }
    maybeEnrage(next);
  }
  if (next.burn > 0 && next.hp > 0) { // burning ticks at the start of the victim's turn
    if (state.map[next.y][next.x] === 'f') igniteTile(next.x, next.y); // a burning body sets the wood alight
    next.burn--;
    const burnDmg = state.weather === 'emberstorm' ? 4 : 3; // the storm feeds flames
    const absorbed = Math.min(next.shield, burnDmg); next.shield -= absorbed;
    next.hp = Math.max(0, next.hp - (burnDmg - absorbed));
    if (next.side === 'ally' && burnDmg - absorbed > 0) state.allyHurt = true;
    addFloat(next, '🔥 -' + (burnDmg - absorbed), '#ff8a3a', 19);
    burst(next, '#ff8a3a', 10); sfx.burn();
    log(`<b class="${next.side}">${next.name}</b> burns for <span class="dmg">${burnDmg - absorbed}</span>.`);
    if (next.hp <= 0) {
      next.acted = true; onUnitDeath(null, next); refreshPanel();
      if (checkEnd()) return;
      setTimeout(advance, SHOT ? 0 : 650); return;
    }
    maybeEnrage(next);
  }
  if (next.stunned) {
    next.stunned = false; next.acted = true;
    log(`<b class="${next.side}">${next.name}</b> is stunned and loses the turn.`);
    addFloat(next, 'STUNNED', '#ffe27a', 16);
    refreshPanel();
    setTimeout(advance, SHOT ? 0 : 650);
    return;
  }
  refreshPanel();
  if (SHOT) { busy = false; return; } // screenshot staging sets the scene itself
  if (next.side === 'enemy') { busy = true; setTimeout(() => enemyAct(next), 520); }
  else { busy = false; selectUnit(next); }
}

function selectUnit(u) {
  view.active = u; view.mode = 'move';
  view.reachable = reachableTiles(state, u);
  view.attackTiles = tilesInRange(state, u);
  view.abilityTiles = null; view.targets = null; view.path = null;
  refreshPanel();
}

function clearModes() {
  view.reachable = view.attackTiles = view.abilityTiles = view.path = view.targets = null;
  $('forecast').classList.add('hidden');
  $('btn-attack').classList.remove('armed'); $('btn-ability').classList.remove('armed');
}

function targetsInRange(u) {
  const tiles = new Set(tilesInRange(state, u).map(t => key(t.x, t.y)));
  return state.units.filter(e => e.hp > 0 && e.side !== u.side && tiles.has(key(e.x, e.y)));
}

function refreshPanel() {
  $('round-num').textContent = state.round;
  const a = activeUnit();
  $('phase-label').textContent = state.over ? 'Battle over'
    : a ? (a.side === 'ally' ? `${a.name} to act` : 'Enemy turn…') : '';
  $('phase-label').style.color = a && a.side === 'enemy' ? '#f59a8f' : '';
  const ol = $('turn-order'); ol.innerHTML = '';
  for (const u of order()) {
    const li = document.createElement('li');
    li.className = u.side + (u === a ? ' active' : '') + (u.acted && u !== a ? ' done' : '');
    const frac = Math.max(0, Math.round(u.hp / u.maxHp * 100));
    li.innerHTML = `<span class="dot" style="background:${CLASSES[u.cls].color}"></span>${u.name}${u.stunned ? ' ✦' : ''}${u.burn ? ' 🔥' : ''}${u.slowed ? ' ❄' : ''}${u.shield ? ' 🛡' : ''}${u.enraged ? ' ♛' : ''}` +
      `<span class="hp-mini"><span class="hp-track"><span class="hp-mini-fill" style="width:${frac}%"></span></span>${u.hp}/${u.maxHp}</span>`;
    ol.appendChild(li);
  }
  const u = view.inspect || a;
  if (u) {
    const c = CLASSES[u.cls];
    $('unit-name').textContent = `${u.name} · ${c.label}`;
    const terr = terrainAt(state, u.x, u.y);
    const terrBonus = [terr.def ? `+${terr.def} DEF` : '', terr.avoid ? `+${terr.avoid} avoid` : '',
      terr.rangeBonus ? '+1 range' : '', terr.heal ? `heals ${terr.heal}/round` : ''].filter(Boolean).join(' · ');
    $('unit-sub').textContent = `${u.side === 'ally' ? 'Your banner' : 'Ashen Warband'} — ${terr.name}${terrBonus ? ' (' + terrBonus + ')' : ''}`;
    const chips = [];
    if (u.side === 'ally' && u.level > 1) chips.push(`<span class="chip level">★ Level ${u.level} (+${u.level - 1} ATK)</span>`);
    if (u.burn) chips.push(`<span class="chip burn">🔥 Burning ${u.burn}</span>`);
    if (u.slowed) chips.push('<span class="chip slow">❄ Slowed −2 move</span>');
    if (u.shield) chips.push(`<span class="chip shield">🛡 Shield ${u.shield}</span>`);
    if (u.stunned) chips.push('<span class="chip stun">✦ Stunned</span>');
    if (u.enraged) chips.push('<span class="chip rage">♛ Enraged +3</span>');
    if (u.surge > 0) chips.push(`<span class="chip surge">⚑ Surging +2 (${u.surge})</span>`);
    const partner = bondPartner(state, u);
    if (partner) chips.push(`<span class="chip bond">💛 Bonded with ${partner.name} (+5 hit)</span>`);
    const carried = RELICS.find(r => r.id === progress.relic);
    if (u.side === 'ally' && carried) chips.push(`<span class="chip relic">${carried.icon} ${carried.name}</span>`);
    $('unit-status').innerHTML = chips.join('');
    $('hp-fill').style.width = Math.max(0, u.hp / u.maxHp * 100) + '%';
    $('hp-text').textContent = `${u.hp} / ${u.maxHp} HP`;
    $('unit-stats').innerHTML =
      [['ATK', c.atk], ['DEF', c.def], ['MOVE', c.move], ['RANGE', c.range[0] === c.range[1] ? c.range[0] : c.range.join('–')]]
      .map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
    $('unit-ability').innerHTML = `<b>✦ ${c.ability}</b> — ${c.abilityText}` +
      `<br><span title="Weapon advantage grants +2 damage and +10 hit: sword beats axe beats lance beats sword; bow beats tome beats staff beats bow.">${WEAPON_ICON[WEAPONS[u.cls]]} ${WEAPONS[u.cls]}</span> beats ${{ sword: '🪓 axe', axe: '➤ lance', lance: '🗡 sword', bow: '📖 tome', tome: '✚ staff', staff: '➶ bow' }[WEAPONS[u.cls]]}`;
    $('unit-quote').textContent = (PERSONALITIES[u.name] || {}).quote || '';
    drawPortrait(u);
  }
  const mine = a && a.side === 'ally' && !busy && !state.over;
  $('btn-attack').disabled = !mine || !targetsInRange(a).length;
  $('btn-ability').disabled = !mine || a.abilityUsed;
  if (a && a.side === 'ally') {
    $('btn-ability').textContent = '✦ ' + CLASSES[a.cls].ability;
    $('btn-ability').title = CLASSES[a.cls].abilityText;
    $('btn-attack').title = 'Attack a foe in range. Flanking (an ally beside the foe) grants +3 damage, +10 hit.';
  }
  $('btn-wait').disabled = !mine;
  $('btn-end').disabled = !mine;
  $('btn-undo').disabled = !(mine && undoMove && undoMove.unit === a);
  $('banner-fill').style.width = state.bannerPower + '%';
  $('banner-meter').classList.toggle('full', state.bannerPower >= 100);
  $('banner-label').textContent = `⚑ Banner ${Math.floor(state.bannerPower)}`;
  $('btn-surge').disabled = !(mine && state.bannerPower >= 100);
  const omen = OMENS.find(o => o.id === state.omen);
  $('hint').textContent = omen
    ? `${omen.icon} Ash Omen — ${omen.name}: ${omen.text}`
    : '👁 intent arrows · ➤ shove foes into walls/fire · 🔥 fireballs ignite pinewood · combo kills feed damage.';
  if (state.hold) $('objective').textContent =
    `Objective: HOLD the chapel fort — ${state.hold.held}/${state.hold.need} rounds (or rout the warband)`;
}

// Abstract avatar head of the inspected unit — same emblem as victory.
let portraitKey = '';
function drawPortrait(u) {
  const k = u.name + '|' + u.cls + '|' + (u.enraged ? 1 : 0);
  if (k === portraitKey) return;
  portraitKey = k;
  const pc = $('portrait'), p = pc.getContext('2d');
  p.clearRect(0, 0, pc.width, pc.height);
  drawBustPortrait(p, { ...u, x: 0, y: 0 }, pc.width, pc.height, 900);
}

function log(html, cls = '') {
  const li = document.createElement('li');
  if (cls) li.className = cls;
  li.innerHTML = html;
  const ul = $('log'); ul.prepend(li);
  while (ul.children.length > 40) ul.lastChild.remove();
}

function addFloat(u, text, color = '#ffd94a', size = 21) {
  view.floats.push({ x: (u.px ?? u.x * TILE + TILE / 2), y: (u.py ?? u.y * TILE + TILE / 2) - 46,
                     text, color, size, life: 1.4 });
}
// Battle barks: heroes (and Varg) comment on crits, kills, wounds and heals.
function bark(u, kind) {
  if (!u || u.hp <= 0 && kind !== 'kill') return;
  const line = (PERSONALITIES[u.name] || {})[kind] || (GENERIC_BARKS[u.side] || {})[kind];
  if (!line) return;
  view.barks = view.barks.filter(b => b.unit !== u).slice(-1);
  view.barks.push({ unit: u, side: u.side, text: line,
                    x: u.px ?? u.x * TILE + TILE / 2, y: (u.py ?? u.y * TILE + TILE / 2) - 92, life: 2.2 });
}
function burst(u, color, n = 16) {
  const cx = u.px ?? u.x * TILE + TILE / 2, cy = u.py ?? u.y * TILE + TILE / 2;
  for (let i = 0; i < n; i++) {
    const ang = rng() * Math.PI * 2, sp = 40 + rng() * 150;
    view.particles.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 70,
                          r: 2 + rng() * 3.8, color, life: 0.7 + rng() * 0.55,
                          streak: i % 3 === 0 });
  }
}
function ring(u, color, maxR = 58) {
  const cx = u.px ?? u.x * TILE + TILE / 2, cy = u.py ?? u.y * TILE + TILE / 2;
  view.rings.push({ x: cx, y: cy, r: 8, maxR, color, life: 1 });
}
function slash(u, color = '#ffe9b8') {
  const cx = u.px ?? u.x * TILE + TILE / 2, cy = u.py ?? u.y * TILE + TILE / 2;
  view.slashes.push({ x: cx, y: cy, a0: -2.2 + rng() * 0.7, color, life: 1 });
}
function rise(u, color, n = 14) { // healing motes drifting upward
  const cx = u.px ?? u.x * TILE + TILE / 2, cy = u.py ?? u.y * TILE + TILE / 2;
  for (let i = 0; i < n; i++) {
    view.particles.push({ x: cx - 22 + rng() * 44, y: cy + 22 - rng() * 16,
                          vx: (rng() - 0.5) * 24, vy: -46 - rng() * 46,
                          r: 1.8 + rng() * 2.6, color, life: 0.9 + rng() * 0.6 });
  }
}

function maybeEnrage(u) {
  if (u.cls === 'warlord' && !u.enraged && u.hp > 0 && u.hp <= u.maxHp / 2) {
    u.enraged = true;
    banner('♛  Varg is ENRAGED!');
    if (!SHOT) cine('♛  VARG ENRAGED', 1.8);
    bark(u, 'enrage');
    addFloat(u, 'ENRAGED +3', '#ff5a4a', 22);
    ring(u, '#ff5a4a', 72); burst(u, '#e04a4a', 26);
    view.shake = Math.max(view.shake, 6); sfx.enrage();
    log('<b class="enemy">Warlord Varg</b> enrages — his blows now deal +3 damage!');
  }
}

const RANGED = new Set(['archer', 'mage', 'slinger', 'hexer']);
// Attack animation: ranged units loose an arcing projectile, melee units lunge.
function strike(attacker, defender, done) {
  if (SHOT) { done(); return; }
  const ax = attacker.x * TILE + 36, ay = attacker.y * TILE + 30;
  const dx = defender.x * TILE + 36, dy = defender.y * TILE + 30;
  if (RANGED.has(attacker.cls) && dist(attacker, defender) > 1) {
    if (attacker.cls === 'archer' || attacker.cls === 'slinger') attacker.drawAnim = { t: 0 };
    sfx.whoosh();
    view.projectiles.push({ x0: ax, y0: ay, x1: dx, y1: dy, t: 0, dur: 0.34,
      kind: attacker.cls === 'mage' || attacker.cls === 'hexer' ? 'orb' : 'arrow',
      color: attacker.cls === 'mage' ? '#ff9a3a' : attacker.cls === 'hexer' ? '#e87ab0' : '#f3e9d2',
      done });
  } else {
    attacker.lunge = { dx: Math.sign(dx - ax) * 15, dy: Math.sign(dy - ay) * 10, t: 0 };
    setTimeout(done, 170);
  }
}

function animateMove(u, pathKeys, done) {
  const pts = pathKeys.map(k => { const [x, y] = k.split(',').map(Number); return [x * TILE + TILE / 2, y * TILE + TILE / 2]; });
  if (SHOT || pts.length < 2) { const [x, y] = pathKeys[pathKeys.length - 1].split(',').map(Number); u.x = x; u.y = y; u.px = u.py = null; done(); return; }
  let i = 0, t = 0;
  u.px = pts[0][0]; u.py = pts[0][1];
  const step = () => {
    t += 0.14;
    if (t >= 1) { i++; t = 0; if (i >= pts.length - 1) {
      const [x, y] = pathKeys[pathKeys.length - 1].split(',').map(Number);
      u.x = x; u.y = y; u.px = u.py = null; done(); return;
    } }
    u.px = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
    u.py = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t - Math.sin(t * Math.PI) * 5;
    requestAnimationFrame(step);
  };
  step();
}

// ---- v11 gameplay: displacement, burning terrain, explosions -------------
function igniteTile(x, y) {
  if (state.map[y][x] !== 'f' || state.fires[key(x, y)]) return false;
  state.fires[key(x, y)] = 2;
  burst({ x, y, px: x * TILE + 36, py: y * TILE + 36 }, '#ff6a1e', 16);
  addFloat({ x, y, px: x * TILE + 36, py: y * TILE + 36 }, '🔥 IGNITED', '#ff6a1e', 16);
  log('🔥 The pinewood catches fire! It spreads each round, burns anyone standing in it, then falls to rubble.', 'sys');
  return true;
}
function spreadFires() {
  const burning = Object.keys(state.fires);
  for (const k of burning) { // flames leap to neighbouring pinewood
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && state.map[ny][nx] === 'f' && rng() < 0.55)
        igniteTile(nx, ny);
    }
  }
  for (const k of burning) { // burnt-out wood collapses to rubble
    if (--state.fires[k] <= 0) {
      const [x, y] = k.split(',').map(Number);
      delete state.fires[k];
      state.map[y] = state.map[y].substring(0, x) + 'r' + state.map[y].substring(x + 1);
      log('🌫 A patch of pinewood burns out to rubble.', 'sys');
    }
  }
}
// Raw damage that bypasses forecast (crashes, explosions, fire): shield first.
function rawDamage(source, target, amt, label) {
  if (target.hp <= 0) return;
  const absorbed = Math.min(target.shield, amt); target.shield -= absorbed;
  const dealt = amt - absorbed;
  target.hp = Math.max(0, target.hp - dealt);
  if (target.side === 'ally' && dealt > 0) state.allyHurt = true;
  if (source && source.side === 'ally' && target.side === 'enemy') stats.damage += dealt;
  addFloat(target, label + (dealt ? ' -' + dealt : ' 🛡'), '#ffb03a', 19);
  burst(target, '#ffb03a', 14);
  if (target.hp <= 0) onUnitDeath(source, target); else maybeEnrage(target);
}
// Shove a unit one tile away from its attacker (Into-the-Breach displacement):
// into open ground it stumbles; into a wall, river or body it CRASHES for +4.
function pushUnit(attacker, defender) {
  if (defender.hp <= 0) return;
  const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
  const nx = defender.x + dx, ny = defender.y + dy;
  const blocked = nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS
    || !isFinite(terrainAt(state, nx, ny).cost) || !!unitAt(state, nx, ny);
  if (blocked) {
    view.shake = Math.max(view.shake, 6); sfx.crit();
    log(`💥 <b class="${defender.side}">${defender.name}</b> crashes into the obstacle behind them!`);
    rawDamage(attacker, defender, 4, 'CRASH');
  } else {
    defender.x = nx; defender.y = ny; defender.px = defender.py = null;
    addFloat(defender, '➤ PUSHED', '#8fd0ff', 16); sfx.whoosh();
    log(`➤ <b class="${attacker.side}">${attacker.name}</b> shoves <b class="${defender.side}">${defender.name}</b> back a tile.`);
    if (state.fires[key(nx, ny)]) rawDamage(attacker, defender, 4, '🔥 INTO THE FIRE');
  }
  updateThreat(); updateIntents();
}
// Single death pipeline: announcements, combo chain, levels, imp explosions.
function onUnitDeath(attacker, defender) {
  burst(defender, '#f3e9d2', 34); ring(defender, '#f3e9d2', 64); rise(defender, '#cfd6de', 12); sfx.death();
  addFloat(defender, 'FALLEN', '#ff8a7a', 20);
  log(`<b class="${defender.side}">${defender.name}</b> has fallen.`);
  if (attacker && attacker.side === 'ally' && defender.side === 'enemy') {
    stats.kills++; chargeBanner(16);
    state.combo = (state.combo || 0) + 1; // combo chain feeds the next hero blow
    if (state.combo >= 2) {
      addFloat(attacker, `COMBO ×${state.combo} +${Math.min(state.combo, 3)} DMG`, '#ffe27a', 19);
      log(`✦ <b>Combo ×${state.combo}!</b> Hero blows deal +${Math.min(state.combo, 3)} damage this round.`, 'sys');
    }
    state.roundKills++;
    const call = !state.firstBlood ? '⚔  FIRST BLOOD!'
      : ['', '', '⚔⚔  DOUBLE KILL!', '⚔⚔⚔  TRIPLE KILL!', '🔥  RAMPAGE!'][Math.min(4, state.roundKills)];
    state.firstBlood = true;
    if (call) { banner(call); sfx.streak(); log(`${call} <b class="ally">${attacker.name}</b> fells <b class="enemy">${defender.name}</b>.`, 'sys'); }
    attacker.xp++;
    if (attacker.xp >= 2 && attacker.level < 4) {
      attacker.xp = 0; attacker.level++;
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + 4);
      addFloat(attacker, `★ LEVEL ${attacker.level}!`, '#ffe27a', 24);
      ring(attacker, '#ffe27a', 60); rise(attacker, '#ffe27a', 20); sfx.levelup();
      log(`★ <b class="ally">${attacker.name}</b> reaches <b>level ${attacker.level}</b> (+1 ATK).`, 'sys');
    }
  }
  if (attacker) bark(attacker, 'kill');
  if (defender.cls === 'imp' && !defender.exploded) { // living bomb
    defender.exploded = true;
    view.shake = Math.max(view.shake, 8); sfx.fire();
    ring(defender, '#ff6a1e', 92); burst(defender, '#ff6a1e', 36);
    addFloat(defender, '💥 BOOM!', '#ff6a1e', 26);
    log(`💥 <b class="enemy">${defender.name}</b> explodes — 5 damage to everyone adjacent!`);
    for (const u of state.units)
      if (u !== defender && u.hp > 0 && dist(u, defender) === 1) rawDamage(attacker, u, 5, '💥');
  }
  if (defender.cls === 'warlord') {
    view.shake = Math.max(view.shake, 9);
    if (!SHOT) { slowmo = 1.15; sfx.fanfare(); banner('♛  Varg has fallen!'); cine('♛  THE BANNER FALLS', 2.2); }
  }
}

function dealDamage(attacker, defender, opts = {}) {
  const f = forecast(state, attacker, defender, opts);
  const roll = rng() * 100;
  defender.flash = 6;
  if (roll > f.hit) {
    addFloat(defender, 'MISS', '#cfd6de', 18); sfx.miss();
    log(`<b class="${attacker.side}">${attacker.name}</b> swings at <b class="${defender.side}">${defender.name}</b> — <i>missed</i> (${f.hit}% to hit).`);
    return 0;
  }
  const crit = rng() * 100 < f.crit;
  let dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
  if (f.flank) addFloat(defender, 'FLANK +3', '#8fd0ff', 16);
  if (f.advantage) addFloat(defender, `${WEAPON_ICON[WEAPONS[attacker.cls]]} ADVANTAGE +2`, '#c9b8ff', 15);
  if (f.bond) addFloat(attacker, '💛', '#ffc4d8', 17);
  if (defender.shield > 0) {
    const absorbed = Math.min(defender.shield, dmg);
    defender.shield -= absorbed; dmg -= absorbed;
    addFloat(defender, '🛡 -' + absorbed, '#a8d8ff', 17); ring(defender, '#a8d8ff', 44); sfx.shield();
    log(`<b class="${defender.side}">${defender.name}</b>'s shield absorbs ${absorbed}.`);
  }
  defender.hp = Math.max(0, defender.hp - dmg);
  // hit reaction: the defender recoils away from the blow (fighting-game juice)
  defender.recoil = { dx: Math.sign(defender.x - attacker.x) * (crit ? 13 : 8),
                      dy: Math.sign(defender.y - attacker.y) * (crit ? 8 : 5), t: 0 };
  const counter = crit && (f.flank || f.advantage); // critting a set-up = COUNTER HIT
  if (counter) {
    hitstop = SHOT ? 0 : 0.09; view.flashT = 0.55;
    view.shake = Math.max(view.shake, 8);
    addFloat(defender, 'COUNTER HIT!', '#ffe27a', 27); sfx.counter();
    log(`⚡ <b>Counter hit!</b> <b class="${attacker.side}">${attacker.name}</b> punishes the opening.`);
  } else if (crit) { hitstop = SHOT ? 0 : 0.05; view.shake = Math.max(view.shake, 5); }
  if (attacker.side === 'ally') { stats.damage += dmg; chargeBanner(dmg * 1.1 + (crit ? 4 : 0)); }
  if (defender.side === 'ally') { chargeBanner(dmg * 0.9); if (dmg > 0) state.allyHurt = true; } // pain feeds the banner too
  if (f.combo) addFloat(attacker, `COMBO +${f.combo}`, '#ffe27a', 15);
  if (f.highGround) addFloat(attacker, '▲ HIGH GROUND', '#ffb800', 14);
  addFloat(defender, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ff9a3a' : '#ffd94a', crit ? 28 : 22);
  burst(defender, crit ? '#ffb03a' : '#e0653a', crit ? 30 : 17);
  slash(defender, crit ? '#ffb03a' : '#ffe9b8');
  if (crit) ring(defender, '#ffb03a', 52);
  crit ? sfx.crit() : sfx.hit();
  log(`<b class="${attacker.side}">${attacker.name}</b> hits <b class="${defender.side}">${defender.name}</b> for <span class="dmg">${dmg}</span>${crit ? ' (critical!)' : ''}.`);
  if (crit && defender.hp > 0) bark(attacker, 'crit');
  if (defender.hp <= 0) { onUnitDeath(attacker, defender);
  } else {
    maybeEnrage(defender);
    if (defender.hp <= defender.maxHp * 0.35 && rng() < 0.75) bark(defender, 'hurt');
  }
  return dmg;
}

function checkEnd() {
  const allies = state.units.some(u => u.side === 'ally' && u.hp > 0);
  const enemies = state.units.some(u => u.side === 'enemy' && u.hp > 0);
  if (allies && enemies && !state.objectiveWon) return false;
  state.over = true; busy = true; clearModes(); refreshPanel();
  const win = allies;
  win ? sfx.win() : sfx.lose();
  $('overlay-sigil').textContent = win ? '⚑' : '☠';
  $('overlay-title').textContent = win ? 'VICTORY' : 'DEFEAT';
  const heroesUp = state.units.filter(u => u.side === 'ally' && u.hp > 0).length;
  const stars = win ? 1 + (heroesUp >= 4 ? 1 : 0) + (stats.rounds <= 6 ? 1 : 0) : 0;
  if (win && stars > (progress.stars[missionIdx] || 0)) {
    progress.stars[missionIdx] = stars; saveProgress();
  }
  view.threat = null; undoMove = null;
  $('overlay-stars').innerHTML = win
    ? [1, 2, 3].map(i => `<span class="star${i <= stars ? ' lit' : ''}" style="animation-delay:${0.25 + i * 0.3}s">★</span>`).join('') +
      `<div class="star-note">${['', 'A hard-won ford', 'A banner held high', 'A legend of the dusk'][stars]}${hardMode ? ' · Hard' : ''}</div>`
    : '';
  if (win && !SHOT) setTimeout(() => sfx.star(), 500);
  // the company lineup: big abstract avatar heads, poster style;
  // the fallen are greyed with dignity
  const lineup = $('overlay-lineup'); lineup.innerHTML = '';
  for (const h of state.units.filter(u => u.side === 'ally')) {
    const wrap = document.createElement('div');
    wrap.className = 'face' + (h.hp > 0 ? '' : ' fallen');
    const cv = document.createElement('canvas'); cv.width = 220; cv.height = 220;
    drawBustPortrait(cv.getContext('2d'), { ...h, x: 0, y: 0 }, 220, 220, 900);
    const label = document.createElement('span');
    label.textContent = h.name.replace('Ser ', '').replace('Sister ', '');
    wrap.append(cv, label); lineup.appendChild(wrap);
  }
  $('overlay-text').textContent = win && state.objectiveWon
    ? 'The chapel bell tolls over the rain. You held the fort, and the warband melts into the ash.'
    : win
    ? 'The Ashen Banner is torn down and the ford is yours. The lanterns along the river burn again.'
    : 'The banner falls in the dusk. Regroup, rethink the crossing, and try again.';
  $('overlay-stats').innerHTML =
    [[stats.rounds, 'Rounds'], [stats.kills, 'Foes felled'], [stats.damage, 'Damage dealt'],
     [state.units.filter(u => u.side === 'ally' && u.hp > 0).length, 'Heroes standing']]
    .map(([v, k]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
  $('btn-next-mission').style.display = win && missionIdx < MISSIONS.length - 1 ? '' : 'none';
  // relic draft: a little run-structure — claim one, it carries onward
  const draft = $('relic-choice'), cards = $('relic-cards');
  draft.classList.toggle('hidden', !win);
  cards.innerHTML = '';
  if (win) for (const r of RELICS) {
    const b = document.createElement('button');
    b.className = 'relic-card' + (progress.relic === r.id ? ' sel' : '');
    b.innerHTML = `<div class="relic-icon">${r.icon}</div><div class="relic-name">${r.name}</div><div class="relic-text">${r.text}</div>`;
    b.onclick = () => {
      progress.relic = r.id; saveProgress(); sfx.relic();
      cards.querySelectorAll('.relic-card').forEach(c => c.classList.remove('sel'));
      b.classList.add('sel');
      $('overlay-text').textContent = `${r.icon} ${r.name} claimed — ${r.text} It rides with the banner into the next battle.`;
    };
    cards.appendChild(b);
  }
  setTimeout(() => $('overlay').classList.remove('hidden'), SHOT ? 0 : 900);
  return true;
}

function endTurn(u) {
  u.acted = true; u.abilityUsed = false; u.slowed = false;
  if (checkEnd()) return;
  advance();
}

function enemyAct(u) {
  if (state.over || u.hp <= 0) { busy = false; advance(); return; }
  const plan = planEnemyMove(state, u);
  const finish = () => {
    if (plan && plan.heal && plan.target && plan.target.hp > 0) { // Ashen Rite
      setTimeout(() => {
        const amt = Math.min(8, plan.target.maxHp - plan.target.hp);
        plan.target.hp += amt;
        addFloat(plan.target, '✙ +' + amt, '#8fe388', 22);
        rise(plan.target, '#ff8fb0', 16); ring(plan.target, '#8fe388', 44); sfx.heal();
        log(`✙ <b class="enemy">${u.name}</b> mends <b class="enemy">${plan.target.name}</b> for <span class="dmg">${amt}</span> HP.`);
        refreshPanel();
        setTimeout(() => { busy = false; endTurn(u); }, SHOT ? 0 : 620);
      }, SHOT ? 0 : 260);
    } else if (plan && plan.target && plan.target.hp > 0) {
      setTimeout(() => strike(u, plan.target, () => { dealDamage(u, plan.target); refreshPanel(); setTimeout(() => { busy = false; endTurn(u); }, SHOT ? 0 : 620); }), SHOT ? 0 : 260);
    } else { busy = false; endTurn(u); }
  };
  if (plan && (plan.node.x !== u.x || plan.node.y !== u.y)) {
    sfx.move();
    animateMove(u, plan.node.path, finish);
  } else finish();
}

// ---- player actions ----
function dismissTutorial() {
  if (tutorialDone) return;
  tutorialDone = true;
  $('tutorial').classList.add('hidden');
  try { localStorage.setItem('ashen-banner-tutorial', '1'); } catch (e) { /* optional */ }
}

function playerAttack(target) {
  const u = activeUnit(); busy = true; clearModes(); undoMove = null; dismissTutorial();
  const bonus = u.cls === 'lancer' && u.movedTiles >= 3 ? 6 : 0;
  if (bonus) log(`<b class="ally">${u.name}</b> charges — +6 damage!`);
  strike(u, target, () => {
    dealDamage(u, target, { bonus });
    if (bonus && target.hp > 0) pushUnit(u, target); // charge momentum shoves them back
    refreshPanel();
    setTimeout(() => { busy = false; endTurn(u); }, SHOT ? 0 : 650);
  });
}

function playerAbility(tile) {
  const u = activeUnit(); busy = true; clearModes(); u.abilityUsed = true; undoMove = null; dismissTutorial();
  const at = (x, y) => unitAt(state, x, y);
  if (u.cls === 'cleric') {
    const t = at(tile.x, tile.y);
    const amt = Math.min(12, t.maxHp - t.hp); t.hp += amt; t.shield += 6;
    addFloat(t, '+' + amt, '#8fe388', 24); addFloat(t, '🛡 +6', '#a8d8ff', 17);
    rise(t, '#ffe9a8', 20); ring(t, '#8fe388', 46); sfx.heal(); setTimeout(() => sfx.shield(), 180);
    bark(u, 'heal');
    log(`<b class="ally">${u.name}</b> mends <b class="ally">${t.name}</b> for <span class="dmg">${amt}</span> HP and shields them (+6).`);
  } else if (u.cls === 'knight') {
    const t = at(tile.x, tile.y);
    u.shield += 5; addFloat(u, '🛡 +5', '#a8d8ff', 17); sfx.shield();
    dealDamage(u, t);
    if (t.hp > 0) { t.stunned = true; addFloat(t, 'STUNNED', '#ffe27a', 16);
      log(`<b class="enemy">${t.name}</b> is stunned by the shield bash.`);
      pushUnit(u, t); }
  } else { // archer volley / mage fireball: 3x3 area
    sfx.fire();
    if (u.cls === 'mage') view.shake = Math.max(view.shake, 7);
    ring({ x: tile.x, y: tile.y, px: tile.x * TILE + 36, py: tile.y * TILE + 36 },
         u.cls === 'mage' ? '#ff8a3a' : '#d9e8a8', 108);
    if (u.cls === 'archer') { // arrow streaks raining onto the area
      for (let i = 0; i < 22; i++) {
        const ax = (tile.x - 1) * TILE + rng() * TILE * 3, ay = (tile.y - 1) * TILE + rng() * TILE * 3;
        view.particles.push({ x: ax - 46, y: ay - 88, vx: 300, vy: 560, r: 2.4,
                              color: '#f3e9d2', life: 0.34 + rng() * 0.14, streak: true });
      }
    }
    const scale = u.cls === 'archer' ? 0.6 : 1;
    const centre = at(tile.x, tile.y);
    let hitAny = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const t = at(tile.x + dx, tile.y + dy);
      burst({ x: tile.x + dx, y: tile.y + dy, px: (tile.x + dx) * TILE + 36, py: (tile.y + dy) * TILE + 36 },
            u.cls === 'mage' ? '#ff8a3a' : '#d9e8a8', 7);
      if (t && t.side === 'enemy') {
        dealDamage(u, t, { scale }); hitAny = true;
        if (t.hp > 0 && u.cls === 'mage') { t.burn = 2; addFloat(t, '🔥 BURNING', '#ff8a3a', 15); }
        if (t.hp > 0 && u.cls === 'archer') { t.slowed = true; addFloat(t, '❄ SLOWED', '#a8d8ff', 15); }
      }
    }
    if (u.cls === 'mage') { // fireball: blast knockback + the wood itself catches
      if (centre && centre.side === 'enemy' && centre.hp > 0) pushUnit(u, centre);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const fx = tile.x + dx, fy = tile.y + dy;
        if (fx >= 0 && fy >= 0 && fx < COLS && fy < ROWS) igniteTile(fx, fy);
      }
    }
    if (!hitAny) log(`<b class="ally">${u.name}</b>'s ${CLASSES[u.cls].ability} finds no target.`);
  }
  refreshPanel();
  setTimeout(() => { busy = false; endTurn(u); }, SHOT ? 0 : 700);
}

function abilityTilesFor(u) {
  const out = [];
  if (u.cls === 'cleric') {
    for (const a of state.units) if (a.side === 'ally' && a.hp > 0 && a.hp < a.maxHp && dist(u, a) <= 3) out.push({ x: a.x, y: a.y });
  } else if (u.cls === 'knight') {
    for (const e of targetsInRange(u)) out.push({ x: e.x, y: e.y });
  } else {
    const [lo, hi] = u.cls === 'archer' ? [2, 4] : [1, 3];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d >= lo && d <= hi) out.push({ x, y });
    }
  }
  return out;
}

function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * COLS);
  const y = Math.floor((e.clientY - r.top) / r.height * ROWS);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}

canvas.addEventListener('mousemove', e => {
  const t = tileFromEvent(e); view.hover = t;
  const fc = $('forecast'); fc.classList.add('hidden'); view.path = null;
  if (!t) return;
  const u = activeUnit();
  const occ = unitAt(state, t.x, t.y);
  view.inspect = occ || view.inspect;
  if (u && u.side === 'ally' && !busy && !state.over) {
    if (view.mode === 'move' && view.reachable && view.reachable.has(key(t.x, t.y))) {
      view.path = view.reachable.get(key(t.x, t.y)).path;
    }
    if (occ && occ.side === 'enemy' && targetsInRange(u).includes(occ)) {
      const f = forecast(state, u, occ, { bonus: u.cls === 'lancer' && u.movedTiles >= 3 ? 6 : 0 });
      const terr = terrainAt(state, occ.x, occ.y);
      fc.innerHTML = `<div class="fc-title">⚔ ${u.name} → ${occ.name}</div>
        Damage <b class="good">${f.dmg}</b> · Hit <b>${f.hit}%</b> · Crit ${f.crit}%${f.flank ? ' · <b class="good">FLANK +3</b>' : ''}${f.advantage ? ` · <b class="good">${WEAPON_ICON[WEAPONS[u.cls]]} ADVANTAGE +2</b>` : ''}${f.combo ? ` · <b class="good">COMBO +${f.combo}</b>` : ''}${f.highGround ? ' · <b class="good">▲ HIGH GROUND +10 hit</b>' : ''}${f.bond ? ` · 💛 ${f.bond.name}` : ''}${u.surge > 0 ? ' · ⚑ SURGE +2' : ''}${occ.cls === 'imp' ? ' · <b class="bad">💥 EXPLODES on death!</b>' : ''}${occ.cls === 'cultist' ? ' · <b class="bad">✙ heals her warband</b>' : ''}<br>
        ${occ.name}: ${occ.hp} HP${f.shield ? ' + 🛡' + f.shield : ''} on ${terr.name}${terr.def || terr.avoid ? ` (+${terr.def} DEF, +${terr.avoid} avoid)` : ''}${f.lethal ? ' · <b class="bad">lethal!</b>' : ''}`;
      const r = canvas.getBoundingClientRect(), wrap = $('board-wrap').getBoundingClientRect();
      fc.style.left = Math.min(wrap.width - 220, (t.x + 1) / COLS * r.width + (r.left - wrap.left) + 8) + 'px';
      fc.style.top = Math.max(6, t.y / ROWS * r.height + (r.top - wrap.top) - 10) + 'px';
      fc.classList.remove('hidden');
    }
  }
  refreshPanelSoft();
});
let panelTick = 0;
function refreshPanelSoft() { if (++panelTick % 6 === 0) refreshPanel(); }

canvas.addEventListener('click', e => {
  const t = tileFromEvent(e); if (!t || busy || state.over) return;
  const u = activeUnit(); if (!u || u.side !== 'ally') return;
  const occ = unitAt(state, t.x, t.y);
  if (view.mode === 'attack') {
    if (occ && occ.side === 'enemy' && targetsInRange(u).includes(occ)) { playerAttack(occ); return; }
    selectUnit(u); return;
  }
  if (view.mode === 'ability') {
    const ok = (view.abilityTiles || []).some(a => a.x === t.x && a.y === t.y);
    if (ok && (u.cls === 'archer' || u.cls === 'mage' || occ)) { playerAbility(t); return; }
    selectUnit(u); return;
  }
  // move mode: click enemy in range to attack directly
  if (occ && occ.side === 'enemy' && targetsInRange(u).includes(occ)) { playerAttack(occ); return; }
  if (view.reachable && view.reachable.has(key(t.x, t.y)) && !(t.x === u.x && t.y === u.y)) {
    const node = view.reachable.get(key(t.x, t.y));
    busy = true; clearModes(); sfx.move(); dismissTutorial();
    undoMove = { unit: u, x: u.x, y: u.y, movedTiles: u.movedTiles };
    u.movedTiles = node.path.length - 1;
    animateMove(u, node.path, () => {
      busy = false;
      log(`<b class="ally">${u.name}</b> moves to the ${terrainAt(state, u.x, u.y).name.toLowerCase()}.`);
      updateThreat(); updateIntents();
      selectUnit(u);
      view.reachable = new Map([[key(u.x, u.y), { x: u.x, y: u.y, cost: 0, path: [key(u.x, u.y)] }]]);
      refreshPanel();
    });
    return;
  }
  if (occ) { view.inspect = occ; sfx.select(); refreshPanel(); }
});

$('btn-attack').onclick = () => {
  const u = activeUnit(); if (!u) return;
  view.mode = 'attack'; view.targets = targetsInRange(u);
  $('btn-attack').classList.add('armed'); $('btn-ability').classList.remove('armed');
  log('Choose a target in range.', 'sys');
};
$('btn-ability').onclick = () => {
  const u = activeUnit(); if (!u || u.abilityUsed) return;
  if (u.cls === 'lancer') { log('<b class="ally">Charge</b> is passive: move 3+ tiles, then attack for +6.', 'sys'); return; }
  view.mode = 'ability'; view.abilityTiles = abilityTilesFor(u); view.targets = null;
  $('btn-ability').classList.add('armed'); $('btn-attack').classList.remove('armed');
  if (!view.abilityTiles.length) log('No valid ability target right now.', 'sys');
};
$('btn-wait').onclick = () => { const u = activeUnit(); if (u && !busy) { log(`<b class="ally">${u.name}</b> holds position.`); endTurn(u); } };
$('btn-end').onclick = () => { const u = activeUnit(); if (u && !busy) endTurn(u); };
$('btn-restart').onclick = () => newGame(missionIdx);
$('btn-again').onclick = () => newGame(missionIdx);
$('btn-mission').onclick = () => newGame((missionIdx + 1) % MISSIONS.length);
$('btn-next-mission').onclick = () => newGame(Math.min(MISSIONS.length - 1, missionIdx + 1));
$('btn-difficulty').onclick = () => {
  hardMode = !hardMode;
  $('btn-difficulty').textContent = hardMode ? '♛ Hard' : '⚔ Normal';
  newGame(missionIdx);
};
$('btn-sound').onclick = () => { soundOn = !soundOn; setSound(soundOn); $('btn-sound').textContent = soundOn ? '♪ On' : '♪ Off'; };
$('btn-undo').onclick = () => {
  const u = activeUnit();
  if (!undoMove || busy || !u || undoMove.unit !== u || u.side !== 'ally') return;
  u.x = undoMove.x; u.y = undoMove.y; u.movedTiles = undoMove.movedTiles;
  u.px = u.py = null; undoMove = null; sfx.select();
  log(`<b class="ally">${u.name}</b> steps back — move undone.`, 'sys');
  updateThreat(); updateIntents(); selectUnit(u);
};
function toggleThreat() {
  threatOn = !threatOn;
  $('btn-threat').classList.toggle('armed', threatOn);
  updateThreat(); sfx.select();
  if (threatOn) log('⚠ Hatched tiles: every foe could strike there next turn.', 'sys');
}
$('btn-threat').onclick = toggleThreat;
function toggleIntent() {
  intentOn = !intentOn;
  $('btn-intent').classList.toggle('armed', intentOn);
  updateIntents(); sfx.select();
  if (intentOn) log('👁 Enemy intent shown: red arrows mark whom each foe means to strike, and for how much.', 'sys');
}
$('btn-intent').onclick = toggleIntent;
// Banner Surge: the army-wide power moment, charged by the fighting itself.
function unleashSurge() {
  const u = activeUnit();
  if (!u || u.side !== 'ally' || busy || state.over || state.bannerPower < 100) return;
  state.bannerPower = 0;
  banner('⚑  BANNER SURGE!');
  cine('⚑  BANNER SURGE', 1.7); view.flashT = 0.4;
  sfx.surge(); view.shake = Math.max(view.shake, 6);
  for (const a of state.units) if (a.side === 'ally' && a.hp > 0) {
    a.hp = Math.min(a.maxHp, a.hp + 5); a.shield += 5; a.surge = 2;
    addFloat(a, '⚑ +5 🛡+5', '#ffe2a0', 18);
    rise(a, '#ffd94a', 16); ring(a, '#ffd94a', 52);
  }
  bark(u, 'crit');
  log('⚑ <b>Banner Surge!</b> Every hero heals 5, gains a 5 shield and +2 damage for 2 rounds.', 'sys');
  updateIntents(); refreshPanel();
}
$('btn-surge').onclick = unleashSurge;
$('btn-tutorial-ok').onclick = dismissTutorial;

// ---- campaign map: pick a mission, stars persist between visits ----
function openCampaign() {
  const wrap = $('campaign-nodes'); wrap.innerHTML = '';
  MISSIONS.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'campaign-node' + (i === missionIdx ? ' sel' : '');
    b.style.left = m.mapPos[0] + '%'; b.style.top = m.mapPos[1] + '%';
    const stars = [1, 2, 3].map(n => `<span class="${n <= (progress.stars[i] || 0) ? 'lit' : ''}">★</span>`).join('');
    b.innerHTML = `<div class="node-sigil">${['⚑', '✚', '♛'][i]}</div>
      <div class="node-name">${m.short}</div>
      <div class="node-stars">${stars}</div>
      <div class="node-weather">${m.weatherLabel}</div>`;
    const show = () => {
      wrap.querySelectorAll('.campaign-node').forEach(n => n.classList.remove('sel'));
      b.classList.add('sel');
      $('campaign-detail').innerHTML =
        `<b>${m.name}</b> — ${m.blurb}<br>${m.objective.replace('Objective: ', '')} · click again to march.`;
    };
    b.onmouseenter = show;
    b.onclick = () => {
      if (b.classList.contains('sel') && b.dataset.armed) { newGame(i); return; }
      show(); b.dataset.armed = '1';
      setTimeout(() => { delete b.dataset.armed; }, 4000);
    };
    wrap.appendChild(b);
  });
  $('campaign-detail').innerHTML =
    `<b>${MISSIONS[missionIdx].name}</b> — ${MISSIONS[missionIdx].blurb}`;
  $('campaign').classList.remove('hidden');
}
$('btn-campaign').onclick = openCampaign;
$('btn-campaign-close').onclick = () => $('campaign').classList.add('hidden');
$('campaign').addEventListener('click', e => { if (e.target === $('campaign')) $('campaign').classList.add('hidden'); });

document.addEventListener('keydown', e => {
  const u = activeUnit();
  if (e.key === 'Tab') { e.preventDefault(); if (u) { view.inspect = u; refreshPanel(); } }
  else if ((e.key === 'a' || e.key === 'A') && !$('btn-attack').disabled) $('btn-attack').click();
  else if ((e.key === 'q' || e.key === 'Q') && !$('btn-ability').disabled) $('btn-ability').click();
  else if ((e.key === 'u' || e.key === 'U') && !$('btn-undo').disabled) $('btn-undo').click();
  else if (e.key === 't' || e.key === 'T') toggleThreat();
  else if (e.key === 'i' || e.key === 'I') toggleIntent();
  else if ((e.key === 'b' || e.key === 'B') && !$('btn-surge').disabled) unleashSurge();
  else if (e.key === ' ' && !$('btn-wait').disabled) { e.preventDefault(); $('btn-wait').click(); }
  else if (e.key === 'Escape' && u && u.side === 'ally' && !busy) selectUnit(u);
});

// ---- screenshot staging: deterministic mid-battle states, real renders ----
function stageShot(kind) {
  // advance the battle a little so screenshots show a real, developed fight
  const byName = n => state.units.find(u => u.name === n);
  if (kind === 'cover' || kind === 'combat' || kind === 'ability' || kind === 'victory') {
    state.round = 3; stats.rounds = 3;
    const moves = [
      ['Ser Bram', 6, 4], ['Wren', 6, 5], ['Tamsin', 4, 2], ['Odo', 3, 5], ['Sister Pell', 2, 6],
      ['Skitter', 6, 3], ['Mog', 7, 4], ['Peb', 9, 3], ['Vex', 9, 6], ['Harg', 8, 5], ['Warlord Varg', 9, 4],
    ];
    for (const [n, x, y] of moves) { const u = byName(n); if (u) { u.x = x; u.y = y; } }
    byName('Mog').hp = 19; byName('Ser Bram').hp = 24; byName('Skitter').hp = 12;
    byName('Wren').hp = 18; byName('Harg').hp = 26;
    $('log').innerHTML = '';
    log('<b class="ally">Tamsin</b> hits <b class="enemy">Skitter</b> for <span class="dmg">8</span>.');
    log('<b class="enemy">Mog</b> hits <b class="ally">Ser Bram</b> for <span class="dmg">6</span>.');
    log('<b class="ally">Wren</b> charges — +6 damage!');
    log('— Round 3 —', 'sys');
  }
  if (kind === 'cover') {
    const u = byName('Ser Bram');
    for (const e of state.units) e.acted = e.side === 'enemy' && e.name === 'Skitter';
    view.active = u; busy = false; selectUnit(u);
    view.targets = targetsInRange(u);
    view.inspect = byName('Warlord Varg');
    banner('⚔  The Ford at Dusk');
    byName('Mog').burn = 2; byName('Ser Bram').shield = 5; byName('Skitter').slowed = true;
    slash(byName('Mog')); burst(byName('Mog'), '#e0653a', 14);
    addFloat(byName('Mog'), 'FLANK -12', '#ffd94a', 23);
    rise(byName('Sister Pell'), '#ffe9a8', 10);
    log('<b class="ally">Ser Bram</b> flanks <b class="enemy">Mog</b> — +3 damage!');
    log('<b class="enemy">Mog</b> is 🔥 burning.');
    // intent arrows carry the cover now; threat hatch would only add noise
    state.bannerPower = 100; // Surge ready — the meter glows on the cover
    state.omen = 'ember'; u.level = 2; // signature systems on the cover
    state.fires = { '11,0': 2, '4,7': 1 }; state.combo = 2; // v11: burning wood + combo chain
    log('🔥 The pinewood is <b>burning</b> — fire spreads each round!');
    log('✦ <b>Combo ×2!</b> Hero blows deal +2 damage this round.', 'sys');
    log('➤ <b class="ally">Ser Bram</b> shoves <b class="enemy">Mog</b> back a tile.');
    log('🔥 <b>Ash Omen — Ember Wind:</b> heroes deal +1 damage this round.', 'sys');
    log('★ <b class="ally">Ser Bram</b> reaches <b>level 2</b> (+1 ATK).', 'sys');
    log('⚑ <b>Banner Power full!</b> Press <b>B</b> to unleash the Surge.', 'sys');
    log('💛 <b class="ally">Ser Bram</b> and <b class="ally">Wren</b> fight bonded, shoulder to shoulder.');
    bark(u, 'crit');
  } else if (kind === 'combat') {
    const u = byName('Odo');
    view.active = u; busy = false; selectUnit(u);
    view.mode = 'ability'; view.abilityTiles = abilityTilesFor(u);
    $('btn-ability').classList.add('armed');
    byName('Mog').burn = 2; byName('Harg').burn = 2; byName('Warlord Varg').enraged = true;
    state.fires = { '4,7': 2, '11,0': 1 }; state.combo = 1;
    log('🔥 <b class="ally">Odo</b>\'s fireball ignites the pinewood — it will spread!');
    log('➤ The blast knocks <b class="enemy">Mog</b> back a tile.');
    byName('Warlord Varg').hp = 19;
    ring(byName('Mog'), '#ff8a3a', 108);
    burst(byName('Mog'), '#ff8a3a', 30); burst(byName('Harg'), '#ffb03a', 22);
    burst(byName('Skitter'), '#ffd94a', 14);
    addFloat(byName('Mog'), '-11 🔥', '#ffd94a', 24);
    addFloat(byName('Harg'), 'CRIT -14', '#ff9a3a', 26);
    view.projectiles.push({ x0: 3 * TILE + 36, y0: 5 * TILE + 30, x1: 7 * TILE + 36, y1: 4 * TILE + 30,
      t: 0.62, dur: 99, kind: 'orb', color: '#ff9a3a' });
    banner('✦  Fireball!');
    cine('✦  COUNTER HIT', 999); view.letterbox = 0.85; view.flashT = 0.18;
    addFloat(byName('Harg'), 'COUNTER HIT!', '#ffe27a', 25);
    bark(u, 'crit');
    view.inspect = u;
  } else if (kind === 'ability') {
    const u = byName('Tamsin');
    view.active = u; busy = false; selectUnit(u);
    view.mode = 'attack'; view.targets = targetsInRange(u);
    $('btn-attack').classList.add('armed');
    u.drawAnim = { t: 0.5, hold: true }; // frozen at full draw — the bow is the showpiece
    view.inspect = u;
    for (let i = 0; i < 16; i++) { // volley streaks frozen mid-flight
      const ax = 7 * TILE + rng() * TILE * 3, ay = 2 * TILE + rng() * TILE * 3;
      view.particles.push({ x: ax - 30, y: ay - 58, vx: 300, vy: 560, r: 2.4,
                            color: '#f3e9d2', life: 0.5 + rng() * 0.3, streak: true });
    }
    byName('Peb').slowed = true; byName('Vex').slowed = true; byName('Wren').shield = 6;
    ring(byName('Peb'), '#d9e8a8', 84);
    addFloat(byName('Peb'), '-7 ❄', '#ffd94a', 23);
    view.projectiles.push({ x0: 4 * TILE + 36, y0: 2 * TILE + 30, x1: 9 * TILE + 36, y1: 3 * TILE + 30,
      t: 0.55, dur: 99, kind: 'arrow', color: '#f3e9d2' });
    banner('➶  Volley!');
    bark(u, 'crit');
    log('<b class="ally">Sister Pell</b> mends <b class="ally">Wren</b> for <span class="dmg">6</span> HP.');
  } else if (kind === 'victory') {
    for (const e of state.units) if (e.side === 'enemy') e.hp = 0;
    stats.kills = 6; stats.damage = 118;
    checkEnd(); // victory card now includes the relic draft
  }
  if (kind === 'combat') state.bannerPower = 74;
  if (kind === 'ability') state.bannerPower = 58;
  updateIntents(); // telegraphs must match the staged board
  refreshPanel();
}

newGame(0);
if (SHOT) { busy = false; $('banner').classList.add('hidden'); stageShot(SHOT); }

let last = performance.now();
function frame(now) {
  view.time = now;
  const rawDt = Math.min(0.05, (now - last) / 1000); last = now;
  if (slowmo > 0) slowmo -= rawDt; // boss kill-cam
  if (hitstop > 0) hitstop -= rawDt; // counter-hit freeze frame
  const dt = rawDt * (SHOT ? 0.1 : hitstop > 0 ? 0.04 : slowmo > 0 ? 0.28 : 1);
  // letterbox eases in for cine moments, out again after
  if (view.letterboxT > 0) view.letterboxT -= rawDt;
  const lbTarget = view.letterboxT > 0 ? 1 : 0;
  view.letterbox += (lbTarget - view.letterbox) * Math.min(1, rawDt * 5);
  view.flashT = Math.max(0, (view.flashT || 0) - rawDt * 2.4);
  for (const p of view.particles) { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.streak) p.vy += 260 * dt; p.life -= dt; }
  view.particles = view.particles.filter(p => p.life > 0);
  for (const r of view.rings) { r.life -= dt * 1.9; r.r += (r.maxR - r.r) * dt * 7; }
  view.rings = view.rings.filter(r => r.life > 0);
  for (const s of view.slashes) s.life -= dt * 3.4;
  view.slashes = view.slashes.filter(s => s.life > 0);
  for (const f of view.floats) { f.y -= 34 * dt; f.life -= dt; }
  view.floats = view.floats.filter(f => f.life > 0);
  for (const b of view.barks || []) b.life -= dt;
  view.barks = (view.barks || []).filter(b => b.life > 0);
  for (const u of state.units) {
    if (u.flash > 0) u.flash--;
    if (u.lunge) { u.lunge.t += dt * 5.2; if (u.lunge.t >= 1) u.lunge = null; }
    if (u.recoil) { u.recoil.t += dt * 4.2; if (u.recoil.t >= 1) u.recoil = null; }
    if (u.drawAnim && !u.drawAnim.hold) { u.drawAnim.t += dt * 2.6; if (u.drawAnim.t >= 1) u.drawAnim = null; }
  }
  view.shake = Math.max(0, (view.shake || 0) - dt * 26);
  for (const p of view.projectiles || []) {
    p.t += dt / p.dur;
    if (p.t >= 1 && !p.landed) { p.landed = true; if (p.done) p.done(); }
  }
  view.projectiles = (view.projectiles || []).filter(p => !p.landed);
  drawBoard(ctx, state, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
