// Salt & Cinder — static data: board geometry, terrain, classes, chapters.
// A turn-based tactics game: five heroes, initiative order, three maps that end.

export const W = 1280, H = 720;
export const COLS = 12, ROWS = 9, TILE = 62;
export const BOARD_X = 28, BOARD_Y = 96;
export const PANEL_X = 792, PANEL_W = 460;
export const tilePx = (x) => BOARD_X + x * TILE;
export const tilePy = (y) => BOARD_Y + y * TILE;

// Terrain: move cost to enter, defence bonus, hit-chance penalty for attackers
// shooting/meleeing into it, and whether a unit may stand there at all.
export const TERRAIN = {
  '.': { name: 'Salt flat', cost: 1, def: 0, cover: 0, pass: true },
  '=': { name: 'Causeway', cost: 1, def: 0, cover: 0, pass: true },
  'F': { name: 'Emberwood', cost: 2, def: 2, cover: 15, pass: true },
  'H': { name: 'High ground', cost: 2, def: 1, cover: 10, pass: true },
  '+': { name: 'Old fort', cost: 1, def: 2, cover: 10, pass: true, heal: 4 },
  '~': { name: 'Brine channel', cost: 99, def: 0, cover: 0, pass: false },
  '#': { name: 'Ruined wall', cost: 99, def: 0, cover: 0, pass: false },
};

// Classes. move = movement points, range = [min, max] Manhattan distance,
// spd decides initiative order each round (fastest acts first).
export const CLASSES = {
  captain: { label: 'Captain', weapon: 'sword', hp: 34, atk: 12, def: 4, move: 5, range: [1, 1], spd: 7,
    cloak: '#2e7f86', trim: '#ffd166', skill: 'Rally', skillCd: 3,
    skillText: 'Allies within 2: +2 ATK for 2 rounds, heal 4.' },
  lancer: { label: 'Lancer', weapon: 'lance', hp: 29, atk: 11, def: 3, move: 6, range: [1, 1], spd: 9,
    cloak: '#3a6ea5', trim: '#cfe8ff', skill: 'Piercing Charge', skillCd: 3,
    skillText: 'Strike at range 1: +4 damage, ignores terrain, no counter.' },
  archer: { label: 'Archer', weapon: 'bow', hp: 23, atk: 10, def: 2, move: 5, range: [2, 3], spd: 8,
    cloak: '#4c956c', trim: '#e9f5db', skill: 'Volley', skillCd: 3,
    skillText: 'Shoot at range 2-4; enemies beside the target take half.' },
  mage: { label: 'Cindermage', weapon: 'staff', hp: 22, atk: 13, def: 1, move: 4, range: [1, 2], spd: 6,
    cloak: '#9b3d54', trim: '#ffb703', skill: 'Cinderburst', skillCd: 3,
    skillText: 'Blast a tile at range 1-2: cross-shaped fire, sets Burn.' },
  mender: { label: 'Mender', weapon: 'mace', hp: 24, atk: 7, def: 2, move: 5, range: [1, 1], spd: 7,
    cloak: '#e0c084', trim: '#7f5539', skill: 'Mend', skillCd: 2,
    skillText: 'Heal an ally (or self) at range 0-2 for 13 HP.' },
  brute: { label: 'Salt Brute', weapon: 'axe', hp: 26, atk: 10, def: 3, move: 4, range: [1, 1], spd: 4,
    cloak: '#6d3b47', trim: '#d9d9d9' },
  skirmisher: { label: 'Skirmisher', weapon: 'dagger', hp: 20, atk: 9, def: 2, move: 6, range: [1, 1], spd: 9,
    cloak: '#5e548e', trim: '#e0aaff' },
  crossbow: { label: 'Crossbow', weapon: 'crossbow', hp: 20, atk: 9, def: 2, move: 4, range: [2, 3], spd: 5,
    cloak: '#7f4f24', trim: '#ffe6a7' },
  hexer: { label: 'Brine Hexer', weapon: 'orb', hp: 18, atk: 10, def: 1, move: 4, range: [1, 2], spd: 6,
    cloak: '#3d348b', trim: '#80ffdb' },
  acolyte: { label: 'Acolyte', weapon: 'censer', hp: 20, atk: 6, def: 2, move: 5, range: [1, 1], spd: 6,
    cloak: '#8a817c', trim: '#f4f3ee' },
  warlord: { label: 'Warlord', weapon: 'greatsword', hp: 38, atk: 12, def: 4, move: 4, range: [1, 1], spd: 5,
    cloak: '#370617', trim: '#faa307' },
};

