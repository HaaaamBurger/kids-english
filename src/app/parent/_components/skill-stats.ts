import { GAMES, type GameCategory } from "@/lib/catalog/games";
import { localDay } from "@/lib/student-stats";
import type { Lesson } from "@/lib/teacher-store";
import {
  homeworkStatus,
  SCORE_MAX,
  weekStart,
  type ChildData,
  type ParentNote,
} from "./parent-data";

/*
  «Статистика»: how the child is doing in four skills, from three sources.
    Уроки       — the teacher's stars (1–5) per skill after a class lesson, her comment, and,
                  if she marks it, the topic they studied.
    Домашні     — the games of the homework, each game counting for its skill.
    Контрольні  — the teacher's stars per skill for a test.
  Plus homework done (%) and deadlines missed. «Загальний» shows the average per skill,
  «Детальний» splits it by source and by lesson. Nothing is made up: a skill with no marks
  shows «—», never a zero.
*/

export type Skill = "grammar" | "listening" | "speaking" | "words";

export const SKILLS: [Skill, string][] = [
  ["grammar", "Граматика"],
  ["listening", "Слухання"],
  ["speaking", "Говоріння"],
  ["words", "Слова"],
];

export type SkillMarks = Partial<Record<Skill, number>>;

export type Source = "lessons" | "homework" | "tests";

export const SOURCES: [Source, string][] = [
  ["lessons", "Уроки"],
  ["homework", "Домашні"],
  ["tests", "Контрольні"],
];

/** One lesson or test the teacher marked. */
export type MarkedLesson = {
  lessonId: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** The topic the teacher marked, else the lesson's own topic. */
  topic: string;
  marks: SkillMarks;
  comment: string;
};

/** The teacher's stars on the child's note; the old «Слова» mark (vocabulary) counts for words. */
const marksOf = (note: ParentNote): SkillMarks => {
  const scores = note.scores ?? {};
  const marks: SkillMarks = {};
  const read = (skill: Skill, key: string) => {
    const value = scores[key];
    if (typeof value === "number" && value > 0)
      marks[skill] = Math.min(value, SCORE_MAX);
  };
  read("grammar", "grammar");
  read("listening", "listening");
  read("speaking", "speaking");
  read("words", "words");
  if (marks.words === undefined) read("words", "vocabulary");
  return marks;
};

const hasMarks = (marks: SkillMarks) => Object.keys(marks).length > 0;

/** Which skill a homework game trains. Reading, video and movement games train listening or words. */
const SKILL_OF_CATEGORY: Partial<Record<GameCategory, Skill>> = {
  words: "words",
  sentences: "grammar",
  listening: "listening",
  video: "listening",
};

const average = (values: number[]) =>
  values.length === 0
    ? undefined
    : values.reduce((a, b) => a + b, 0) / values.length;

const averageMarks = (list: SkillMarks[]): SkillMarks =>
  Object.fromEntries(
    SKILLS.flatMap(([skill]) => {
      const value = average(
        list.flatMap((marks) =>
          marks[skill] === undefined ? [] : [marks[skill]],
        ),
      );
      return value === undefined ? [] : [[skill, value]];
    }),
  );

/** The teacher's marked lessons and tests for this child, newest first. */
const markedLessons = (child: ChildData, since: string) => {
  const lessons: MarkedLesson[] = [];
  const tests: MarkedLesson[] = [];
  child.state.feedback
    .filter((item) => item.groupId === child.group.id)
    .forEach((item) => {
      const note: ParentNote | undefined = item.studentNotes?.find(
        (entry) => entry.studentId === child.student.id,
      );
      if (!note) return;
      const lesson = child.state.lessons.find(
        (entry) => entry.id === item.lessonId,
      );
      const marks = marksOf(note);
      if (!hasMarks(marks) && !note.text) return;
      const date = lesson?.date ?? localDay(new Date(item.createdAt));
      if (date < since) return;
      const entry: MarkedLesson = {
        lessonId: item.lessonId,
        date,
        topic: note.topic || lesson?.topic || "Урок",
        marks,
        comment: note.text,
      };
      (note.isTest ? tests : lessons).push(entry);
    });
  const newest = (a: MarkedLesson, b: MarkedLesson) =>
    b.date.localeCompare(a.date);
  return { lessons: lessons.toSorted(newest), tests: tests.toSorted(newest) };
};

