import type { LessonCompletion, WordPractice } from "./teacher-store";

/** One play session: a finished task or a word practice. */
export type Session = {
  id: string;
  kind: "task" | "practice";
  lessonId?: string;
  /** A practice answered from the child's device during a lesson. */
  live?: boolean;
  finishedAt: string;
  durationMs?: number;
  correct: number;
  total: number;
  passed: boolean;
  mistakes: string[];
};

export const sessionsOf = (
  completions: LessonCompletion[],
  practices: WordPractice[],
): Session[] =>
  [
    ...completions.map((completion) => ({
      id: completion.id,
      kind: "task" as const,
      lessonId: completion.lessonId,
      finishedAt: completion.finishedAt,
      durationMs: completion.durationMs,
      correct: completion.results.reduce(
        (sum, result) => sum + result.correct,
        0,
      ),
      total: completion.results.reduce((sum, result) => sum + result.total, 0),
      passed: completion.stickerId !== "",
      mistakes: [
        ...new Set(completion.results.flatMap((result) => result.mistakes)),
      ],
    })),
    ...practices.map((practice) => ({
      id: practice.id,
      kind: "practice" as const,
      lessonId: practice.lessonId,
      live: practice.source === "live",
      finishedAt: practice.finishedAt,
      durationMs: practice.durationMs,
      correct: practice.words.length - practice.mistakes.length,
      total: practice.words.length,
      passed: practice.mistakes.length === 0,
      mistakes: practice.mistakes,
    })),
  ].toSorted((a, b) => b.finishedAt.localeCompare(a.finishedAt));

/** Local "YYYY-MM-DD" of a moment, so a game at 23:30 counts for that evening, not the next UTC day. */
export const localDay = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const shiftDays = (date: Date, days: number) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

export const activeDays = (sessions: Session[]) =>
  new Set(sessions.map((session) => localDay(new Date(session.finishedAt))));

/** Days in a row with any play, ending today (or yesterday, so the streak isn't lost before today's game). */
export const currentStreak = (days: Set<string>, today = new Date()) => {
  let cursor = days.has(localDay(today)) ? today : shiftDays(today, -1);
  let streak = 0;
  while (days.has(localDay(cursor))) {
    streak += 1;
    cursor = shiftDays(cursor, -1);
  }
  return streak;
};

export const bestStreak = (days: Set<string>) => {
  const sorted = [...days].toSorted();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  sorted.forEach((day) => {
    const expected = previous
      ? localDay(shiftDays(new Date(`${previous}T12:00:00`), 1))
      : null;
    run = day === expected ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  });
  return best;
};

/** The last `count` days, oldest first, for the activity strip. */
export const lastDays = (count: number, today = new Date()) =>
  Array.from({ length: count }, (_, index) =>
    shiftDays(today, index - count + 1),
  );

export const averageDurationMs = (sessions: Session[]) => {
  const timed = sessions.flatMap((session) =>
    session.durationMs ? [session.durationMs] : [],
  );
  if (timed.length === 0) return null;
  return timed.reduce((sum, value) => sum + value, 0) / timed.length;
};

/** "4 хв", "1 год 5 хв", "менше хвилини". */
export const formatDuration = (ms: number) => {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "менше хвилини";
  if (minutes < 60) return `${minutes} хв`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} год ${rest} хв` : `${hours} год`;
};

/** The teacher's personal notes to one child after class lessons, newest first. */
export const teacherNotesFor = (
  studentId: string,
  feedback: {
    lessonId: string;
    createdAt: string;
    studentNotes?: { studentId: string; text: string }[];
  }[],
  lessons: { id: string; topic: string }[],
) =>
  feedback
    .flatMap((item) => {
      const note = item.studentNotes?.find(
        (entry) => entry.studentId === studentId,
      )?.text;
      if (!note) return [];
      const topic =
        lessons.find((lesson) => lesson.id === item.lessonId)?.topic ?? "Урок";
      return [
        {
          lessonId: item.lessonId,
          topic,
          text: note,
          createdAt: item.createdAt,
        },
      ];
    })
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Grammar topics the child got wrong, most often first: "Present Continuous" → 3 rounds. */
export const grammarWeakSpots = (
  completions: { results: { mistakes: string[] }[] }[],
  knownTopics: string[],
) => {
  const counts = new Map<string, number>();
  completions.forEach((completion) =>
    completion.results.forEach((result) =>
      result.mistakes.forEach((mistake) => {
        if (knownTopics.includes(mistake))
          counts.set(mistake, (counts.get(mistake) ?? 0) + 1);
      }),
    ),
  );
  return [...counts.entries()]
    .map(([topic, count]) => ({ topic, count }))
    .toSorted((a, b) => b.count - a.count);
};
