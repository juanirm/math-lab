/**
 * Phase 4 content as data (ARCHITECTURE §4.6): stickers, shop items, bosses
 * and family builds. Names live in the `collection` i18n namespace under the
 * same ids. Emoji are placeholders; art packs can replace them later.
 */

export const ISLAND_IDS = [
  'fingers',
  'bay',
  'cove',
  'bridge',
  'pond',
  // Track B (Phase 5)
  'blocks',
  'line',
  'decades',
  'market',
  'thousands',
  // Track C (Phase 6)
  'orchard',
  'easy',
  'doubles',
  'tricks',
  'sharing',
  // Track D (Phase 7)
  'purse',
  'stall',
  'piggy',
  'till',
  'oclock',
  'quarter',
  'tower',
  'hourglass',
  'pencil',
  'rails',
  'corner',
  'polygons',
  'triangles',
  'quads',
  // Track G (Phase 10)
  'ruler',
  'sizes',
  'scales',
  'units',
  'fill',
] as const;
export type IslandId = (typeof ISLAND_IDS)[number];

export type StickerSet = IslandId | 'homework';
export const STICKER_SETS: readonly StickerSet[] = [...ISLAND_IDS, 'homework'];

export interface Sticker {
  id: string;
  set: StickerSet;
  emoji: string;
  /** Rare stickers only come from bosses and homework (GAMIFICATION §3). */
  rare: boolean;
}

const common = (set: IslandId, list: [string, string][]): Sticker[] =>
  list.map(([id, emoji]) => ({ id: `${set}-${id}`, set, emoji, rare: false }));

