// Ashen Banner — static game data: terrain, unit classes, missions.
export const COLS = 12, ROWS = 9, TILE = 72;

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, avoid: 0 },
  'f': { name: 'Pinewood', cost: 2, def: 2, avoid: 15 },
  'h': { name: 'High ground', cost: 2, def: 1, avoid: 10, rangeBonus: 1 },
  'w': { name: 'River', cost: Infinity, def: 0, avoid: 0 },
  'b': { name: 'Stone bridge', cost: 1, def: 0, avoid: 0 },
  'F': { name: 'Old fort', cost: 1, def: 3, avoid: 10, heal: 4 },
  'r': { name: 'Rubble', cost: 2, def: 1, avoid: 5 },
};

// v10 abstract poster palette: flat, saturated colour fields per class.
export const CLASSES = {
  knight:  { label: 'Banner Knight', hp: 30, atk: 11, def: 6, move: 4, range: [1, 1], speed: 6, hit: 88,
             color: '#245bff', dark: '#12306e', ability: 'Shield Bash', abilityText: 'Strike, stun and PUSH the target 1 tile (crashing into a wall, river or unit deals +4). Bram gains a 5-point shield.' },
  lancer:  { label: 'Dawn Lancer', hp: 24, atk: 10, def: 4, move: 6, range: [1, 1], speed: 9, hit: 90,
             color: '#00c2b8', dark: '#04665f', ability: 'Charge', abilityText: 'After moving 3+ tiles, your strike deals +6 damage and PUSHES the target 1 tile (crash = +4).' },
  archer:  { label: 'Yew Archer', hp: 20, atk: 9, def: 3, move: 4, range: [2, 3], speed: 8, hit: 92,
             color: '#3fae2a', dark: '#1c5413', ability: 'Volley', abilityText: 'Rain arrows on a 3×3 area for 60% damage and slow survivors (−2 move).' },
  mage:    { label: 'Ember Mage', hp: 18, atk: 12, def: 2, move: 4, range: [1, 2], speed: 7, hit: 86,
             color: '#7b2ff7', dark: '#3d1478', ability: 'Fireball', abilityText: 'Blast a tile and its neighbours, knock the centre foe back, set survivors burning — and IGNITE pinewood: fire spreads, burns anyone standing in it, then leaves rubble.' },
  cleric:  { label: 'Lantern Cleric', hp: 21, atk: 7, def: 3, move: 4, range: [1, 2], speed: 7, hit: 90,
             color: '#ffb800', dark: '#8a5f00', ability: 'Mend', abilityText: 'Restore 12 HP to an ally within 3 tiles and wrap them in a 6-point shield.' },
  brute:   { label: 'Ash Brute', hp: 34, atk: 12, def: 5, move: 3, range: [1, 1], speed: 4, hit: 80,
             color: '#e63a2e', dark: '#6e130d', ability: 'Cleave', abilityText: 'Heavy axe swings that shake the line.' },
  skirm:   { label: 'Cinder Skirmisher', hp: 20, atk: 9, def: 3, move: 6, range: [1, 1], speed: 10, hit: 90,
             color: '#ff7a00', dark: '#7a3800', ability: 'Slip Away', abilityText: 'Fast, and hard to pin down.' },
  hexer:   { label: 'Ash Hexer', hp: 17, atk: 11, def: 2, move: 4, range: [1, 2], speed: 6, hit: 85,
             color: '#ff2e8f', dark: '#6e0f3d', ability: 'Hex', abilityText: 'Curses that ignore half your defence.' },
  slinger: { label: 'Rubble Slinger', hp: 19, atk: 8, def: 3, move: 4, range: [2, 3], speed: 8, hit: 88,
             color: '#c98a2d', dark: '#5e3d0e', ability: 'Lobbed Stone', abilityText: 'Stones arc over the front line.' },
  warlord: { label: 'Dread Warlord', hp: 44, atk: 14, def: 7, move: 4, range: [1, 1], speed: 5, hit: 88,
             color: '#8c1020', dark: '#2e050b', ability: 'Dread Banner', abilityText: 'Warband within 2 tiles deals +2 damage. Below half health he enrages: +3 damage.', boss: true },
  cultist: { label: 'Ash Cultist', hp: 18, atk: 6, def: 2, move: 4, range: [1, 2], speed: 6, hit: 85,
             color: '#d81159', dark: '#5e0a2a', ability: 'Ashen Rite', abilityText: 'Instead of attacking, mends the most wounded warband ally within 3 tiles for 8 HP. Kill her first — the green arrow shows her patient.' },
  imp:     { label: 'Ember Imp', hp: 12, atk: 8, def: 1, move: 6, range: [1, 1], speed: 11, hit: 88,
             color: '#ff9505', dark: '#7a4200', ability: 'Living Bomb', abilityText: 'EXPLODES on death: 5 damage to every adjacent unit, friend or foe. Finish it from range — or shove it into its own warband.' },
};

