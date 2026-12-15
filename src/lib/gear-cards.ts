/*
  Gear cards ("картки спорядження"): after every passed lesson a child gets 2–3 cards with blocky armour
  and tools for Kubik. The drop is worked out from the child's id and the lesson's id, so it is the same
  on every visit and differs between children, and nothing extra needs to be stored.
*/

import { isPassed } from "./stickers";

export const GEAR_SLOTS = ["helmet", "chest", "legs", "boots", "pickaxe", "sword"] as const;
export type GearSlot = (typeof GEAR_SLOTS)[number];

export const GEAR_MATERIALS = ["leather", "iron", "bronze", "gold", "emerald", "diamond"] as const;
export type GearMaterial = (typeof GEAR_MATERIALS)[number];

export type GearItemId = `${GearSlot}-${GearMaterial}`;

export type GearItem = {
  id: GearItemId;
  slot: GearSlot;
  material: GearMaterial;
  en: string;
  name: string;
};

type SlotInfo = { en: string; name: string; gender: "m" | "f" | "pl" };

export const SLOT_INFO: Record<GearSlot, SlotInfo> = {
  helmet: { en: "Helmet", name: "шолом", gender: "m" },
  chest: { en: "Chestplate", name: "нагрудник", gender: "m" },
  legs: { en: "Leggings", name: "штани", gender: "pl" },
  boots: { en: "Boots", name: "чоботи", gender: "pl" },
  pickaxe: { en: "Pickaxe", name: "кірка", gender: "f" },
  sword: { en: "Sword", name: "меч", gender: "m" },
};

type MaterialInfo = {
  en: string;
  /** Adjective forms: masculine, feminine, plural. */
  adjective: Record<SlotInfo["gender"], string>;
  name: string;
  /** How often it drops, relative to the other materials. */
  weight: number;
  /** Rare materials shine on Kubik. */
  isShiny: boolean;
  /** Pixel colours: highlight, base, shadow. */
  shades: [string, string, string];
};

export const MATERIAL_INFO: Record<GearMaterial, MaterialInfo> = {
  leather: {
    en: "Leather",
    name: "Шкіра",
    adjective: { m: "Шкіряний", f: "Шкіряна", pl: "Шкіряні" },
    weight: 30,
    isShiny: false,
    shades: ["#d6a06a", "#b7793f", "#7c4a1e"],
  },
  iron: {
    en: "Iron",
    name: "Залізо",
    adjective: { m: "Залізний", f: "Залізна", pl: "Залізні" },
    weight: 25,
    isShiny: false,
    shades: ["#f5f5f4", "#c9c5c1", "#8a847e"],
  },
  bronze: {
    en: "Bronze",
    name: "Бронза",
    adjective: { m: "Бронзовий", f: "Бронзова", pl: "Бронзові" },
    weight: 20,
    isShiny: false,
    shades: ["#f0b27a", "#cd7f32", "#8a4b17"],
  },
  gold: {
    en: "Golden",
    name: "Золото",
    adjective: { m: "Золотий", f: "Золота", pl: "Золоті" },
    weight: 12,
    isShiny: true,
    shades: ["#fef08a", "#facc15", "#ca8a04"],
  },
  emerald: {
    en: "Emerald",
    name: "Смарагд",
    adjective: { m: "Смарагдовий", f: "Смарагдова", pl: "Смарагдові" },
    weight: 8,
    isShiny: true,
    shades: ["#a7f3d0", "#34d399", "#047857"],
  },
  diamond: {
    en: "Diamond",
    name: "Діамант",
    adjective: { m: "Діамантовий", f: "Діамантова", pl: "Діамантові" },
    weight: 5,
    isShiny: true,
    shades: ["#cffafe", "#67e8f9", "#0891b2"],
  },
};

export const GEAR_ITEMS: GearItem[] = GEAR_SLOTS.flatMap((slot) =>
  GEAR_MATERIALS.map((material) => ({
    id: `${slot}-${material}` as const,
    slot,
    material,
    en: `${MATERIAL_INFO[material].en} ${SLOT_INFO[slot].en}`,
    name: `${MATERIAL_INFO[material].adjective[SLOT_INFO[slot].gender]} ${SLOT_INFO[slot].name}`,
  })),
);

export const findGearItem = (id: string) => GEAR_ITEMS.find((item) => item.id === id);

