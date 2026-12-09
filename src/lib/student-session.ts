"use client";

/*
  Which child is playing in this browser, per group. Local only until there's a database;
  a child on another computer simply picks themselves again.
*/

const keyFor = (groupId: string) => `kids-english.student.${groupId}`;

export const readStudentSession = (groupId: string) => {
  try {
    return window.localStorage.getItem(keyFor(groupId));
  } catch {
    return null;
  }
};

export const writeStudentSession = (
  groupId: string,
  studentId: string | null,
) => {
  try {
    if (studentId) window.localStorage.setItem(keyFor(groupId), studentId);
    else window.localStorage.removeItem(keyFor(groupId));
  } catch {
    // Storage blocked: the child picks themselves again next time.
  }
};
