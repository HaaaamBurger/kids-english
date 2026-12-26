"use client";

import { isAbsence } from "../attendance";
import { cleanStars, isSkill } from "../skills";
import type {
  ChatMessage,
  Group,
  LegendaryAward,
  Lesson,
  LessonCompletion,
  LessonFeedback,
  OwnBook,
  PhotoSubmission,
  Student,
  StudentNote,
  TeacherState,
  UnitContent,
  WordPractice,
} from "../teacher-store";
import { backendRequest } from "./backend-client";
import { BACKEND_PATHS } from "./backend-config";
import type {
  ChatMessageResponse,
  ClassroomResponse,
  ContentResponse,
  LessonFeedbackResponse,
  ProgressResponse,
  StudentNoteResponse,
} from "./backend-types";
import { readSettings, type TeacherSettings } from "./teacher-settings";

/** Everything this person may see (the backend decides), shaped as the screens expect. */
export const loadState = async (): Promise<TeacherState> => {
  const [classroom, content, progress] = await Promise.all([
    backendRequest<ClassroomResponse>(BACKEND_PATHS.classroom),
    backendRequest<ContentResponse>(BACKEND_PATHS.content),
    backendRequest<ProgressResponse>(BACKEND_PATHS.progress),
  ]);
  return {
    ...readSettings(content.settings as Partial<TeacherSettings> | null),
    ...classroomState(classroom),
    ...contentState(content),
    ...progressState(progress),
  };
};

/** Only what children's devices write, for the teacher's cabinet to pick up new answers. */
export const loadProgressState = async () =>
  progressState(await backendRequest<ProgressResponse>(BACKEND_PATHS.progress));

const classroomState = (classroom: ClassroomResponse) => ({
  groups: classroom.groups.map((row) => ({ ...row.data, id: row.id }) as Group),
  students: classroom.students.map(
    (row): Student => ({
      id: row.id,
      groupId: row.groupId,
      name: row.name,
      avatar: (row.avatar ?? undefined) as Student["avatar"],
      joinedAt: row.joinedAt,
      linkToken: row.linkToken,
    }),
  ),
  lessons: classroom.lessons.map(
    (row) => ({ ...row.data, id: row.id, groupId: row.groupId, createdAt: row.createdAt }) as Lesson,
  ),
  feedback: classroom.feedback.map((row) => toFeedback(row, classroom.notes)),
  messages: (classroom.messages ?? []).flatMap(toChatMessage),
});

/** A row with an author the screens don't know is skipped rather than shown as someone else's. */
const toChatMessage = (row: ChatMessageResponse): ChatMessage[] =>
  row.author === "parent" || row.author === "teacher"
    ? [
        {
          id: row.id,
          studentId: row.studentId,
          groupId: row.groupId,
          from: row.author,
          text: row.text,
          sentAt: row.sentAt,
          readAt: row.readAt ?? undefined,
        },
      ]
    : [];

const toFeedback = (
  row: LessonFeedbackResponse,
  notes: StudentNoteResponse[],
): LessonFeedback => {
  const skills = Array.isArray(row.data.skills) ? row.data.skills.filter(isSkill) : [];
  return {
    ...row.data,
    lessonId: row.lessonId,
    groupId: row.groupId,
    createdAt: row.createdAt,
    skills,
    studentNotes: notes.filter((note) => note.lessonId === row.lessonId).map(toStudentNote),
  } as LessonFeedback;
};

const toStudentNote = (note: StudentNoteResponse): StudentNote => ({
  studentId: note.studentId,
  text: note.text,
  scores: cleanStars(note.scores),
  absence: isAbsence(note.absence) ? note.absence : undefined,
});

const contentState = (content: ContentResponse) => ({
  books: content.books.map((row) => ({ ...row.data, id: row.id }) as OwnBook),
  units: Object.fromEntries(
    content.units.map((row) => [row.unitId, { ...row.data, unitId: row.unitId } as UnitContent]),
  ),
});

const progressState = (progress: ProgressResponse) => ({
  completions: progress.completions.map(
    (row) =>
      ({
        ...row.data,
        id: row.id,
        studentId: row.studentId,
        groupId: row.groupId,
        lessonId: row.lessonId,
        finishedAt: row.finishedAt,
      }) as LessonCompletion,
  ),
  practices: progress.practices.map(
    (row) =>
      ({
        ...row.data,
        id: row.id,
        studentId: row.studentId,
        groupId: row.groupId,
        finishedAt: row.finishedAt,
      }) as WordPractice,
  ),
  legendaries: progress.legendaries.map(
    (row) =>
      ({
        ...row.data,
        id: row.id,
        studentId: row.studentId,
        groupId: row.groupId,
        awardedAt: row.awardedAt,
      }) as LegendaryAward,
  ),
  gearStates: Object.fromEntries(progress.gearStates.map((row) => [row.studentId, row.data])),
  photoSubmissions: progress.photoSubmissions.map(
    (row): PhotoSubmission => ({
      id: row.id,
      lessonId: row.lessonId,
      groupId: row.groupId,
      studentId: row.studentId,
      photoIds: row.photoPaths,
      submittedAt: row.submittedAt,
      teacherNote: row.teacherNote ?? undefined,
      reviewedAt: row.reviewedAt ?? undefined,
    }),
  ),
});