export const HEROES = [
  { cls: 'captain', name: 'Sera Flint' },
  { cls: 'lancer', name: 'Tobin Reed' },
  { cls: 'archer', name: 'Wren Hallow' },
  { cls: 'mage', name: 'Ilya Sorrel' },
  { cls: 'mender', name: 'Ansel Marr' },
];

// Three chapters. Map rows are 12 wide, 9 tall; spawns are [x, y] per unit.
export const CHAPTERS = [
  {
    title: 'Chapter I — The Salt Ford',
    objective: 'Rout the raiders holding the ford.',
    story: 'Raiders have seized the causeway toll. Take it back, tile by tile.',
    map: [
      '....F.~.F...',
      '..F...~..H..',
      '......~...F.',
      '.H....~..F..',
      '......=.....',
      '..F...~..+..',
      '......~.....',
      '.F..H.~..F..',
      '....F.~.....',
    ],
    heroes: [[1, 4], [2, 3], [1, 2], [1, 6], [2, 5]],
    foes: [
      { cls: 'brute', name: 'Garrick', at: [9, 4] },
      { cls: 'skirmisher', name: 'Pell', at: [8, 2] },
      { cls: 'skirmisher', name: 'Voss', at: [8, 6] },
      { cls: 'crossbow', name: 'Mirela', at: [10, 3] },
      { cls: 'hexer', name: 'Odile', at: [10, 5] },
      { cls: 'brute', name: 'Hask', at: [10, 7] },
    ],
  },
  {
    title: 'Chapter II — Emberwood Ruins',
    objective: 'Rout the war-band in the ruins.',
    story: 'The ford is ours. Their acolyte mends the wounded — silence her first.',
    map: [
      'FF....##..FF',
      'F..F..#...F.',
      '....FF....H.',
      '.H...FF..F..',
      '....+.##....',
      '..F....#..+.',
      '....FF....F.',
      '.F....H..F..',
      'FF...F....FF',
    ],
    heroes: [[1, 4], [2, 2], [0, 3], [1, 6], [2, 5]],
    foes: [
      { cls: 'brute', name: 'Garrick the Less', at: [9, 4] },
      { cls: 'skirmisher', name: 'Pell', at: [8, 1] },
      { cls: 'skirmisher', name: 'Voss', at: [8, 7] },
      { cls: 'crossbow', name: 'Mirela', at: [10, 2] },
      { cls: 'hexer', name: 'Odile', at: [10, 6] },
      { cls: 'acolyte', name: 'Sister Vane', at: [11, 4] },
      { cls: 'brute', name: 'Hask', at: [9, 6] },
    ],
  },
  {
    title: "Chapter III — The Warlord's Causeway",
    objective: 'Defeat Warlord Vex. The map ends when he falls.',
    story: 'Vex holds the far fort with his best blades. End the toll war here.',
    map: [
      '...~~....F..',
      '.F.~~..H....',
      '....~~...##.',
      '..H......#+.',
      '......F..+..',
      '..F......##.',
      '....~~...F..',
      '.H..~~......',
      '...~~..F....',
    ],
    heroes: [[1, 4], [2, 3], [1, 2], [1, 6], [2, 5]],
    foes: [
      { cls: 'warlord', name: 'Warlord Vex', at: [9, 4], boss: true },
      { cls: 'brute', name: 'Hask', at: [8, 3] },
      { cls: 'brute', name: 'Garrick', at: [8, 5] },
      { cls: 'skirmisher', name: 'Voss', at: [7, 6] },
      { cls: 'crossbow', name: 'Mirela', at: [11, 2] },
      { cls: 'hexer', name: 'Odile', at: [11, 6] },
    ],
  },
];

export const DIFFICULTIES = [
  { id: 'story', label: 'Story', foeAtk: -2, foeHp: -4, note: 'a gentler war' },
  { id: 'standard', label: 'Standard', foeAtk: 0, foeHp: 0, note: 'the intended fight' },
  { id: 'hard', label: 'Hard', foeAtk: 2, foeHp: 5, note: 'for old campaigners' },
];

export const COLORS = {
  ink: '#f4ead8', dim: '#b8ab90', panel: 'rgba(24,18,38,0.92)',
  gold: '#ffd166', ember: '#ff8c42', teal: '#2ec4b6', red: '#ef476f',
  blue: '#4cc9f0', purple: '#c77dff', green: '#80ed99',
};
