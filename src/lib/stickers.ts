/*
  Treasures ("скарби"): our own 10×10 pixel collectibles, one for each finished lesson or homework.
  Each row is a string; every letter is a color from PIXEL_COLORS, "." is empty.
*/

export const PIXEL_COLORS: Record<string, string> = {
  k: "#241b33",
  w: "#ffffff",
  y: "#facc15",
  Y: "#ca8a04",
  r: "#ef4444",
  R: "#b91c1c",
  o: "#fb923c",
  g: "#84cc16",
  G: "#4d7c0f",
  l: "#c6ec7a",
  b: "#60a5fa",
  B: "#1d4ed8",
  c: "#67e8f9",
  C: "#0891b2",
  p: "#f9a8d4",
  P: "#db2777",
  n: "#b7793f",
  N: "#7c4a1e",
  e: "#34d399",
  E: "#047857",
  v: "#a78bfa",
  V: "#6d28d9",
  s: "#a8a29e",
  m: "#fde68a",
};

/** Album order: blocky adventure items, drawn by us pixel by pixel. `en` is what children see and hear first. */
export const STICKERS = [
  {
    id: "emerald",
    en: "Lucky Emerald",
    name: "Смарагд",
    pixels: [
      "...kkkk...",
      "..kweEEk..",
      ".kweeeEEk.",
      ".keeeeEEk.",
      ".keeeeEEk.",
      ".keeeeEEk.",
      ".keeeEEEk.",
      "..keeEEk..",
      "...kkkk...",
      "..........",
    ],
  },
  {
    id: "gem",
    en: "Shiny Diamond",
    name: "Діамант",
    pixels: [
      "..........",
      "..kkkkkk..",
      ".kwccccCk.",
      "kwccccccCk",
      "kccccccCCk",
      ".kccccCCk.",
      "..kcccCk..",
      "...kcCk...",
      "....kk....",
      "..........",
    ],
  },
  {
    id: "gold",
    en: "Golden Bar",
    name: "Злиток",
    pixels: [
      "..........",
      "..........",
      "..........",
      "...kkkkkk.",
      "..kwyyyyYk",
      ".kyyyyyYYk",
      "kyyyyyYYk.",
      "kYYYYYYk..",
      "kkkkkkk...",
      "..........",
    ],
  },
  {
    id: "book",
    en: "Spell Book",
    name: "Книга",
    pixels: [
      "..........",
      ".kkkkkkkk.",
      "kNnnnnnnwk",
      "kNnyynnnwk",
      "kNnnnnnnwk",
      "kNnyyyynwk",
      "kNnnnnnnwk",
      "kNnnnnnnwk",
      ".kkkkkkkk.",
      "..........",
    ],
  },
  {
    id: "potion-red",
    en: "Power Potion",
    name: "Зілля сили",
    pixels: [
      "...kkkk...",
      "...knnk...",
      "...kwwk...",
      ".kkwwwwkk.",
      "kwrrrrrrsk",
      "kwrwrrrrRk",
      "krrrrrrrRk",
      "krrrrrrRRk",
      ".kRRRRRRk.",
      "..kkkkkk..",
    ],
  },
  {
    id: "potion-blue",
    en: "Speed Potion",
    name: "Зілля швидкості",
    pixels: [
      "...kkkk...",
      "...knnk...",
      "...kwwk...",
      ".kkwwwwkk.",
      "kwbbbbbbsk",
      "kwbwbbbbBk",
      "kbbbbbbbBk",
      "kbbbbbbBBk",
      ".kBBBBBBk.",
      "..kkkkkk..",
    ],
  },
  {
    id: "potion-violet",
    en: "Magic Potion",
    name: "Чарівне зілля",
    pixels: [
      "...kkkk...",
      "...knnk...",
      "...kwwk...",
      ".kkwwwwkk.",
      "kwvvvvvvsk",
      "kwvwvvvvVk",
      "kvvvvvvvVk",
      "kvvvvvvVVk",
      ".kVVVVVVk.",
      "..kkkkkk..",
    ],
  },
  {
    id: "apple",
    en: "Crunchy Apple",
    name: "Яблуко",
    pixels: [
      ".....kgg..",
      "....kNg...",
      ".kkkkNkkk.",
      "krrrrrrrRk",
      "krwrrrrrRk",
      "krrrrrrrRk",
      "krrrrrrrRk",
      ".krrrrrRk.",
      "..kkkkkk..",
      "..........",
    ],
  },
  {
    id: "golden-apple",
    en: "Golden Apple",
    name: "Золоте яблуко",
    pixels: [
      ".....kgg..",
      "....kNg...",
      ".kkkkNkkk.",
      "kyyyyyyyYk",
      "kywyyyyyYk",
      "kyyyyyyyYk",
      "kyyyyyyyYk",
      ".kyyyyyYk.",
      "..kkkkkk..",
      "..........",
    ],
  },
  {
    id: "pickaxe",
    en: "Mighty Pickaxe",
    name: "Кайло",
    pixels: [
      ".kkkkkkkk.",
      "kcccccccck",
      "kck.kk.kck",
      ".k..kNk.k.",
      "....kNk...",
      "....kNk...",
      "....kNk...",
      "....kNk...",
      "....kNk...",
      "....kkk...",
    ],
  },
  {
    id: "torch",
    en: "Brave Torch",
    name: "Факел",
    pixels: [
      "....kk....",
      "...koyk...",
      "...kyyk...",
      "...kook...",
      "...kNnk...",
      "...kNnk...",
      "...kNnk...",
      "...kNnk...",
      "...kNnk...",
      "...kkkk...",
    ],
  },
  {
    id: "compass",
    en: "Explorer Compass",
    name: "Компас",
    pixels: [
      "..kkkkkk..",
      ".kssssssk.",
      "kswwwwwwsk",
      "kswwwrwwsk",
      "kswwrrwwsk",
      "kswwkkwwsk",
      "kswwbwwwsk",
      "kswwwwwwsk",
      ".kssssssk.",
      "..kkkkkk..",
    ],
  },
  {
    id: "map",
    en: "Treasure Map",
    name: "Мапа скарбів",
    pixels: [
      "..........",
      "kkkkkkkkkk",
      "kmmmmmmmmk",
      "kmggmmbbmk",
      "kmgggmbbmk",
      "kmmgmmmrmk",
      "kmmbbmrmrk",
      "kmmmmmmmmk",
      "kkkkkkkkkk",
      "..........",
    ],
  },
  {
    id: "key",
    en: "Secret Key",
    name: "Ключик",
    pixels: [
      "..........",
      ".kkkk.....",
      "kyyyyk....",
      "kykkykkkkk",
      "kyyyyyyyyk",
      ".kkkkkykyk",
      "......k.k.",
      "..........",
      "..........",
      "..........",
    ],
  },
  {
    id: "cake",
    en: "Party Cake",
    name: "Тортик",
    pixels: [
      "....oo....",
      "....kk....",
      "....kk....",
      "kkkkkkkkkk",
      "kwwpwwwpwk",
      "kppwpppwpk",
      "knnnnnnnnk",
      "kppppppppk",
      "knnnnnnnnk",
      "kkkkkkkkkk",
    ],
  },
  {
    id: "chest",
    en: "Treasure Chest",
    name: "Скриня",
    pixels: [
      "..........",
      ".kkkkkkkk.",
      "kNnnnnnnNk",
      "knnnnnnnnk",
      "kkkkyykkkk",
      "knnnyynnnk",
      "knnnkknnnk",
      "knnnnnnnnk",
      "kNNNNNNNNk",
      "kkkkkkkkkk",
    ],
  },
] as const;

