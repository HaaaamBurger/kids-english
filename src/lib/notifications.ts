"use client";

import { useSyncExternalStore } from "react";
import { isPassed } from "./stickers";
import { teacherNotesFor } from "./student-stats";
import type { TeacherState } from "./teacher-store";

/*
  Notifications are read from what already happened (results, photos, new lessons, notes),
  so nothing new is stored per event. Only "seen up to" is kept: for the teacher in her
  synced settings, for a child on their own device.
*/

export type NoticeIcon = "homework" | "lesson" | "worksheet" | "photo" | "note" | "news";

export type Notice = {
  id: string;
  at: string;
  icon: NoticeIcon;
  /** Who did it, shown in bold; children's notices have none. */
  who?: string;
  text: string;
  href: string;
};

/** Without a "seen" mark yet, only the last week counts as new, not the whole history. */
const FIRST_LOOK_MS = 7 * 24 * 60 * 60 * 1000;

const byNewest = (a: Notice, b: Notice) => b.at.localeCompare(a.at);

/** News about the app itself that every child sees in the bell. Newest first. */
const APP_NEWS = [
  {
    id: "news:winter-2026",
    at: "2026-11-26T15:50:00.000Z",
    text: "Оновлення! ❄️ Зимовий сезон офіційно розпочато ⛄",
  },
];

/** The teacher's notices, without the ones she deleted from her bell. */
export const teacherNotices = (state: TeacherState): Notice[] => {
  const dismissed = new Set(state.dismissedNoticeIds ?? []);
  return allTeacherNotices(state).filter((notice) => !dismissed.has(notice.id));
};

/** Every teacher notice, deleted ones too (so «Очистити все» can hide them all). */
export const allTeacherNotices = (state: TeacherState): Notice[] => {
  const studentName = (id: string) =>
    state.students.find((student) => student.id === id)?.name ?? "Учень";
  const lessonById = new Map(state.lessons.map((lesson) => [lesson.id, lesson]));
  const studentPage = (groupId: string, studentId: string) =>
    `/teacher/groups/${groupId}/students/${studentId}`;

  const finished = state.completions.filter(isPassed).map((completion) => {
    const lesson = lessonById.get(completion.lessonId);
    const topic = lesson?.topic ?? "—";
    const icon: NoticeIcon = completion.worksheets?.length
      ? "worksheet"
      : lesson?.kind === "homework"
        ? "homework"
        : "lesson";
    const text =
      icon === "worksheet"
        ? `здав(ла) воркшіт · «${topic}»`
        : icon === "homework"
          ? `виконав(ла) домашнє «${topic}»`
          : `пройшов(ла) урок «${topic}»`;
    return {
      id: `completion:${completion.id}`,
      at: completion.finishedAt,
      icon,
      who: studentName(completion.studentId),
      text,
      href: studentPage(completion.groupId, completion.studentId),
    };
  });

  const photos = state.photoSubmissions.map((submission) => ({
    id: `photo:${submission.id}:${submission.submittedAt}`,
    at: submission.submittedAt,
    icon: "photo" as const,
    who: studentName(submission.studentId),
    text: `надіслав(ла) фото домашнього «${lessonById.get(submission.lessonId)?.topic ?? "—"}»`,
    href: "/teacher/inbox#photo-inbox-heading",
  }));

  return [...finished, ...photos].toSorted(byNewest);
};

export const studentNotices = (
  state: TeacherState,
  studentId: string,
): Notice[] => {
  const student = state.students.find((item) => item.id === studentId);
  if (!student) return [];
  const groupId = student.groupId;
  const lessonTopic = (id: string) =>
    state.lessons.find((lesson) => lesson.id === id)?.topic ?? "—";

  const tasks = state.lessons
    .filter((lesson) => lesson.groupId === groupId)
    .map((lesson) => ({
      id: `lesson:${lesson.id}`,
      at: lesson.createdAt,
      icon:
        lesson.kind === "homework" ? ("homework" as const) : ("lesson" as const),
      text:
        lesson.kind === "homework"
          ? `Нове домашнє «${lesson.topic}»`
          : `Новий урок «${lesson.topic}»`,
      href: `/play/${groupId}/lesson/${lesson.id}`,
    }));

  const replies = state.photoSubmissions
    .filter(
      (submission) =>
        submission.studentId === studentId &&
        submission.reviewedAt &&
        submission.teacherNote,
    )
    .map((submission) => ({
      id: `reply:${submission.id}:${submission.reviewedAt}`,
      at: submission.reviewedAt ?? "",
      icon: "photo" as const,
      text: `Вчителька: «${submission.teacherNote}» · ${lessonTopic(submission.lessonId)}`,
      href: `/play/${groupId}/lesson/${submission.lessonId}`,
    }));

  const notes = teacherNotesFor(studentId, state.feedback, state.lessons).map(
    (note) => ({
      id: `note:${note.lessonId}`,
      at: note.createdAt,
      icon: "note" as const,
      text: `Вчителька: «${note.text}» · ${note.topic}`,
      href: `/play/${groupId}/me`,
    }),
  );

  const news = APP_NEWS.map((item) => ({
    ...item,
    icon: "news" as const,
    href: `/play/${groupId}`,
  }));

  return [...tasks, ...replies, ...notes, ...news].toSorted(byNewest);
};

/** Notices newer than the "seen" mark. */
export const unseenNotices = (notices: Notice[], seenAt: string | undefined) => {
  const since = seenAt ?? new Date(Date.now() - FIRST_LOOK_MS).toISOString();
  return notices.filter((notice) => notice.at > since);
};

// ---------- a child's "seen" mark, kept on their device ----------

const childKey = (studentId: string) =>
  `kids-english.seen-notices.${studentId}`;
const childListeners = new Set<() => void>();

const readChildSeen = (studentId: string) => {
  try {
    return window.localStorage.getItem(childKey(studentId)) ?? undefined;
  } catch {
    return undefined;
  }
};

export const useChildSeenAt = (studentId: string) =>
  useSyncExternalStore(
    (listener) => {
      childListeners.add(listener);
      window.addEventListener("storage", listener);
      return () => {
        childListeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },
    () => readChildSeen(studentId),
    () => undefined,
  );

export const markChildNoticesSeen = (studentId: string) => {
  try {
    window.localStorage.setItem(childKey(studentId), new Date().toISOString());
  } catch {
    // Storage blocked: the badge simply shows again next time.
  }
  childListeners.forEach((listener) => listener());
};
