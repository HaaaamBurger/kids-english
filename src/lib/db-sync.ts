"use client";

import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanStars, isSkill, type SkillStars } from "./skills";
import { isAbsence, type Absence } from "./attendance";
import type {
  CustomGrammarTemplate,
  Group,
  LegendaryAward,
  Lesson,
  LessonCompletion,
  LessonFeedback,
  OwnBook,
  PhotoSubmission,
  Student,
  TeacherState,
  UnitContent,
  WordPractice,
} from "./teacher-store";

/*
  Moves the app's state between the screen and Supabase. The screens keep using the same
  TeacherState; after every change we compare old and new and write only what changed.
*/

type Row = Record<string, unknown>;
/** Who is saving: a teacher may write all her data, a child's device only its own results. */
type Context = { teacherId: string; role: "teacher" | "child" };

/** One kind of item and how it lives in a table. */
type Spec<T> = {
  table: string;
  conflict: string;
  items: (state: TeacherState) => T[];
  key: (item: T) => string;
  toRow: (item: T, context: Context) => Row;
  /** Columns that identify a row for deleting it. */
  match: (item: T) => Row;
  /** A child's device may write these (its own results); everything else is the teacher's. */
  childWrites?: boolean;
};

const spec = <T>(value: Spec<T>) => value as Spec<unknown>;

type Note = {
  lessonId: string;
  studentId: string;
  text: string;
  scores: SkillStars;
  absence: Absence | null;
};
type Settings = {
  grammarTemplates: CustomGrammarTemplate[];
  hiddenBookIds: string[];
  /** Card photos: only keys and credits; the pictures stay in the teacher's browser for now. */
  wordImages: TeacherState["wordImages"];
  /** Own topics' cover photo keys; the pictures stay in the teacher's browser, as with word cards. */
  topicCovers?: TeacherState["topicCovers"];
  /** Each group's dictionary; only the teacher reads teacher_settings, so children never see it. */
  dictionaries: TeacherState["dictionaries"];
  /** Worksheet library: fields and photo keys; the page pictures stay in the teacher's browser. */
  worksheets: TeacherState["worksheets"];
  /** Video library: links and file addresses (published ones are also in shared_materials). */
  videos: TeacherState["videos"];
  /** Saved listenings: texts, links and file addresses. */
  listenings?: TeacherState["listenings"];
  /** When the teacher last opened her notifications. */
  notificationsSeenAt?: string;
  /** Notices she deleted from her bell. */
  dismissedNoticeIds?: string[];
};

const omit = <T extends object, K extends keyof T>(item: T, ...keys: K[]) => {
  const copy = { ...item };
  keys.forEach((key) => delete copy[key]);
  return copy as Omit<T, K>;
};