// Weapon arms (original rock-paper-scissors, inspired by classic tactics):
// sword > axe > lance > sword, and bow > tome > staff > bow.
// Advantage: +2 damage, +10 hit. Shown in the forecast before you commit.
export const WEAPONS = {
  knight: 'sword', lancer: 'lance', archer: 'bow', mage: 'tome', cleric: 'staff',
  brute: 'axe', skirm: 'sword', hexer: 'tome', slinger: 'bow', warlord: 'axe',
  cultist: 'staff', imp: 'sword',
};
export const WEAPON_BEATS = { sword: 'axe', axe: 'lance', lance: 'sword', bow: 'tome', tome: 'staff', staff: 'bow' };
export const WEAPON_ICON = { sword: '🗡', axe: '🪓', lance: '➤', bow: '➶', tome: '📖', staff: '✚' };

// Support bonds: these hero pairs fight better shoulder to shoulder
// (+5 hit, +4 crit when the bonded partner stands adjacent).
export const BONDS = [
  ['Ser Bram', 'Wren'], ['Tamsin', 'Odo'], ['Ser Bram', 'Sister Pell'], ['Wren', 'Tamsin'],
];

// Ash Omens: a roguelite-flavoured round modifier, announced each round
// from round 2 — the battlefield itself keeps changing the terms.
export const OMENS = [
  { id: 'ember', icon: '🔥', name: 'Ember Wind', text: 'Heroes deal +1 damage this round.' },
  { id: 'still', icon: '🕯', name: 'Still Ash', text: 'Heroes mend 2 HP as the round begins.' },
  { id: 'dread', icon: '☠', name: 'Dread Gust', text: 'The warband deals +1 damage this round.' },
  { id: 'lantern', icon: '🏮', name: 'Lantern Hour', text: 'Banner Power charges twice as fast.' },
];

// Relics: pick one after a victory; it rides with the banner into later
// missions (a little run-structure spice, kept between visits).
export const RELICS = [
  { id: 'ember-heart', icon: '❤️‍🔥', name: 'Ember Heart', text: 'Every hero starts with +5 max HP.' },
  { id: 'dawn-boots', icon: '🥾', name: 'Dawn Boots', text: 'Every hero gains +1 move.' },
  { id: 'lantern-sigil', icon: '🏮', name: 'Lantern Sigil', text: 'Every hero starts wrapped in a 7-point shield.' },
];