export type Sticker = (typeof STICKERS)[number];
export type StickerId = Sticker["id"];

/** What children call the collection. */
export const TREASURE_ALBUM = "Мої скарби";

/** Saves from the first sticker set use ids that no longer exist; they show as an emerald. */
export const findSticker = (id: string): Sticker | undefined =>
  id
    ? (STICKERS.find((sticker) => sticker.id === id) ?? STICKERS[0])
    : undefined;

/** The next treasure the child doesn't have yet; repeats once the album is full. */
export const nextSticker = (owned: string[]) =>
  STICKERS.find((sticker) => !owned.includes(sticker.id)) ??
  STICKERS[owned.length % STICKERS.length] ??
  STICKERS[0];

/** Shared goal of the whole group: games finished together. */
export const GROUP_GAMES_GOAL = 20;

/** Personal level: one up for every few finished tasks. No rankings, only your own growth. */
export const TASKS_PER_LEVEL = 3;
export const levelFor = (finished: number) => ({
  level: Math.floor(finished / TASKS_PER_LEVEL) + 1,
  progress: finished % TASKS_PER_LEVEL,
});

/** The line children hear when they get a treasure: "You are the Lucky Emerald today!" */
export const treasurePraise = (sticker: Sticker) => ({
  en: `You are the ${sticker.en} today!`,
  uk: `Сьогодні ти — ${sticker.name}!`,
});

/** Treasure ids a child owns, with saves from the first sticker set mapped onto today's treasures. */
export const ownedTreasureIds = (completions: { stickerId: string }[]) =>
  new Set(
    completions.flatMap(
      (completion) => findSticker(completion.stickerId)?.id ?? [],
    ),
  );

/** A treasure is earned only when at least this share of answers was right on the first try. */
export const TREASURE_PASS_SHARE = 0.6;

export const scoreOf = (results: { correct: number; total: number }[]) => {
  const correct = results.reduce((sum, result) => sum + result.correct, 0);
  const total = results.reduce((sum, result) => sum + result.total, 0);
  return { correct, total, needed: Math.ceil(total * TREASURE_PASS_SHARE) };
};

export const earnsTreasure = (
  results: { correct: number; total: number }[],
) => {
  // Flashcards are self-check (0 of 0), so a set of only flashcards passes once it's done.
  const { correct, needed } = scoreOf(results);
  return results.length > 0 && correct >= needed;
};

/** A finished task without a treasure was a try: the island stays open until the child does better. */
export const isPassed = (completion: { stickerId: string }) =>
  completion.stickerId !== "";