/** Each homework game's share of right answers, as stars out of 5, per skill. */
const homeworkMarks = (child: ChildData, since: string): SkillMarks => {
  const homeworkIds = new Set(child.homework.map((lesson) => lesson.id));
  const perSkill = new Map<Skill, number[]>();
  child.state.completions
    .filter(
      (item) =>
        item.studentId === child.student.id &&
        homeworkIds.has(item.lessonId) &&
        localDay(new Date(item.finishedAt)) >= since,
    )
    .flatMap((item) => item.results)
    .forEach((result) => {
      if (result.total <= 0) return;
      const category = GAMES.find(
        (game) => game.id === result.gameId,
      )?.category;
      const skill = category ? SKILL_OF_CATEGORY[category] : undefined;
      if (!skill) return;
      perSkill.set(skill, [
        ...(perSkill.get(skill) ?? []),
        (result.correct / result.total) * SCORE_MAX,
      ]);
    });
  return Object.fromEntries(
    [...perSkill].map(([skill, values]) => [skill, average(values) ?? 0]),
  );
};

/** When the child handed the homework in: the sticker or the photos, whichever came last. */
const handedInAt = (child: ChildData, lesson: Lesson) => {
  const times = [
    ...child.state.completions
      .filter(
        (item) =>
          item.studentId === child.student.id &&
          item.lessonId === lesson.id &&
          item.stickerId !== "",
      )
      .map((item) => item.finishedAt),
    ...child.state.photoSubmissions
      .filter(
        (item) =>
          item.studentId === child.student.id && item.lessonId === lesson.id,
      )
      .map((item) => item.submittedAt),
  ];
  return times.length === 0 ? null : times.toSorted().at(-1)!;
};

export type HomeworkStats = {
  /** Homework whose deadline has come, plus any handed in earlier. */
  counted: number;
  done: number;
  /** null while there is nothing to count yet. */
  percent: number | null;
  /** Handed in after the deadline, or not handed in and the deadline has passed. */
  missed: { lessonId: string; topic: string; dueDate: string; late: boolean }[];
};

const homeworkStats = (
  child: ChildData,
  now: Date,
  since: string,
): HomeworkStats => {
  const today = localDay(now);
  let counted = 0;
  let done = 0;
  const missed: HomeworkStats["missed"] = [];
  child.homework.forEach((lesson) => {
    const { status } = homeworkStatus(child, lesson);
    const handedIn = status === "submitted" || status === "checked";
    const due = lesson.dueDate;
    if (!handedIn && (!due || due >= today)) return; // still has time
    // In the period by its deadline; one without a deadline by when it was handed in.
    const handed = handedIn ? handedInAt(child, lesson) : null;
    const day = due ?? (handed ? localDay(new Date(handed)) : today);
    if (day < since) return;
    counted += 1;
    if (handedIn) done += 1;
    if (!due) return;
    const at = handed;
    if (!handedIn && due < today)
      missed.push({
        lessonId: lesson.id,
        topic: lesson.topic,
        dueDate: due,
        late: false,
      });
    else if (at && localDay(new Date(at)) > due)
      missed.push({
        lessonId: lesson.id,
        topic: lesson.topic,
        dueDate: due,
        late: true,
      });
  });
  return {
    counted,
    done,
    percent: counted === 0 ? null : Math.round((done / counted) * 100),
    missed: missed.toSorted((a, b) => b.dueDate.localeCompare(a.dueDate)),
  };
};

export type SkillStats = {
  lessons: MarkedLesson[];
  tests: MarkedLesson[];
  bySource: Record<Source, SkillMarks>;
  /** The average of the sources that have a mark for the skill. */
  overall: SkillMarks;
  homework: HomeworkStats;
};

export type Period = "week" | "month" | "all";

export const PERIODS: [Period, string][] = [
  ["week", "Тиждень"],
  ["month", "Місяць"],
  ["all", "Весь час"],
];

/** The first day the period counts from, "YYYY-MM-DD": this week's Monday, 30 days back, or joining. */
export const periodStart = (child: ChildData, now: Date, period: Period) => {
  if (period === "week") return localDay(weekStart(now));
  if (period === "month") {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    return localDay(start);
  }
  // Since joining, or since the group's first lesson if the child has marks from before that.
  const joined = localDay(new Date(child.student.joinedAt));
  const first = child.state.lessons
    .filter((lesson) => lesson.groupId === child.group.id && lesson.date)
    .map((lesson) => lesson.date!)
    .toSorted()[0];
  return first && first < joined ? first : joined;
};

export const skillStats = (
  child: ChildData,
  now: Date,
  period: Period = "all",
): SkillStats => {
  // «Весь час» counts everything, even marks from before the child's join date.
  const since = period === "all" ? "" : periodStart(child, now, period);
  const { lessons, tests } = markedLessons(child, since);
  const bySource: Record<Source, SkillMarks> = {
    lessons: averageMarks(lessons.map((item) => item.marks)),
    homework: homeworkMarks(child, since),
    tests: averageMarks(tests.map((item) => item.marks)),
  };
  return {
    lessons,
    tests,
    bySource,
    overall: averageMarks(Object.values(bySource)),
    homework: homeworkStats(child, now, since),
  };
};

/** «4,5» — one decimal, and none when it is whole. */
export const formatMark = (value: number) =>
  (Math.round(value * 10) / 10).toLocaleString("uk-UA");