// Parents before children: a student needs its group, a result needs its lesson.
const SPECS: Spec<unknown>[] = [
  spec<Settings>({
    table: "teacher_settings",
    conflict: "teacher_id",
    items: (state) => [
      {
        grammarTemplates: state.grammarTemplates,
        hiddenBookIds: state.hiddenBookIds,
        wordImages: state.wordImages,
        topicCovers: state.topicCovers ?? {},
        dictionaries: state.dictionaries,
        worksheets: state.worksheets,
        videos: state.videos,
        listenings: state.listenings ?? [],
        notificationsSeenAt: state.notificationsSeenAt,
        dismissedNoticeIds: state.dismissedNoticeIds ?? [],
      },
    ],
    key: () => "settings",
    toRow: (item, { teacherId }) => ({
      teacher_id: teacherId,
      data: item,
      updated_at: new Date().toISOString(),
    }),
    match: () => ({}),
  }),
  spec<Group>({
    table: "groups",
    conflict: "id",
    items: (state) => state.groups,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      teacher_id: teacherId,
      data: omit(item, "id"),
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<Student>({
    table: "students",
    conflict: "id",
    items: (state) => state.students,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      group_id: item.groupId,
      teacher_id: teacherId,
      name: item.name,
      avatar: item.avatar ?? null,
      joined_at: item.joinedAt,
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<Lesson>({
    table: "lessons",
    conflict: "id",
    items: (state) => state.lessons,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      group_id: item.groupId,
      teacher_id: teacherId,
      data: omit(item, "id", "groupId", "createdAt"),
      created_at: item.createdAt,
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<OwnBook>({
    table: "books",
    conflict: "id",
    items: (state) => state.books,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      teacher_id: teacherId,
      data: omit(item, "id"),
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<UnitContent>({
    table: "units",
    conflict: "teacher_id,unit_id",
    items: (state) => Object.values(state.units),
    key: (item) => item.unitId,
    toRow: (item, { teacherId }) => ({
      teacher_id: teacherId,
      unit_id: item.unitId,
      data: omit(item, "unitId"),
      updated_at: item.updatedAt,
    }),
    match: (item) => ({ unit_id: item.unitId }),
  }),
  spec<LessonFeedback>({
    table: "lesson_feedback",
    conflict: "lesson_id",
    items: (state) => state.feedback,
    key: (item) => item.lessonId,
    toRow: (item, { teacherId }) => ({
      lesson_id: item.lessonId,
      group_id: item.groupId,
      teacher_id: teacherId,
      data: {
        id: item.id,
        mood: item.mood,
        text: item.text,
        skills: item.skills ?? [],
        legendaryDropped: item.legendaryDropped,
      },
      created_at: item.createdAt,
    }),
    match: (item) => ({ lesson_id: item.lessonId }),
  }),
  spec<Note>({
    table: "student_notes",
    conflict: "lesson_id,student_id",
    items: (state) =>
      state.feedback.flatMap((item) =>
        (item.studentNotes ?? []).map((note) => ({
          lessonId: item.lessonId,
          studentId: note.studentId,
          text: note.text,
          scores: note.scores ?? {},
          absence: note.absence ?? null,
        })),
      ),
    key: (item) => `${item.lessonId}:${item.studentId}`,
    toRow: (item, { teacherId }) => ({
      lesson_id: item.lessonId,
      student_id: item.studentId,
      teacher_id: teacherId,
      text: item.text,
      scores: item.scores,
      absence: item.absence,
    }),
    match: (item) => ({ lesson_id: item.lessonId, student_id: item.studentId }),
  }),
  spec<LessonCompletion>({
    table: "completions",
    childWrites: true,
    conflict: "id",
    items: (state) => state.completions,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      student_id: item.studentId,
      group_id: item.groupId,
      lesson_id: item.lessonId,
      teacher_id: teacherId,
      data: {
        results: item.results,
        stickerId: item.stickerId,
        durationMs: item.durationMs,
        worksheets: item.worksheets,
      },
      finished_at: item.finishedAt,
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<WordPractice>({
    table: "practices",
    childWrites: true,
    conflict: "id",
    items: (state) => state.practices,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      student_id: item.studentId,
      group_id: item.groupId,
      teacher_id: teacherId,
      data: {
        words: item.words,
        mistakes: item.mistakes,
        durationMs: item.durationMs,
        source: item.source,
        lessonId: item.lessonId,
      },
      finished_at: item.finishedAt,
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<LegendaryAward>({
    table: "legendaries",
    childWrites: true,
    conflict: "id",
    items: (state) => state.legendaries,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      student_id: item.studentId,
      group_id: item.groupId,
      teacher_id: teacherId,
      data: {
        legendaryId: item.legendaryId,
        reason: item.reason,
        lessonId: item.lessonId,
      },
      awarded_at: item.awardedAt,
    }),
    match: (item) => ({ id: item.id }),
  }),
  spec<PhotoSubmission>({
    table: "photo_submissions",
    childWrites: true,
    conflict: "id",
    items: (state) => state.photoSubmissions,
    key: (item) => item.id,
    toRow: (item, { teacherId }) => ({
      id: item.id,
      lesson_id: item.lessonId,
      group_id: item.groupId,
      student_id: item.studentId,
      teacher_id: teacherId,
      photo_paths: item.photoIds,
      teacher_note: item.teacherNote ?? null,
      submitted_at: item.submittedAt,
      reviewed_at: item.reviewedAt ?? null,
    }),
    match: (item) => ({ id: item.id }),
  }),
];

const byKey = (spec: Spec<unknown>, state: TeacherState) =>
  new Map(spec.items(state).map((item) => [spec.key(item), item]));

/** Writes what changed between two states; deletes children before parents. */
export const pushChanges = async (
  supabase: SupabaseClient,
  prev: TeacherState,
  next: TeacherState,
  context: Context,
) => {
  const specs =
    context.role === "child" ? SPECS.filter((item) => item.childWrites) : SPECS;
  if (context.role === "child") await pushOwnAvatar(supabase, prev, next);
  for (const current of specs) {
    const before = byKey(current, prev);
    const changed = current
      .items(next)
      .filter(
        (item) =>
          JSON.stringify(before.get(current.key(item))) !==
          JSON.stringify(item),
      );
    if (changed.length === 0) continue;
    const { error } = await supabase.from(current.table).upsert(
      changed.map((item) => current.toRow(item, context)),
      { onConflict: current.conflict },
    );
    if (error) throw new Error(`${current.table}: ${error.message}`);
  }
  for (const current of [...specs].reverse()) {
    const after = byKey(current, next);
    const removed = current
      .items(prev)
      .filter((item) => !after.has(current.key(item)));
    for (const item of removed) {
      const { error } = await supabase
        .from(current.table)
        .delete()
        .match(current.match(item));
      if (error) throw new Error(`${current.table}: ${error.message}`);
    }
  }
};

/** A child changes only their own hero picture, through a database function made for it. */
const pushOwnAvatar = async (
  supabase: SupabaseClient,
  prev: TeacherState,
  next: TeacherState,
) => {
  for (const student of next.students) {
    const before = prev.students.find((item) => item.id === student.id);
    if (
      !before ||
      JSON.stringify(before.avatar) === JSON.stringify(student.avatar)
    )
      continue;
    const { error } = await supabase.rpc("set_my_avatar", {
      new_avatar: student.avatar,
    });
    if (error) throw new Error(`avatar: ${error.message}`);
  }
};

const all = async (supabase: SupabaseClient, table: string) => {
  const { data, error } = await supabase.from(table).select("*");
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data ?? []) as Row[];
};

const str = (value: unknown) => (typeof value === "string" ? value : "");
const obj = (value: unknown) =>
  value && typeof value === "object" ? (value as Row) : {};

/** Everything this person may see, shaped as the screens expect. */
export const loadState = async (
  supabase: SupabaseClient,
): Promise<TeacherState> => {
  const [
    settings,
    groups,
    students,
    lessons,
    books,
    units,
    feedback,
    notes,
    completions,
    practices,
    legendaries,
    photos,
  ] = await Promise.all(
    [
      "teacher_settings",
      "groups",
      "students",
      "lessons",
      "books",
      "units",
      "lesson_feedback",
      "student_notes",
      "completions",
      "practices",
      "legendaries",
      "photo_submissions",
    ].map((table) => all(supabase, table)),
  );
  const settingsData = obj(settings[0]?.data) as Partial<Settings>;
  return {
    grammarTemplates: settingsData.grammarTemplates ?? [],
    hiddenBookIds: settingsData.hiddenBookIds ?? [],
    wordImages: settingsData.wordImages ?? {},
    topicCovers: settingsData.topicCovers ?? {},
    dictionaries: settingsData.dictionaries ?? {},
    worksheets: settingsData.worksheets ?? [],
    videos: settingsData.videos ?? [],
    listenings: settingsData.listenings ?? [],
    notificationsSeenAt:
      typeof settingsData.notificationsSeenAt === "string"
        ? settingsData.notificationsSeenAt
        : undefined,
    dismissedNoticeIds: Array.isArray(settingsData.dismissedNoticeIds)
      ? settingsData.dismissedNoticeIds.filter(
          (id): id is string => typeof id === "string",
        )
      : [],
    groups: groups.map(
      (row) => ({ ...obj(row.data), id: str(row.id) }) as Group,
    ),
    students: students.map(
      (row) =>
        ({
          id: str(row.id),
          groupId: str(row.group_id),
          name: str(row.name),
          avatar: row.avatar ?? undefined,
          joinedAt: str(row.joined_at),
          linkToken:
            typeof row.link_token === "string" ? row.link_token : undefined,
        }) as Student,
    ),
    lessons: lessons.map(
      (row) =>
        ({
          ...obj(row.data),
          id: str(row.id),
          groupId: str(row.group_id),
          createdAt: str(row.created_at),
        }) as Lesson,
    ),
    books: books.map(
      (row) => ({ ...obj(row.data), id: str(row.id) }) as OwnBook,
    ),
    units: Object.fromEntries(
      units.map((row) => [
        str(row.unit_id),
        { ...obj(row.data), unitId: str(row.unit_id) } as UnitContent,
      ]),
    ),
    feedback: feedback.map(
      (row) =>
        ({
          ...obj(row.data),
          lessonId: str(row.lesson_id),
          groupId: str(row.group_id),
          createdAt: str(row.created_at),
          studentNotes: notes
            .filter((note) => note.lesson_id === row.lesson_id)
            .map((note) => ({
              studentId: str(note.student_id),
              text: str(note.text),
              scores: cleanStars(note.scores),
              absence: isAbsence(note.absence) ? note.absence : undefined,
            })),
          skills: Array.isArray(obj(row.data).skills)
            ? (obj(row.data).skills as unknown[]).filter(isSkill)
            : [],
        }) as LessonFeedback,
    ),
    completions: completions.map(
      (row) =>
        ({
          ...obj(row.data),
          id: str(row.id),
          studentId: str(row.student_id),
          groupId: str(row.group_id),
          lessonId: str(row.lesson_id),
          finishedAt: str(row.finished_at),
        }) as LessonCompletion,
    ),
    practices: practices.map(
      (row) =>
        ({
          ...obj(row.data),
          id: str(row.id),
          studentId: str(row.student_id),
          groupId: str(row.group_id),
          finishedAt: str(row.finished_at),
        }) as WordPractice,
    ),
    legendaries: legendaries.map(
      (row) =>
        ({
          ...obj(row.data),
          id: str(row.id),
          studentId: str(row.student_id),
          groupId: str(row.group_id),
          awardedAt: str(row.awarded_at),
        }) as LegendaryAward,
    ),
    photoSubmissions: photos.map(
      (row) =>
        ({
          id: str(row.id),
          lessonId: str(row.lesson_id),
          groupId: str(row.group_id),
          studentId: str(row.student_id),
          photoIds: Array.isArray(row.photo_paths)
            ? (row.photo_paths as string[])
            : [],
          submittedAt: str(row.submitted_at),
          teacherNote:
            typeof row.teacher_note === "string" ? row.teacher_note : undefined,
          reviewedAt:
            typeof row.reviewed_at === "string" ? row.reviewed_at : undefined,
        }) as PhotoSubmission,
    ),
  };
};

// ---------- saving status, shown in the corner of the teacher's screens ----------

export type SyncStatus =
  { kind: "saved" } | { kind: "saving" } | { kind: "error"; message: string };

let status: SyncStatus = { kind: "saved" };
const statusListeners = new Set<() => void>();
const setStatus = (next: SyncStatus) => {
  status = next;
  statusListeners.forEach((listener) => listener());
};

export const useSyncStatus = () =>
  useSyncExternalStore(
    (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    () => status,
    () => status,
  );

let retryLast: (() => void) | null = null;

/** Tries again to save whatever didn't reach the database. */
export const retrySync = () => retryLast?.();

/**
 * Changes are written one after another, in the order they were made. Each save compares
 * against what the database last confirmed, so after a failed save the next one (or
 * "Повторити") also writes what was missed.
 */
/** What children's devices write; the teacher's screen fetches these again to see new answers. */
export type ChildResults = Pick<
  TeacherState,
  "completions" | "practices" | "legendaries" | "photoSubmissions"
>;

export const childResultsOf = (state: TeacherState): ChildResults => ({
  completions: state.completions,
  practices: state.practices,
  legendaries: state.legendaries,
  photoSubmissions: state.photoSubmissions,
});

export const createPusher = (
  supabase: SupabaseClient,
  context: Context,
  initial: TeacherState,
) => {
  let confirmed = initial;
  let chain = Promise.resolve();
  let pending = 0;
  /** Counts pushes started, so a fetch that overlapped a save can be thrown away. */
  let started = 0;
  const push = (_prev: TeacherState, next: TeacherState) => {
    pending += 1;
    started += 1;
    setStatus({ kind: "saving" });
    retryLast = () => push(next, next);
    chain = chain
      .then(() => pushChanges(supabase, confirmed, next, context))
      .then(() => {
        confirmed = next;
        pending -= 1;
        if (pending === 0) setStatus({ kind: "saved" });
      })
      .catch((error: unknown) => {
        pending -= 1;
        setStatus({
          kind: "error",
          message: error instanceof Error ? error.message : "невідома помилка",
        });
      });
  };
  return Object.assign(push, {
    /** Nothing being saved now: safe to take in fresh rows from the database. */
    idle: () => pending === 0,
    pushesStarted: () => started,
    /** Fresh rows from the database are already saved: diff the next change against them. */
    adopt: (results: ChildResults) => {
      confirmed = { ...confirmed, ...results };
    },
  });
};
