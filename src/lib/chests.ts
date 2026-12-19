/*
  Weekly chests ("скрині") and sparks ("іскри"): what a child earns for their work.

  One chest per finished week, judged by the week's work: every task's first try (share of right
  answers), the teacher's stars for class lessons, and homework that was due and never done (counts 0).
  A weak week gives nothing; a better week gives a better chest. Even a golden chest holds mostly plain
  gear: gold and better come from upgrading (see gear-upgrades.ts), not straight from a chest.

  A spark comes for great work only: a task done on the first try with at most three mistakes (homework
  can hold many games), or a lesson where the teacher gave all five stars. Sparks pay for upgrades.

  Everything is worked out from the child's id and their work, so it is the same on every device,
  differs between classmates, and nothing extra needs to be stored.
*/

import { GEAR_MATERIALS, GEAR_SLOTS, type GearItemId, type GearMaterial } from "./gear-cards";
import { MAX_STARS, type SkillStars } from "./skills";
import { localDay } from "./student-stats";
import type { GameResult, Lesson, LessonFeedback, Student, TeacherState } from "./teacher-store";

export const CHEST_TIERS = ["wood", "iron", "gold", "diamond"] as const;
export type ChestTier = (typeof CHEST_TIERS)[number];

export const CHEST_TITLES: Record<ChestTier, string> = {
  wood: "Дерев’яна скриня",
  iron: "Залізна скриня",
  gold: "Золота скриня",
  diamond: "Діамантова скриня",
};

/** Which material each tier's chest is drawn in. */
export const CHEST_LOOK: Record<ChestTier, GearMaterial> = {
  wood: "leather",
  iron: "iron",
  gold: "gold",
  diamond: "diamond",
};

type TierRule = {
  /** The lowest week score (0–1) that gives this chest. */
  from: number;
  cards: [min: number, max: number];
  /** How often each material drops. */
  weights: Record<GearMaterial, number>;
};

/** Weekly chests; the diamond chest is kept for beating a boss. */
const WEEKLY_TIERS: Record<Exclude<ChestTier, "diamond">, TierRule> = {
  wood: {
    from: 0.55,
    cards: [1, 2],
    weights: { leather: 60, iron: 35, bronze: 5, gold: 0, emerald: 0, diamond: 0 },
  },
  iron: {
    from: 0.7,
    cards: [2, 2],
    weights: { leather: 35, iron: 40, bronze: 20, gold: 5, emerald: 0, diamond: 0 },
  },
  gold: {
    from: 0.85,
    cards: [2, 3],
    weights: { leather: 20, iron: 35, bronze: 28, gold: 13, emerald: 4, diamond: 0 },
  },
};

const WEEKLY_ORDER = ["gold", "iron", "wood"] as const;
const DAYS_IN_WEEK = 7;

export type WeekChest = {
  /** "week:YYYY-MM-DD", the week's Monday. */
  key: string;
  weekStart: string;
  /** The week's work, 0–1. */
  score: number;
  /** null: a weak week, no chest this time. */
  tier: Exclude<ChestTier, "diamond"> | null;
  cards: GearItemId[];
  /** A chest the teacher gave to show how chests work, not earned by work. */
  isTest?: boolean;
};

const TEST_CHEST_TIER = "gold";

/** A piece of work: 0 is all wrong (or not done), 1 is perfect. */
type WorkMark = { day: string; score: number; earnsSpark: boolean };

/** A task's first try still earns a spark with this many wrong answers across all its games. */
const SPARK_MAX_MISTAKES = 3;

type ChildTask = {
  studentId: string;
  lessonId: string;
  results: GameResult[];
  finishedAt: string;
};

export type ChestInputs = {
  studentId: string;
  joinedAt: string;
  completions: ChildTask[];
  feedback: LessonFeedback[];
  /** The child's group's lessons and homework. */
  lessons: Lesson[];
  now: Date;
};

/** The child's own work and their group's lessons, ready for the week and spark counts. */
export const chestInputsFor = (
  state: Pick<TeacherState, "completions" | "feedback" | "lessons">,
  student: Pick<Student, "id" | "groupId" | "joinedAt">,
  now: Date,
): ChestInputs => ({
  studentId: student.id,
  joinedAt: student.joinedAt,
  completions: state.completions.filter((completion) => completion.studentId === student.id),
  feedback: state.feedback.filter((item) => item.groupId === student.groupId),
  lessons: state.lessons.filter((lesson) => lesson.groupId === student.groupId),
  now,
});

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

const pickByWeight = (weights: Record<GearMaterial, number>, roll: number) => {
  const total = GEAR_MATERIALS.reduce((sum, material) => sum + weights[material], 0);
  let left = roll * total;

  for (const material of GEAR_MATERIALS) {
    left -= weights[material];
    if (left < 0) return material;
  }

  return GEAR_MATERIALS[0];
};

