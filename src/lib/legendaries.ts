/*
  Legendary treasures ("легендарки"): rare, from limited collections that run for a season only.
  Two ways to get one, and both are about effort, never about beating classmates:
  - homework finished within 2 days of being set (before the deadline);
  - a class lesson the teacher marks as "super": a random drop, and then everyone in the group gets one.
*/

/** Homework done within this many hours of being set earns a legendary. */
export const FAST_HOMEWORK_HOURS = 48;
/** Chance that a "super" lesson drops a legendary for the whole group. */
export const LESSON_LEGENDARY_CHANCE = 0.5;

export type LegendaryCollection = {
  id: string;
  name: string;
  en: string;
  /** "YYYY-MM-DD", inclusive. */
  from: string;
  until: string;
  items: readonly LegendaryItem[];
};

export type LegendaryItem = {
  id: string;
  en: string;
  name: string;
  pixels: readonly string[];
};

export const COLLECTIONS: LegendaryCollection[] = [
  {
    id: "winter-2026",
    name: "Зимові легенди",
    en: "Winter Legends",
    from: "2026-11-15",
    until: "2027-02-28",
    items: [
      {
        id: "frost-crown",
        en: "Frost Crown",
        name: "Крижана корона",
        pixels: [
          "..........",
          "k...kk...k",
          "kk.kcck.kk",
          "kckkcckkck",
          "kcccccccck",
          "kcwccCccwk",
          "kcccccccck",
          "kCCCCCCCCk",
          "kkkkkkkkkk",
          "..........",
        ],
      },
      {
        id: "phoenix-feather",
        en: "Phoenix Feather",
        name: "Перо фенікса",
        pixels: [
          "......kk..",
          ".....kook.",
          "....koyok.",
          "...koyrok.",
          "..koyrok..",
          ".koyrok...",
          ".kyrok....",
          "kNkk......",
          "Nk........",
          "..........",
        ],
      },
      {
        id: "dragon-egg",
        en: "Dragon Egg",
        name: "Яйце дракона",
        pixels: [
          "...kkkk...",
          "..kvvvvk..",
          ".kvwvvVvk.",
          ".kvvVvvvk.",
          "kvvvvvVvvk",
          "kvVvvvvvVk",
          "kvvvVvvvvk",
          "kVvvvvvVVk",
          ".kVVVVVVk.",
          "..kkkkkk..",
        ],
      },
      {
        id: "snow-globe",
        en: "Snow Globe",
        name: "Сніжна куля",
        pixels: [
          "..kkkkkk..",
          ".kcwccwck.",
          "kcccwcccck",
          "kcwccgccck",
          "kccggggcck",
          "kcgggggwck",
          ".kkkkkkkk.",
          "..knnnnk..",
          ".knnnnnnk.",
          ".kkkkkkkk.",
        ],
      },
      {
        id: "star-wand",
        en: "Star Wand",
        name: "Зоряна паличка",
        pixels: [
          "......kk..",
          ".....kyyk.",
          "....kyyyyk",
          ".....kyyk.",
          "....kNkk..",
          "...kNk....",
          "..kNk.....",
          ".kNk......",
          "kNk.......",
          "kk........",
        ],
      },
      {
        id: "aurora-orb",
        en: "Aurora Orb",
        name: "Куля полярного сяйва",
        pixels: [
          "...kkkk...",
          "..kebcck..",
          ".kebbcvck.",
          "kecbbcvvck",
          "kecbccvvpk",
          "kcbbcvvppk",
          "kbbcvvpppk",
          ".kbcvvppk.",
          "..kcvppk..",
          "...kkkk...",
        ],
      },
      {
        id: "golden-snowflake",
        en: "Golden Snowflake",
        name: "Золота сніжинка",
        pixels: [
          "....y.....",
          ".y..y..y..",
          "..y.y.y...",
          "...yYy....",
          "yyyYYYyyy.",
          "...yYy....",
          "..y.y.y...",
          ".y..y..y..",
          "....y.....",
          "..........",
        ],
      },
      {
        id: "snowy-owl",
        en: "Snowy Owl",
        name: "Снігова сова",
        pixels: [
          ".kk....kk.",
          "kwwkkkkwwk",
          "kwwwwwwwwk",
          "kwkywwykwk",
          "kwwwoowwwk",
          "kwswwwwswk",
          "kwwswwswwk",
          ".kwwwwwwk.",
          "..kokkok..",
          "..........",
        ],
      },
    ],
  },
];

const todayIso = () => new Date().toISOString().slice(0, 10);

/** The collection that can drop today; outside every season nothing drops. */
export const activeCollection = (day = todayIso()) =>
  COLLECTIONS.find(
    (collection) => collection.from <= day && day <= collection.until,
  );

export const findLegendary = (id: string) => {
  for (const collection of COLLECTIONS) {
    const item = collection.items.find((candidate) => candidate.id === id);
    if (item) return { item, collection };
  }
  return undefined;
};

/** A random legendary from the active collection that the child doesn't have yet. */
export const pickLegendary = (owned: string[]) => {
  const pool =
    activeCollection()?.items.filter((item) => !owned.includes(item.id)) ?? [];
  return pool[Math.floor(Math.random() * pool.length)];
};

/** Hours between setting the homework and finishing it, and whether it still counts as on time. */
export const isFastHomework = (
  createdAt: string,
  finishedAt: string,
  dueDate: string | null,
) => {
  const hours =
    (new Date(finishedAt).getTime() - new Date(createdAt).getTime()) /
    3_600_000;
  const beforeDeadline = !dueDate || finishedAt.slice(0, 10) <= dueDate;
  return hours <= FAST_HOMEWORK_HOURS && beforeDeadline;
};

/** Until when a homework can still earn a legendary, as a Date. */
export const fastHomeworkUntil = (
  createdAt: string,
  dueDate: string | null,
) => {
  const fast = new Date(
    new Date(createdAt).getTime() + FAST_HOMEWORK_HOURS * 3_600_000,
  );
  if (!dueDate) return fast;
  const due = new Date(`${dueDate}T23:59:59`);
  return due < fast ? due : fast;
};

/** True while this homework can still earn a legendary: within 2 days, before the deadline, in a season. */
export const canStillEarnLegendary = (
  createdAt: string,
  dueDate: string | null,
) =>
  Boolean(activeCollection()) &&
  Date.now() <= fastHomeworkUntil(createdAt, dueDate).getTime();
