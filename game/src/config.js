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

export const CLASSES = {
  knight:  { label: 'Banner Knight', hp: 30, atk: 11, def: 6, move: 4, range: [1, 1], speed: 6, hit: 88,
             color: '#4a9be8', dark: '#24507e', ability: 'Shield Bash', abilityText: 'Strike and stun: the target skips its next turn. Bram gains a 5-point shield.' },
  lancer:  { label: 'Dawn Lancer', hp: 24, atk: 10, def: 4, move: 6, range: [1, 1], speed: 9, hit: 90,
             color: '#3ec6b8', dark: '#1d6e64', ability: 'Charge', abilityText: 'After moving 3+ tiles, your strike deals +6 damage.' },
  archer:  { label: 'Yew Archer', hp: 20, atk: 9, def: 3, move: 4, range: [2, 3], speed: 8, hit: 92,
             color: '#7ac74f', dark: '#3f6e26', ability: 'Volley', abilityText: 'Rain arrows on a 3×3 area for 60% damage and slow survivors (−2 move).' },
  mage:    { label: 'Ember Mage', hp: 18, atk: 12, def: 2, move: 4, range: [1, 2], speed: 7, hit: 86,
             color: '#b678e8', dark: '#653a8c', ability: 'Fireball', abilityText: 'Blast a tile and its neighbours for full damage and set survivors burning (3/round, 2 rounds).' },
  cleric:  { label: 'Lantern Cleric', hp: 21, atk: 7, def: 3, move: 4, range: [1, 2], speed: 7, hit: 90,
             color: '#e8d44a', dark: '#8c7a1d', ability: 'Mend', abilityText: 'Restore 12 HP to an ally within 3 tiles and wrap them in a 6-point shield.' },
  brute:   { label: 'Ash Brute', hp: 34, atk: 12, def: 5, move: 3, range: [1, 1], speed: 4, hit: 80,
             color: '#e04a4a', dark: '#7e2424', ability: 'Cleave', abilityText: 'Heavy axe swings that shake the line.' },
  skirm:   { label: 'Cinder Skirmisher', hp: 20, atk: 9, def: 3, move: 6, range: [1, 1], speed: 10, hit: 90,
             color: '#e8843a', dark: '#8c4a1d', ability: 'Slip Away', abilityText: 'Fast, and hard to pin down.' },
  hexer:   { label: 'Ash Hexer', hp: 17, atk: 11, def: 2, move: 4, range: [1, 2], speed: 6, hit: 85,
             color: '#c94a7a', dark: '#6e2440', ability: 'Hex', abilityText: 'Curses that ignore half your defence.' },
  slinger: { label: 'Rubble Slinger', hp: 19, atk: 8, def: 3, move: 4, range: [2, 3], speed: 8, hit: 88,
             color: '#d8a04a', dark: '#7a581d', ability: 'Lobbed Stone', abilityText: 'Stones arc over the front line.' },
  warlord: { label: 'Dread Warlord', hp: 44, atk: 14, def: 7, move: 4, range: [1, 1], speed: 5, hit: 88,
             color: '#8c2b2b', dark: '#4a1414', ability: 'Dread Banner', abilityText: 'Warband within 2 tiles deals +2 damage. Below half health he enrages: +3 damage.', boss: true },
};

// Weapon arms (original rock-paper-scissors, inspired by classic tactics):
// sword > axe > lance > sword, and bow > tome > staff > bow.
// Advantage: +2 damage, +10 hit. Shown in the forecast before you commit.
export const WEAPONS = {
  knight: 'sword', lancer: 'lance', archer: 'bow', mage: 'tome', cleric: 'staff',
  brute: 'axe', skirm: 'sword', hexer: 'tome', slinger: 'bow', warlord: 'axe',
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
    blurb: 'Rain hisses on the chapel roof. Ranged shots suffer −5 to hit.',
    weather: 'rain', weatherLabel: '🌧 Chapel rain · ranged −5 hit',
    objective: 'Objective: hold the chapel and rout the second warband',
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
      ['hexer', 'Morra', 11, 3], ['slinger', 'Titch', 11, 7], ['brute', 'Brog', 9, 7],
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
      ['skirm', 'Ash', 8, 2], ['skirm', 'Cinder', 8, 6], ['brute', 'Ghor', 9, 4],
      ['hexer', 'Sable', 11, 2], ['slinger', 'Rook', 11, 7], ['brute', 'Vex', 9, 5],
      ['hexer', 'Morra', 10, 6], ['warlord', 'Warlord Varg', 10, 4],
    ],
  },
];
