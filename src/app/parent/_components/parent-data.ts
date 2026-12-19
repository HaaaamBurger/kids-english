"use client";

import { useParams } from "next/navigation";
import { nextLessonDates, todayIso } from "@/lib/schedule";
import { sessionsOf, type Session } from "@/lib/student-stats";
import {
  useIsClient,
  useTeacherState,
  type Group,
  type Lesson,
  type LessonMood,
  type Student,
  type StudentNote,
  type TeacherState,
} from "@/lib/teacher-store";

/*
  The parents' cabinet reads the same data as the child's world: one child, their group,
  their finished tasks and the teacher's notes. Nothing here is shown to other families.
*/

export type ChildData = {
  student: Student;
  group: Group;
  state: TeacherState;
  sessions: Session[];
  homework: Lesson[];
  /** Lesson ids the child passed (got the sticker). */
  passedIds: Set<string>;
};

export const childDataFor = (
  state: TeacherState,
  studentId: string,
): ChildData | null => {
  const student = state.students.find((item) => item.id === studentId);
  const group = student
    ? state.groups.find((item) => item.id === student.groupId)
    : undefined;
  if (!student || !group) return null;

  const completions = state.completions.filter(
    (item) => item.studentId === student.id,
  );
  const practices = state.practices.filter(
    (item) => item.studentId === student.id,
  );
  return {
    student,
    group,
    state,
    sessions: sessionsOf(completions, practices),
    homework: state.lessons
      .filter(
        (lesson) => lesson.groupId === group.id && lesson.kind === "homework",
      )
      .toSorted((a, b) => (b.dueDate ?? "").localeCompare(a.dueDate ?? "")),
    passedIds: new Set(
      completions
        .filter((item) => item.stickerId !== "")
        .map((item) => item.lessonId),
    ),
  };
};

/** The child from the URL, or null until the browser data is in (`ready` tells the two apart). */
export const useChild = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const state = useTeacherState();
  const ready = useIsClient();
  return { ready, child: ready ? childDataFor(state, studentId) : null };
};

export const parentHref = (studentId: string, section = "") =>
  `/parent/${studentId}${section ? `/${section}` : ""}`;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Monday 00:00 of the week `date` is in. */
export const weekStart = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
};

export const addDays = (date: Date, days: number) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

/** The next lesson by the group's schedule, with the class lesson planned for that day if there is one. */
export const nextLesson = (group: Group, lessons: Lesson[], now: Date) => {
  const dates = nextLessonDates(group.scheduleDays ?? [], 2);
  const time = group.scheduleTime;
  // Today's lesson counts only until it starts.
  const upcoming = dates.find((date) => {
    if (date !== todayIso() || !time) return true;
    const [hours, minutes] = time.split(":").map(Number);
    const start = new Date(now);
    start.setHours(hours, minutes, 0, 0);
    return start.getTime() > now.getTime();
  });
  if (!upcoming) return null;
  const planned = lessons.find(
    (lesson) =>
      lesson.groupId === group.id &&
      lesson.kind === "lesson" &&
      lesson.date === upcoming,
  );
  return { date: upcoming, time, lesson: planned };
};