export const STICKERS: readonly Sticker[] = [
  ...common('fingers', [
    ['crab', '🦀'],
    ['octopus', '🐙'],
    ['palm', '🌴'],
    ['coconut', '🥥'],
    ['turtle', '🐢'],
  ]),
  ...common('bay', [
    ['dolphin', '🐬'],
    ['clownfish', '🐠'],
    ['boat', '⛵'],
    ['coral', '🪸'],
    ['seal', '🦭'],
  ]),
  ...common('cove', [
    ['shell', '🐚'],
    ['lobster', '🦞'],
    ['jelly', '🪼'],
    ['puffer', '🐡'],
    ['parasol', '🏖️'],
  ]),
  ...common('bridge', [
    ['flamingo', '🦩'],
    ['parrot', '🦜'],
    ['rainbow', '🌈'],
    ['balloon', '🎈'],
    ['otter', '🦦'],
  ]),
  ...common('pond', [
    ['frog', '🐸'],
    ['duck', '🦆'],
    ['lotus', '🪷'],
    ['snail', '🐌'],
    ['ladybug', '🐞'],
  ]),
  ...common('blocks', [
    ['beaver', '🦫'],
    ['bricks', '🧱'],
    ['crane', '🏗️'],
    ['hedgehog', '🦔'],
    ['toolbox', '🧰'],
  ]),
  ...common('line', [
    ['whale', '🐋'],
    ['anchor', '⚓'],
    ['compass', '🧭'],
    ['ruler', '📏'],
    ['shark', '🦈'],
  ]),
  ...common('decades', [
    ['ladder', '🪜'],
    ['squirrel', '🐿️'],
    ['mushroom', '🍄'],
    ['fox', '🦊'],
    ['butterfly', '🦋'],
  ]),
  ...common('market', [
    ['basket', '🧺'],
    ['apple', '🍎'],
    ['cheese', '🧀'],
    ['scale', '⚖️'],
    ['mouse', '🐭'],
  ]),
  ...common('thousands', [
    ['key', '🗝️'],
    ['shield', '🛡️'],
    ['bat', '🦇'],
    ['candle', '🕯️'],
    ['diamond', '💠'],
  ]),
  // Track C: each table island's stickers follow its tables (GAMIFICATION §3).
  ...common('orchard', [
    ['sprout', '🌱'],
    ['carrot', '🥕'],
    ['strawberry', '🍓'],
    ['bee', '🐝'],
    ['wheelbarrow', '🛒'],
  ]),
  ...common('easy', [
    ['socks', '🧦'],
    ['hand', '🖐️'],
    ['star', '⭐'],
    ['clover', '🍀'],
    ['coin', '🪙'],
  ]),
  ...common('doubles', [
    ['twins', '👯'],
    ['mirror', '🪞'],
    ['spider', '🕷️'],
    ['octopus', '🐙'],
    ['tricycle', '🛺'],
  ]),
  ...common('tricks', [
    ['wand', '🪄'],
    ['hat', '🎩'],
    ['rabbit', '🐇'],
    ['crystal', '🔮'],
    ['rainbow7', '🌈'],
  ]),
  ...common('sharing', [
    ['cake', '🎂'],
    ['pizza', '🍕'],
    ['plate', '🍽️'],
    ['cookie', '🍪'],
    ['house', '🏠'],
  ]),
  // Track D: the market's stalls and the things they sell.
  ...common('purse', [
    ['purse', '👛'],
    ['coin', '🪙'],
    ['key', '🔑'],
    ['ticket', '🎟️'],
    ['balloon', '🎈'],
  ]),
  ...common('stall', [
    ['apple', '🍎'],
    ['bread', '🥖'],
    ['cheese', '🧀'],
    ['flower', '🌻'],
    ['basket', '🧺'],
  ]),
  ...common('piggy', [
    ['piggy', '🐷'],
    ['jar', '🫙'],
    ['button', '🔘'],
    ['shell', '🐚'],
    ['marble', '🔮'],
  ]),
  ...common('till', [
    ['receipt', '🧾'],
    ['scale', '⚖️'],
    ['bag', '🛍️'],
    ['handshake', '🤝'],
    ['icecream', '🍦'],
  ]),
  ...common('oclock', [
    ['alarm', '⏰'],
    ['rooster', '🐓'],
    ['sunrise', '🌅'],
    ['breakfast', '🥐'],
    ['bell', '🔔'],
  ]),
  ...common('quarter', [
    ['pizza', '🍕'],
    ['pie', '🥧'],
    ['orange', '🍊'],
    ['ball', '⚽'],
    ['whistle', '📯'],
  ]),
  ...common('tower', [
    ['watch', '⌚'],
    ['owl', '🦉'],
    ['moon', '🌙'],
    ['lantern', '🏮'],
    ['key', '🗝️'],
  ]),
  ...common('hourglass', [
    ['sand', '⏳'],
    ['timer', '⏱️'],
    ['snail', '🐌'],
    ['rocket', '🚀'],
    ['calendar', '📅'],
  ]),
  ...common('pencil', [
    ['crayon', '🖍️'],
    ['ruler', '📏'],
    ['brush', '🖌️'],
    ['palette', '🎨'],
    ['notebook', '📓'],
  ]),
  ...common('rails', [
    ['train', '🚂'],
    ['ladder', '🪜'],
    ['crossroad', '🚦'],
    ['zebra', '🦓'],
    ['tram', '🚋'],
  ]),
  ...common('corner', [
    ['triangleRuler', '📐'],
    ['scissors', '✂️'],
    ['fan', '🪭'],
    ['book', '📖'],
    ['slice', '🍰'],
  ]),
  ...common('polygons', [
    ['honeycomb', '🐝'],
    ['stopSign', '🛑'],
    ['diamond', '💎'],
    ['kite', '🪁'],
    ['dice', '🎲'],
  ]),
  ...common('triangles', [
    ['pyramid', '🔺'],
    ['tent', '⛺'],
    ['mountain', '⛰️'],
    ['sailboat', '⛵'],
    ['cheese', '🧀'],
  ]),
  ...common('quads', [
    ['window', '🪟'],
    ['door', '🚪'],
    ['gift', '🎁'],
    ['envelope', '✉️'],
    ['chocolate', '🍫'],
  ]),
  ...common('ruler', [
    ['caterpillar', '🐛'],
    ['snake', '🐍'],
    ['scarf', '🧣'],
    ['worm', '🪱'],
    ['saw', '🪚'],
  ]),
  ...common('sizes', [
    ['giraffe', '🦒'],
    ['elephant', '🐘'],
    ['mouse', '🐭'],
    ['whale', '🐋'],
    ['ant', '🐜'],
  ]),
  ...common('scales', [
    ['cheese', '🧀'],
    ['bread', '🥖'],
    ['pumpkin', '🎃'],
    ['feather', '🪶'],
    ['magnet', '🧲'],
  ]),
  ...common('units', [
    ['flour', '🌾'],
    ['milk', '🥛'],
    ['egg', '🥚'],
    ['butter', '🧈'],
    ['cake', '🎂'],
  ]),
  ...common('fill', [
    ['jar', '🫙'],
    ['teapot', '🫖'],
    ['plant', '🪴'],
    ['fountain', '⛲'],
    ['drop', '💧'],
  ]),
  // One rare sticker per island: its boss, now a friend.
  ...ISLAND_IDS.map((set) => ({ id: `${set}-boss`, set, emoji: '🧌', rare: true })),
  ...(
    [
      ['unicorn', '🦄'],
      ['dragon', '🐉'],
      ['owl', '🦉'],
      ['rocket', '🚀'],
      ['castle', '🏰'],
      ['comet', '☄️'],
    ] as const
  ).map(([id, emoji]) => ({ id: `homework-${id}`, set: 'homework' as const, emoji, rare: true })),
];

export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);

// ---------- shop ----------

/** Where an item goes: worn by the companion, inside its house, or in the garden. */
export type ItemSlot = 'head' | 'face' | 'neck' | 'house' | 'garden';
export const WEAR_SLOTS = ['head', 'face', 'neck'] as const;
export type WearSlot = (typeof WEAR_SLOTS)[number];