// Hero personalities: a panel quote plus battle barks (crit / kill / hurt / heal).
export const PERSONALITIES = {
  'Ser Bram':    { quote: '“Hold the ford. Hold each other.”',
                   crit: 'For the banner!', kill: 'The ford holds!', hurt: 'Still standing…' },
  'Wren':        { quote: '“Fast feet, faster lance.”',
                   crit: 'Too slow!', kill: 'Dawn takes another!', hurt: 'Just a scratch!' },
  'Tamsin':      { quote: '“Every arrow has a name on it.”',
                   crit: 'Right between the eyes.', kill: 'One less shadow.', hurt: 'Cover me!' },
  'Odo':         { quote: '“Mind the eyebrows. Mine are gone.”',
                   crit: 'BOOM. Science!', kill: 'Toasted. Next?', hurt: 'My beard! Again!' },
  'Sister Pell': { quote: '“The lantern is lit for you.”',
                   crit: 'Light, guide my hand!', kill: 'Rest now.', hurt: 'The light flickers…', heal: 'Breathe. You are mended.' },
  'Warlord Varg': { quote: '“Ashes remember every name.”',
                   crit: 'Kneel!', kill: 'Ashes to ashes.', hurt: 'You dare?!', enrage: 'BURN WITH ME!' },
};
// Distinct faces: every named hero (and Varg) has a hand-designed look —
// skin tone, hair, facial hair, expression and a signature mark. Enemy
// grunts pick a class variant by name, so no two foes share a face either.
export const FACES = {
  'Ser Bram':    { skin: '#c98a5a', hair: '#4a3423', style: 'short', beard: 'full', beardColor: '#6e5a44',
                   expr: 'stern', eyes: '#3a2a18', scar: 'cheek', brow: 'heavy' },
  'Wren':        { skin: '#f2c9a0', hair: '#c75b2a', style: 'ponytail', beard: 'none',
                   expr: 'grin', eyes: '#2e7d4f', freckles: true, brow: 'light' },
  'Tamsin':      { skin: '#8a5638', hair: '#1d1410', style: 'braid', beard: 'none',
                   expr: 'calm', eyes: '#2a1a10', earring: true, brow: 'arched' },
  'Odo':         { skin: '#f0d0b0', hair: '#e8e2d4', style: 'bald', beard: 'long', beardColor: '#ddd5c2',
                   expr: 'wild', eyes: '#4a6a9a', glasses: true, brow: 'singed' },
  'Sister Pell': { skin: '#d9a06b', hair: '#33241a', style: 'bun', beard: 'none',
                   expr: 'gentle', eyes: '#4a2e1a', circlet: true, mole: true, brow: 'soft' },
  'Warlord Varg': { skin: '#a89a8c', hair: '#241c18', style: 'wild', beard: 'full', beardColor: '#3a3230',
                   expr: 'menacing', eyes: '#ff5a3a', scar: 'face', crown: true, glowEye: true, brow: 'heavy' },
};
export const CLASS_FACES = {
  brute: [
    { skin: '#9aa06b', hair: '#2e2a1a', style: 'mohawk', beard: 'stubble', expr: 'angry', eyes: '#5a1a1a', tusks: true, scar: 'brow', brow: 'heavy' },
    { skin: '#b08a62', hair: '#1d1410', style: 'bald', beard: 'full', beardColor: '#241a12', expr: 'menacing', eyes: '#2a1a10', tusks: true, earring: true, brow: 'heavy' },
    { skin: '#8f9a72', hair: '#6e3a1d', style: 'wild', beard: 'stubble', expr: 'wild', eyes: '#7a2a1a', tusks: true, scar: 'cheek', brow: 'heavy' },
  ],
  skirm: [
    { skin: '#8fae5a', hair: '#24301a', style: 'mohawk', beard: 'none', expr: 'sly', eyes: '#c9a227', ears: 'pointy', brow: 'light' },
    { skin: '#a8b86b', hair: '#3a2a14', style: 'short', beard: 'none', expr: 'grin', eyes: '#8c3a1d', ears: 'pointy', eyepatch: true, brow: 'light' },
    { skin: '#7d9a52', hair: '#14100c', style: 'wild', beard: 'none', expr: 'angry', eyes: '#d8d8c8', ears: 'pointy', scar: 'brow', brow: 'heavy' },
  ],
  hexer: [
    { skin: '#d8c8bc', hair: '#5a2a4a', style: 'long', beard: 'none', expr: 'sly', eyes: '#b678e8', mask: 'half', brow: 'arched' },
    { skin: '#c9b8a8', hair: '#1d1410', style: 'braid', beard: 'none', expr: 'menacing', eyes: '#ff7ab0', glowEye: true, brow: 'arched' },
    { skin: '#e0d0c0', hair: '#8c8c96', style: 'bun', beard: 'none', expr: 'calm', eyes: '#6a4a8c', mole: true, brow: 'soft' },
  ],
  slinger: [
    { skin: '#c98a5a', hair: '#241a12', style: 'short', beard: 'none', expr: 'calm', eyes: '#2a1a10', mask: 'cloth', brow: 'heavy' },
    { skin: '#a8703f', hair: '#14100c', style: 'mohawk', beard: 'stubble', expr: 'sly', eyes: '#3a2a18', mask: 'cloth', earring: true, brow: 'light' },
    { skin: '#e0b088', hair: '#6e4a26', style: 'ponytail', beard: 'none', expr: 'grin', eyes: '#2e5a7d', freckles: true, brow: 'light' },
  ],
  cultist: [
    { skin: '#d8c8bc', hair: '#3a0a1e', style: 'long', beard: 'none', expr: 'gentle', eyes: '#d81159', glowEye: true, brow: 'soft' },
    { skin: '#b89a88', hair: '#14100c', style: 'bun', beard: 'none', expr: 'sly', eyes: '#7a1030', mask: 'half', brow: 'arched' },
  ],
  imp: [
    { skin: '#ffb03a', hair: '#ff4d00', style: 'wild', beard: 'none', expr: 'wild', eyes: '#ff2e1e', glowEye: true, brow: 'heavy' },
    { skin: '#ff8a3a', hair: '#c22e00', style: 'mohawk', beard: 'none', expr: 'grin', eyes: '#ffe27a', glowEye: true, brow: 'light' },
  ],
};
export function faceFor(u) {
  if (FACES[u.name]) return FACES[u.name];
  const variants = CLASS_FACES[u.cls];
  if (!variants) return { skin: u.side === 'enemy' ? '#cf9470' : '#eec39a', hair: '#3a2a1a',
                          style: 'short', beard: 'none', expr: 'calm', eyes: '#2a1a10', brow: 'soft' };
  let h = 0; for (const ch of u.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return variants[h % variants.length];
}

export const GENERIC_BARKS = {
  ally:  { crit: 'Got you!', kill: 'Down!', hurt: 'Hold on…' },
  enemy: { crit: 'Ha!', kill: 'For Varg!', hurt: 'Gah!' },
};

export const MISSIONS = [
  {
    name: 'Mission I · The Ford at Dusk',
    short: 'The Ford at Dusk', mapPos: [16, 70],
    blurb: 'Cross the river and rout the warband on the far bank.',
    weather: 'ashfall', weatherLabel: '🌋 Dusk ashfall',
    objective: 'Objective: defeat Warlord Varg and his warband',
    map: [
      '..f....ww..f',
      '.f..h.ww.f..',
      '....f.ww..h.',
      '..r...bb....',
      '.f....bb..F.',
      '....h.ww....',
      '..f...ww.r..',
      '.h..f.ww..f.',
      '......ww....',
    ],
    allies: [
      ['knight', 'Ser Bram', 2, 4], ['lancer', 'Wren', 1, 6], ['archer', 'Tamsin', 1, 2],
      ['mage', 'Odo', 0, 4], ['cleric', 'Sister Pell', 0, 6],
    ],
    enemies: [
      ['skirm', 'Skitter', 8, 2], ['brute', 'Mog', 8, 5], ['slinger', 'Peb', 10, 3],
      ['hexer', 'Vex', 10, 6], ['brute', 'Harg', 9, 4], ['warlord', 'Warlord Varg', 10, 4],
    ],
  },
  {
    name: 'Mission II · The Burnt Chapel',
    short: 'The Burnt Chapel', mapPos: [48, 44],
    blurb: 'Rain hisses on the chapel roof. Hold the chapel fort for 3 rounds — or rout them all. Ranged shots suffer −5 to hit.',
    weather: 'rain', weatherLabel: '🌧 Chapel rain · ranged −5 hit',
    objective: 'Objective: HOLD the chapel fort 3 rounds (hero on a fort tile) or rout the warband',
    hold: { need: 3 },
    map: [
      'f...rr....f.',
      '..f.FF..h...',
      '....FF..f.r.',
      '.h......ww..',
      '...f....wwf.',
      '..r..h..ww..',
      '.f......bb..',
      '....f...ww..',
      '..h...r.wwf.',
    ],
    allies: [
      ['knight', 'Ser Bram', 4, 2], ['lancer', 'Wren', 3, 5], ['archer', 'Tamsin', 5, 1],
      ['mage', 'Odo', 4, 4], ['cleric', 'Sister Pell', 5, 3],
    ],
    enemies: [
      ['skirm', 'Nix', 9, 1], ['skirm', 'Fenn', 10, 6], ['brute', 'Ugg', 8, 4],
      ['hexer', 'Morra', 11, 3], ['cultist', 'Ashmother', 11, 7], ['brute', 'Brog', 9, 7],
      ['warlord', 'Warlord Varg', 11, 5],
    ],
  },
  {
    name: 'Mission III · Ashes of the Banner',
    short: 'Ashes of the Banner', mapPos: [82, 20],
    blurb: 'An ember storm feeds every flame: burning deals 4 a round.',
    weather: 'emberstorm', weatherLabel: '🔥 Ember storm · burn 4/round',
    objective: 'Objective: break the last stand at the ash fort',
    map: [
      '..f..ww..f..',
      '.h...ww...h.',
      '....fbb.f...',
      '..r..bb..FF.',
      '.f...ww..FF.',
      '....hww.r...',
      '..f..bb..f..',
      '.h...ww...r.',
      '.....ww..f..',
    ],
    allies: [
      ['knight', 'Ser Bram', 3, 4], ['lancer', 'Wren', 2, 6], ['archer', 'Tamsin', 2, 2],
      ['mage', 'Odo', 1, 4], ['cleric', 'Sister Pell', 1, 6],
    ],
    enemies: [
      ['skirm', 'Ash', 8, 2], ['imp', 'Emberkin', 8, 6], ['brute', 'Ghor', 9, 4],
      ['hexer', 'Sable', 11, 2], ['imp', 'Cindermite', 11, 7], ['brute', 'Vex', 9, 5],
      ['cultist', 'Ashmother', 10, 6], ['warlord', 'Warlord Varg', 10, 4],
    ],
  },
];
