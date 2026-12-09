import type { Lesson, LessonCompletion, WordPractice } from "./teacher-store";

export type LessonWord = { term: string; translation: string };

/** Lesson words are stored as "term — translation" lines. */
export const parseLessonWords = (lesson: Pick<Lesson, "words">): LessonWord[] =>
  lesson.words
    .map((line) => {
      const [term = "", ...rest] = line.split("—");
      return { term: term.trim(), translation: rest.join("—").trim() };
    })
    .filter((item) => item.term);

/** 🌱 still learning → ⭐ knows it → 💎 knows it well. */
export type WordLevel = "learning" | "know" | "master";

export type WordProgress = LessonWord & {
  seen: number;
  wrong: number;
  level: WordLevel;
  lastSeen: string;
};

const MASTER_AFTER = 2;

type WordEvent = {
  finishedAt: string;
  words: LessonWord[];
  mistakes: Set<string>;
};

const eventsFrom = (
  lessons: Lesson[],
  completions: LessonCompletion[],
  practices: WordPractice[],
): WordEvent[] => {
  const fromTasks = completions.flatMap((completion) => {
    const lesson = lessons.find((item) => item.id === completion.lessonId);
    if (!lesson) return [];
    const mistakes = new Set(
      completion.results.flatMap((result) => result.mistakes),
    );
    return [
      {
        finishedAt: completion.finishedAt,
        words: parseLessonWords(lesson),
        mistakes,
      },
    ];
  });
  const fromPractice = practices.map((practice) => ({
    finishedAt: practice.finishedAt,
    words: practice.words.map((term) => ({
      term,
      translation: practice.translations?.[term] ?? "",
    })),
    mistakes: new Set(practice.mistakes),
  }));
  return [...fromTasks, ...fromPractice].toSorted((a, b) =>
    a.finishedAt.localeCompare(b.finishedAt),
  );
};

/**
 * Word progress from one child's finished tasks and practice: a word is "seen" once per task that had it.
 * A mistake in the latest round puts it back to learning; two clean rounds in a row make it master.
 */
export const wordProgressFor = (
  lessons: Lesson[],
  completions: LessonCompletion[],
  practices: WordPractice[] = [],
): WordProgress[] => {
  const byTerm = new Map<string, WordProgress & { cleanStreak: number }>();

  eventsFrom(lessons, completions, practices).forEach((event) => {
    event.words.forEach((word) => {
      const key = word.term.toLowerCase();
      const current = byTerm.get(key) ?? {
        ...word,
        seen: 0,
        wrong: 0,
        level: "learning",
        lastSeen: "",
        cleanStreak: 0,
      };
      const missed = event.mistakes.has(word.term);
      const cleanStreak = missed ? 0 : current.cleanStreak + 1;
      byTerm.set(key, {
        ...current,
        translation: current.translation || word.translation,
        seen: current.seen + 1,
        wrong: current.wrong + (missed ? 1 : 0),
        cleanStreak,
        level:
          cleanStreak === 0
            ? "learning"
            : cleanStreak >= MASTER_AFTER
              ? "master"
              : "know",
        lastSeen: event.finishedAt,
      });
    });
  });

  return [...byTerm.values()].map(
    ({ cleanStreak: _cleanStreak, ...word }) => word,
  );
};
