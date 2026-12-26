"use client";

import { setTeacherName, useTeacherState } from "./teacher-store";

/** The name the teacher typed for herself, kept with her settings on the backend. */
export const useSavedTeacherName = () => useTeacherState().teacherName ?? "";

export const saveTeacherName = (name: string) => setTeacherName(name.trim());

/** "iryna.store@…" → "Iryna": a friendly guess until the teacher types her own name. */
export const nameFromEmail = (email: string) => {
  const word = email.split("@")[0]?.split(/[._\-+\d]/).find(Boolean) ?? "";
  return word ? word[0].toUpperCase() + word.slice(1) : "";
};

/** The name to greet the teacher by: the one she typed, else a guess from her email, else "". */
export const useTeacherName = (email: string | null) => {
  const saved = useSavedTeacherName();
  return saved || (email ? nameFromEmail(email) : "");
};