export interface ShopItem {
  id: string;
  emoji: string;
  slot: ItemSlot;
  price: number;
  /** Shown from this kid level on (a level-up brings new things to the shop). */
  level: number;
  /** Place in the home scene, in % (house and garden items). */
  at?: { x: number; y: number };
  /**
   * How big it is next to the other things (1 = a chair), so a bed is bigger
   * than a teddy (house and garden items; DECISIONS 2026-12-08-006).
   */
  size?: number;
}

export const SHOP: readonly ShopItem[] = [
  // wardrobe (cosmetic only)
  { id: 'flower', emoji: '🌸', slot: 'head', price: 20, level: 1 },
  { id: 'bow', emoji: '🎀', slot: 'head', price: 25, level: 1 },
  { id: 'cap', emoji: '🧢', slot: 'head', price: 30, level: 2 },
  { id: 'tophat', emoji: '🎩', slot: 'head', price: 45, level: 3 },
  { id: 'gradcap', emoji: '🎓', slot: 'head', price: 70, level: 4 },
  { id: 'crown', emoji: '👑', slot: 'head', price: 120, level: 6 },
  { id: 'glasses', emoji: '👓', slot: 'face', price: 30, level: 1 },
  { id: 'sunglasses', emoji: '🕶️', slot: 'face', price: 50, level: 3 },
  { id: 'scarf', emoji: '🧣', slot: 'neck', price: 35, level: 2 },
  { id: 'medal', emoji: '🏅', slot: 'neck', price: 60, level: 4 },
  // the companion's house
  { id: 'bed', emoji: '🛏️', slot: 'house', price: 30, level: 1, at: { x: 22, y: 72 }, size: 1.5 },
  { id: 'chair', emoji: '🪑', slot: 'house', price: 15, level: 1, at: { x: 60, y: 74 }, size: 1 },
  {
    id: 'teddy',
    emoji: '🧸',
    slot: 'house',
    price: 25,
    level: 2,
    at: { x: 40, y: 78 },
    size: 0.55,
  },
  {
    id: 'painting',
    emoji: '🖼️',
    slot: 'house',
    price: 30,
    level: 2,
    at: { x: 30, y: 40 },
    size: 0.75,
  },
  { id: 'lamp', emoji: '🪔', slot: 'house', price: 20, level: 3, at: { x: 78, y: 70 }, size: 0.7 },
  { id: 'books', emoji: '📚', slot: 'house', price: 35, level: 3, at: { x: 70, y: 42 }, size: 0.6 },
  {
    id: 'plant',
    emoji: '🪴',
    slot: 'house',
    price: 25,
    level: 4,
    at: { x: 86, y: 74 },
    size: 0.85,
  },
  // the garden on the home island
  {
    id: 'sunflower',
    emoji: '🌻',
    slot: 'garden',
    price: 15,
    level: 1,
    at: { x: 14, y: 70 },
    size: 0.6,
  },
  { id: 'tree', emoji: '🌳', slot: 'garden', price: 25, level: 1, at: { x: 84, y: 52 }, size: 1.7 },
  { id: 'kite', emoji: '🪁', slot: 'garden', price: 25, level: 2, at: { x: 70, y: 16 }, size: 0.6 },
  {
    id: 'umbrella',
    emoji: '⛱️',
    slot: 'garden',
    price: 30,
    level: 2,
    at: { x: 30, y: 82 },
    size: 1.1,
  },
  {
    id: 'canoe',
    emoji: '🛶',
    slot: 'garden',
    price: 45,
    level: 3,
    at: { x: 90, y: 86 },
    size: 1.2,
  },
  {
    id: 'slide',
    emoji: '🛝',
    slot: 'garden',
    price: 50,
    level: 4,
    at: { x: 62, y: 78 },
    size: 1.3,
  },
  {
    id: 'fountain',
    emoji: '⛲',
    slot: 'garden',
    price: 70,
    level: 5,
    at: { x: 46, y: 86 },
    size: 1.3,
  },
  {
    id: 'carousel',
    emoji: '🎠',
    slot: 'garden',
    price: 90,
    level: 6,
    at: { x: 12, y: 46 },
    size: 1.6,
  },
];

export const itemById = (id: string) => SHOP.find((i) => i.id === id);
export const isWearSlot = (slot: ItemSlot): slot is WearSlot =>
  (WEAR_SLOTS as readonly string[]).includes(slot);

// ---------- bosses ----------

/** A friendly troll made of numbers at the end of each island (DESIGN §4, GAMIFICATION §3). */
export const BOSS = {
  /** Pieces to knock off; each right answer knocks one off. */
  pieces: 6,
  /** Extra problems before the troll "retreats" (it comes back later). */
  spare: 4,
} as const;

// ---------- family goal ----------

export interface FamilyBuild {
  id: 'lighthouse' | 'ship' | 'castle';
  emoji: string;
  pieces: number;
}

export const FAMILY_BUILDS: readonly FamilyBuild[] = [
  { id: 'lighthouse', emoji: '🗼', pieces: 8 },
  { id: 'ship', emoji: '🚢', pieces: 10 },
  { id: 'castle', emoji: '🏰', pieces: 12 },
];