/** The Monday of the day's week, "YYYY-MM-DD". */
export const weekStartOf = (day: string) => {
  const date = new Date(`${day}T12:00:00`);
  const sinceMonday = (date.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
  date.setDate(date.getDate() - sinceMonday);
  return localDay(date);
};

const answersOf = (results: GameResult[]) => ({
  total: results.reduce((sum, result) => sum + result.total, 0),
  correct: results.reduce((sum, result) => sum + result.correct, 0),
});

/** Class lessons the child missed, with the teacher's reason. */
export const absencesOf = (studentId: string, feedback: LessonFeedback[]) =>
  new Map(
    feedback.flatMap((item) => {
      const absence = item.studentNotes?.find((note) => note.studentId === studentId)?.absence;
      return absence ? [[item.lessonId, absence] as const] : [];
    }),
  );

/**
 * The first try of every task: playing it again can't make the week better. Tasks without answers
 * (only watching) don't count, and skipping class gives no catch-up points.
 */
const taskMarks = ({ studentId, completions, feedback }: ChestInputs): WorkMark[] => {
  const firstTries = new Map<string, ChildTask>();
  const absences = absencesOf(studentId, feedback);

  completions
    .filter((completion) => completion.studentId === studentId)
    .filter((completion) => absences.get(completion.lessonId) !== "unexcused")
    .toSorted((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    .forEach((completion) => {
      if (!firstTries.has(completion.lessonId)) firstTries.set(completion.lessonId, completion);
    });

  return [...firstTries.values()].flatMap((completion) => {
    const { total, correct } = answersOf(completion.results);
    if (total === 0) return [];

    return [
      {
        day: localDay(new Date(completion.finishedAt)),
        score: correct / total,
        earnsSpark: total - correct <= SPARK_MAX_MISTAKES,
      },
    ];
  });
};

/** Homework that was due after the child joined and never started counts as 0. */
const missedHomeworkMarks = ({ studentId, completions, lessons, joinedAt, now }: ChestInputs): WorkMark[] => {
  const today = localDay(now);
  const joined = localDay(new Date(joinedAt));
  const started = new Set(
    completions.filter((completion) => completion.studentId === studentId).map((completion) => completion.lessonId),
  );

  return lessons.flatMap((lesson) => {
    const due = lesson.dueDate;
    const isMissed = lesson.kind === "homework" && due && due < today && due >= joined && !started.has(lesson.id);
    return isMissed ? [{ day: due, score: 0, earnsSpark: false }] : [];
  });
};

const starValues = (stars: SkillStars) => Object.values(stars).filter((value) => value !== undefined);

/**
 * Class lessons: the teacher's stars, 1 star is 0 and 5 stars is 1. Missing class without a good reason
 * counts as 0; with a good reason the lesson doesn't count at all.
 */
const lessonMarks = ({ studentId, feedback, lessons }: ChestInputs): WorkMark[] =>
  feedback.flatMap((item) => {
    const note = item.studentNotes?.find((candidate) => candidate.studentId === studentId);
    const day = lessons.find((lesson) => lesson.id === item.lessonId)?.date ?? localDay(new Date(item.createdAt));
    if (note?.absence === "unexcused") return [{ day, score: 0, earnsSpark: false }];

    const stars = starValues(note?.scores ?? {});
    if (stars.length === 0) return [];

    const average = stars.reduce((sum, value) => sum + value, 0) / stars.length;
    return [
      {
        day,
        score: (average - 1) / (MAX_STARS - 1),
        earnsSpark: stars.every((value) => value === MAX_STARS),
      },
    ];
  });

const allMarks = (inputs: ChestInputs) => [
  ...taskMarks(inputs),
  ...missedHomeworkMarks(inputs),
  ...lessonMarks(inputs),
];

/** The weekly chest a week with this score gives, or null for a weak week. */
export const weeklyTierFor = (score: number) => WEEKLY_ORDER.find((tier) => score >= WEEKLY_TIERS[tier].from) ?? null;

const fillChest = (studentId: string, key: string, tier: Exclude<ChestTier, "diamond">) => {
  const random = randomFrom(hashText(`${studentId}:${key}`));
  const [min, max] = WEEKLY_TIERS[tier].cards;
  const count = min + Math.floor(random() * (max - min + 1));

  return Array.from({ length: count }, () => {
    const slot = GEAR_SLOTS[Math.floor(random() * GEAR_SLOTS.length)] ?? "helmet";
    return `${slot}-${pickByWeight(WEEKLY_TIERS[tier].weights, random())}` as const;
  });
};

/** Every finished week the child did any work in, oldest first, with its chest or none. */
export const weekChestsFor = (inputs: ChestInputs): WeekChest[] => {
  const thisWeek = weekStartOf(localDay(inputs.now));
  const byWeek = new Map<string, number[]>();

  allMarks(inputs).forEach((mark) => {
    const week = weekStartOf(mark.day);
    if (week < thisWeek) byWeek.set(week, [...(byWeek.get(week) ?? []), mark.score]);
  });

  return [...byWeek.entries()]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, scores]) => {
      const key = `week:${weekStart}`;
      const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;
      const tier = weeklyTierFor(score);
      return { key, weekStart, score, tier, cards: tier ? fillChest(inputs.studentId, key, tier) : [] };
    });
};

/** The teacher's test chests ("test:<time>"), each a golden chest with its own cards. */
export const testChestsFor = (studentId: string, keys: string[], now: Date): WeekChest[] =>
  keys.map((key) => ({
    key,
    weekStart: weekStartOf(localDay(now)),
    score: 1,
    tier: TEST_CHEST_TIER,
    cards: fillChest(studentId, key, TEST_CHEST_TIER),
    isTest: true,
  }));

/** How the current week is going, for "this week" hints; null before any work. */
export const thisWeekScore = (inputs: ChestInputs) => {
  const thisWeek = weekStartOf(localDay(inputs.now));
  const scores = allMarks(inputs)
    .filter((mark) => weekStartOf(mark.day) === thisWeek)
    .map((mark) => mark.score);
  return scores.length > 0 ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null;
};

/** Sparks earned so far: one per perfect task or perfect lesson. */
export const sparksEarned = (inputs: ChestInputs) => allMarks(inputs).filter((mark) => mark.earnsSpark).length;

/** How many cards of each item the chests gave. */
export const countCards = (weeks: WeekChest[]) => {
  const counts = new Map<GearItemId, number>();

  for (const card of weeks.flatMap((week) => week.cards)) {
    counts.set(card, (counts.get(card) ?? 0) + 1);
  }

  return counts;
};
