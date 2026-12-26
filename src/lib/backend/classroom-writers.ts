"use client";

import type {
  ChatMessage,
  Group,
  Lesson,
  LessonFeedback,
  Student,
  TeacherState,
} from "../teacher-store";
import { setStudentLinkToken } from "../teacher-store";
import { backendRequest } from "./backend-client";
import { BACKEND_PATHS } from "./backend-config";
import type { StudentResponse } from "./backend-types";
import { omit, put, remove, writer } from "./writer";

type Note = NonNullable<LessonFeedback["studentNotes"]>[number] & { lessonId: string };

const notesOf = (state: TeacherState): Note[] =>
  state.feedback.flatMap((item) =>
    (item.studentNotes ?? []).map((note) => ({ ...note, lessonId: item.lessonId })),
  );

/** A student the teacher added gets their personal link from the backend. */
const saveStudent = async (item: Student) => {
  const saved = await backendRequest<StudentResponse>(BACKEND_PATHS.student(item.id), "PUT", {
    groupId: item.groupId,
    name: item.name,
    avatar: item.avatar ?? null,
    joinedAt: item.joinedAt,
  });
  if (saved.linkToken !== item.linkToken) setStudentLinkToken(item.id, saved.linkToken);
};

export const groupWriter = writer<Group>({
  items: (state) => state.groups,
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.group(item.id), {
      name: item.name,
      inviteCode: item.inviteCode,
      studentCount: item.studentCount,
      avatar: item.avatar ?? null,
      data: omit(item, "id"),
    }),
  remove: (item) => remove(BACKEND_PATHS.group(item.id)),
});

export const studentWriter = writer<Student>({
  items: (state) => state.students,
  key: (item) => item.id,
  save: saveStudent,
  remove: (item) => remove(BACKEND_PATHS.student(item.id)),
});

export const lessonWriter = writer<Lesson>({
  items: (state) => state.lessons,
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.lesson(item.id), {
      groupId: item.groupId,
      createdAt: item.createdAt,
      data: omit(item, "id", "groupId", "createdAt"),
    }),
  remove: (item) => remove(BACKEND_PATHS.lesson(item.id)),
});

export const feedbackWriter = writer<LessonFeedback>({
  items: (state) => state.feedback,
  key: (item) => item.lessonId,
  save: (item) =>
    put(BACKEND_PATHS.lessonFeedback(item.lessonId), {
      createdAt: item.createdAt,
      data: omit(item, "lessonId", "groupId", "createdAt", "studentNotes"),
    }),
  remove: (item) => remove(BACKEND_PATHS.lessonFeedback(item.lessonId)),
});

export const noteWriter = writer<Note>({
  items: notesOf,
  key: (item) => `${item.lessonId}:${item.studentId}`,
  save: (item) =>
    put(BACKEND_PATHS.lessonNote(item.lessonId, item.studentId), {
      text: item.text,
      scores: item.scores ?? {},
      absence: item.absence ?? null,
    }),
  remove: (item) => remove(BACKEND_PATHS.lessonNote(item.lessonId, item.studentId)),
});

export const chatMessageWriter = writer<ChatMessage>({
  items: (state) => state.messages ?? [],
  key: (item) => item.id,
  save: (item) =>
    put(BACKEND_PATHS.chatMessage(item.id), {
      studentId: item.studentId,
      author: item.from,
      text: item.text,
      sentAt: item.sentAt,
      readAt: item.readAt ?? null,
    }),
  remove: (item) => remove(BACKEND_PATHS.chatMessage(item.id)),
});

/** A child changes only their own hero picture. */
export const saveOwnAvatar = (avatar: Student["avatar"]) =>
  put(BACKEND_PATHS.myAvatar, { avatar });
