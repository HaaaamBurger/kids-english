"use client";

import type {
  LegendaryAward,
  LessonCompletion,
  PhotoSubmission,
  WordPractice,
} from "../teacher-store";
import { BACKEND_PATHS } from "./backend-config";
import { omit, put, remove, writer } from "./writer";

export const completionWriter = writer<LessonCompletion>({
  childWrites: true,
  items: (state) => state.completions,
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.completion(item.id), {
      studentId: item.studentId,
      groupId: item.groupId,
      lessonId: item.lessonId,
      finishedAt: item.finishedAt,
      data: omit(item, "id", "studentId", "groupId", "lessonId", "finishedAt"),
    }),
  remove: (item) => remove(BACKEND_PATHS.completion(item.id)),
});

export const practiceWriter = writer<WordPractice>({
  childWrites: true,
  items: (state) => state.practices,
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.practice(item.id), {
      studentId: item.studentId,
      groupId: item.groupId,
      finishedAt: item.finishedAt,
      data: omit(item, "id", "studentId", "groupId", "finishedAt"),
    }),
  remove: (item) => remove(BACKEND_PATHS.practice(item.id)),
});

export const legendaryWriter = writer<LegendaryAward>({
  childWrites: true,
  items: (state) => state.legendaries,
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.legendary(item.id), {
      studentId: item.studentId,
      groupId: item.groupId,
      awardedAt: item.awardedAt,
      data: omit(item, "id", "studentId", "groupId", "awardedAt"),
    }),
  remove: (item) => remove(BACKEND_PATHS.legendary(item.id)),
});

type StudentGear = { studentId: string; data: unknown };

/** A child saves only their own gear; the teacher never changes it, so her screen writes none. */
export const gearWriter = writer<StudentGear>({
  childWrites: true,
  items: (state) =>
    Object.entries(state.gearStates ?? {}).map(([studentId, data]) => ({ studentId, data })),
  key: (item) => item.studentId,
  save: (item) => put(BACKEND_PATHS.gear(item.studentId), { data: item.data }),
  remove: async () => undefined,
});

export const photoSubmissionWriter = writer<PhotoSubmission>({
  childWrites: true,
  items: (state) => state.photoSubmissions,
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.photoSubmission(item.id), {
      studentId: item.studentId,
      groupId: item.groupId,
      lessonId: item.lessonId,
      photoPaths: item.photoIds,
      teacherNote: item.teacherNote ?? null,
      submittedAt: item.submittedAt,
      reviewedAt: item.reviewedAt ?? null,
    }),
  remove: (item) => remove(BACKEND_PATHS.photoSubmission(item.id)),
});