/** Homework still to do, nearest deadline first; overdue ones stay in the list. */
export const openHomework = (child: ChildData) =>
  child.homework
    .filter((lesson) => !child.passedIds.has(lesson.id))
    .toSorted((a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    );

/*
  Where a homework stands for the child, the same everywhere in the parents' cabinet.
  Its parts are the games plus the written task on paper (sent as photos).
    new       — nothing done yet;
    progress  — some parts done: «5 з 8»;
    submitted — all parts done (photos may still wait for the teacher), or the sticker is in;
    checked   — the teacher reviewed the photos.
*/
export type HomeworkState = "new" | "progress" | "submitted" | "checked";

export const homeworkStatus = (child: ChildData, lesson: Lesson) => {
  const { state, student } = child;
  const tries = state.completions.filter(
    (item) => item.studentId === student.id && item.lessonId === lesson.id,
  );
  const played = new Set(
    tries.flatMap((item) =>
      item.results
        .filter((result) => result.total > 0)
        .map((result) => result.gameId),
    ),
  );
  const photos = state.photoSubmissions.find(
    (item) => item.studentId === student.id && item.lessonId === lesson.id,
  );
  const total = lesson.gameIds.length + (lesson.writtenTask ? 1 : 0);
  const done =
    lesson.gameIds.filter((id) => played.has(id)).length +
    (lesson.writtenTask && photos ? 1 : 0);

  let status: HomeworkState;
  if (photos?.reviewedAt) status = "checked";
  else if (child.passedIds.has(lesson.id) || (total > 0 && done >= total))
    status = "submitted";
  else if (done > 0 || tries.length > 0) status = "progress";
  else status = "new";
  return { status, done, total };
};

/** Homework the child hasn't handed in yet: overdue first, then by the nearest deadline. */
export const unsubmittedHomework = (child: ChildData) =>
  openHomework(child).filter((lesson) => {
    const { status } = homeworkStatus(child, lesson);
    return status === "new" || status === "progress";
  });

/** Class lessons that already took place, newest first. */
export const pastLessons = (child: ChildData) =>
  child.state.lessons
    .filter(
      (lesson) =>
        lesson.groupId === child.group.id &&
        lesson.kind === "lesson" &&
        lesson.date &&
        lesson.date <= todayIso(),
    )
    .toSorted((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

/*
  «Відгук вчительки» shows the whole feedback the teacher left after a lesson, in the form she
  left it: the personal note, marks, words to repeat, how the lesson went and the note to the
  whole group. Any part may be missing; whatever is there is shown, and nothing is made up.
  When the teacher starts leaving a new kind of thing, add it to `LessonNote` and show it too.
*/

/** The teacher's marks, as numbers out of `SCORE_MAX`. */
export type NoteScores = Partial<Record<string, number>>;

export const SCORE_MAX = 5;

/** Names of the marks we know; any other mark is shown under its own key. */
export const SCORE_LABELS: Record<string, string> = {
  grammar: "Граматика",
  listening: "Слухання",
  speaking: "Говоріння",
  words: "Слова",
  activity: "Активність",
  pronunciation: "Вимова",
  vocabulary: "Слова",
  attention: "Увага",
};

/** A child's note as the parents' cabinet reads it: the teacher's form may add more than text. */
export type ParentNote = StudentNote & {
  scores?: NoteScores;
  /** "scarf — шарф" */
  repeatWords?: string[];
  /** The topic they studied, if the teacher marked it (optional in her form). */
  topic?: string;
  /** The marks are for a test, not an ordinary lesson. */
  isTest?: boolean;
};

export type LessonNote = {
  lessonId: string;
  topic: string;
  lessonDate: string | null;
  createdAt: string;
  /** The personal note for this child; may be empty when only marks or words were left. */
  text: string;
  scores: [label: string, value: number][];
  repeatWords: string[];
  /** How the whole lesson went, and the note to the whole group. */
  mood: LessonMood | null;
  groupText: string;
  /** The marks are for a test, not an ordinary lesson. */
  isTest: boolean;
};

/**
  The teacher's feedback on this child's lessons, newest first. A lesson counts when the teacher
  left this child anything; feedback without a word for the child means they weren't there.
*/
export const notesFor = (child: ChildData): LessonNote[] =>
  child.state.feedback
    .filter((item) => item.groupId === child.group.id)
    .flatMap((item) => {
      const note: ParentNote | undefined = item.studentNotes?.find(
        (entry) => entry.studentId === child.student.id,
      );
      if (!note) return [];
      const scores = Object.entries(note.scores ?? {}).flatMap(
        ([key, value]) =>
          typeof value === "number" && value > 0
            ? [[SCORE_LABELS[key] ?? key, value] as [string, number]]
            : [],
      );
      const repeatWords = note.repeatWords ?? [];
      if (!note.text && scores.length === 0 && repeatWords.length === 0)
        return [];
      const lesson = child.state.lessons.find(
        (entry) => entry.id === item.lessonId,
      );
      return [
        {
          lessonId: item.lessonId,
          topic: lesson?.topic ?? "Урок",
          lessonDate: lesson?.date ?? null,
          createdAt: item.createdAt,
          text: note.text,
          scores,
          repeatWords,
          mood: item.mood ?? null,
          groupText: item.text,
          isTest: Boolean(note.isTest),
        },
      ];
    })
    .toSorted((a, b) =>
      (b.lessonDate ?? b.createdAt).localeCompare(a.lessonDate ?? a.createdAt),
    );

/*
  The last lesson that has already taken place: the latest class lesson dated today or earlier.
  Today's lesson counts only once its start time has passed.
*/
export const lastHeldLesson = (child: ChildData, now: Date) =>
  pastLessons(child).find((lesson) => {
    const time = child.group.scheduleTime;
    if (lesson.date !== todayIso() || !time) return true;
    const [hours, minutes] = time.split(":").map(Number);
    const start = new Date(now);
    start.setHours(hours, minutes, 0, 0);
    return start.getTime() <= now.getTime();
  }) ?? null;

/** The teacher's feedback for that last lesson only; null if she hasn't left one for it. */
export const lastLessonNote = (child: ChildData, now: Date) => {
  const lesson = lastHeldLesson(child, now);
  const note = lesson
    ? (notesFor(child).find((item) => item.lessonId === lesson.id) ?? null)
    : null;
  return { lesson, note };
};

export const isRecent = (iso: string, now: Date, days: number) =>
  now.getTime() - new Date(iso).getTime() < days * DAY_MS;
