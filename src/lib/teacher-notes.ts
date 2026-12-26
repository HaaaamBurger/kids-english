"use client";

import { readTeacherState, setTeacherNotes, useTeacherState } from "./teacher-store";

/** A teacher's own note in her calendar: a meeting, a reminder, anything that isn't a lesson. */
export type TeacherNote = {
  id: string;
  /** "YYYY-MM-DD", local. */
  date: string;
  /** "HH:MM", local; empty for a note for the whole day. */
  time: string;
  text: string;
};

const NO_NOTES: TeacherNote[] = [];

/** Kept with the teacher's settings on the backend, so every device of hers sees them. */
export const useTeacherNotes = () => useTeacherState().teacherNotes ?? NO_NOTES;

const currentNotes = () => readTeacherState().teacherNotes ?? NO_NOTES;

/** Adds the note, or replaces the one with the same id. */
export const saveTeacherNote = (note: TeacherNote) => {
  const others = currentNotes().filter((item) => item.id !== note.id);
  setTeacherNotes([...others, note]);
};

export const deleteTeacherNote = (id: string) =>
  setTeacherNotes(currentNotes().filter((note) => note.id !== id));