/*
  10×10 pixel shapes. 1/2/3 are the material's highlight, base and shadow,
  h/H the wooden handle, k the outline.
*/
const SHAPES: Record<GearSlot, string[]> = {
  helmet: [
    "..........",
    "..kkkkkk..",
    ".k112222k.",
    "k11222233k",
    "k12222233k",
    "k22kkkk33k",
    "k2k....k3k",
    "k3k....k3k",
    "kkk....kkk",
    "..........",
  ],
  chest: [
    "kkk....kkk",
    "k1k....k3k",
    "k12kkkk23k",
    "k12222233k",
    ".k122233k.",
    ".k122233k.",
    ".k122233k.",
    ".k222333k.",
    ".kkkkkkkk.",
    "..........",
  ],
  legs: [
    "..........",
    ".kkkkkkkk.",
    ".k122233k.",
    ".k122333k.",
    ".k12kk23k.",
    ".k12kk33k.",
    ".k12kk33k.",
    ".k22kk33k.",
    ".kkkkkkkk.",
    "..........",
  ],
  boots: [
    "..........",
    "..........",
    "..........",
    "..kkk..kkk",
    "..k1k..k2k",
    "..k2k..k3k",
    "kkk2kkkk3k",
    "k1222k233k",
    "kkkkkkkkkk",
    "..........",
  ],
  pickaxe: [
    ".kkkkkkkk.",
    "k11222223k",
    "k2kkhHkk3k",
    ".k..hH..k.",
    "....hH....",
    "....hH....",
    "....hH....",
    "....hH....",
    "....hH....",
    "....kk....",
  ],
  sword: [
    "........kk",
    ".......k1k",
    "......k12k",
    ".....k12k.",
    "....k12k..",
    "..kk12k...",
    "..k33k....",
    "..khk3k...",
    ".khk.kk...",
    ".kk.......",
  ],
};

const HANDLE = { h: "#b7793f", H: "#7c4a1e" };
const OUTLINE = "#241b33";

/** The item as a pixel picture with its own palette, ready for PixelSticker. */
export const gearSticker = (item: Pick<GearItem, "slot" | "material">) => {
  const [light, base, shadow] = MATERIAL_INFO[item.material].shades;
  return {
    pixels: SHAPES[item.slot],
    palette: { "1": light, "2": base, "3": shadow, k: OUTLINE, ...HANDLE },
  };
};

const CARDS_PER_LESSON_MIN = 2;
const EXTRA_CARD_CHANCE = 0.5;

/** FNV-1a: the same text always gives the same seed. */
const hashText = (text: string) => {
  let hash = 0x811c9dc5;

  for (const char of text) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
};

/** Mulberry32: a tiny repeatable random generator. */
const randomFrom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

const TOTAL_WEIGHT = GEAR_MATERIALS.reduce((sum, material) => sum + MATERIAL_INFO[material].weight, 0);

const pickMaterial = (roll: number) => {
  let left = roll * TOTAL_WEIGHT;

  for (const material of GEAR_MATERIALS) {
    left -= MATERIAL_INFO[material].weight;
    if (left < 0) return material;
  }

  return GEAR_MATERIALS[0];
};

/** The 2–3 cards this child gets for this lesson. Always the same for the same pair. */
export const cardsForLesson = (studentId: string, lessonId: string): GearItemId[] => {
  const random = randomFrom(hashText(`${studentId}:${lessonId}`));
  const count = CARDS_PER_LESSON_MIN + (random() < EXTRA_CARD_CHANCE ? 1 : 0);

  return Array.from({ length: count }, () => {
    const slot = GEAR_SLOTS[Math.floor(random() * GEAR_SLOTS.length)] ?? "helmet";
    return `${slot}-${pickMaterial(random())}` as const;
  });
};

export type CardDrop = { lessonId: string; cards: GearItemId[] };

/** One drop per passed lesson, oldest first. */
export const cardDropsFor = (studentId: string, passedLessonIds: string[]): CardDrop[] =>
  [...new Set(passedLessonIds)].map((lessonId) => ({
    lessonId,
    cards: cardsForLesson(studentId, lessonId),
  }));

/** How many cards of each item the child has. */
export const countCards = (drops: CardDrop[]) => {
  const counts = new Map<GearItemId, number>();

  for (const card of drops.flatMap((drop) => drop.cards)) {
    counts.set(card, (counts.get(card) ?? 0) + 1);
  }

  return counts;
};

type PassedCheck = { studentId: string; lessonId: string; stickerId: string; finishedAt: string };

/** The child's drops for every lesson they passed, in the order they passed them. */
export const cardDropsForStudent = (studentId: string, completions: PassedCheck[]) =>
  cardDropsFor(
    studentId,
    completions
      .filter((completion) => completion.studentId === studentId && isPassed(completion))
      .toSorted((a, b) => a.finishedAt.localeCompare(b.finishedAt))
      .map((completion) => completion.lessonId),
  );
