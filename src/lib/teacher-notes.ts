"use client";

import { useSyncExternalStore } from "react";

/** A teacher's own note in her calendar: a meeting, a reminder, anything that isn't a lesson. */
export type TeacherNote = {
  id: string;
  /** "YYYY-MM-DD", local. */
  date: string;
  /** "HH:MM", local; empty for a note for the whole day. */
  time: string;
  text: string;
};

/** Kept in this browser only for now (not in the database yet), apart from the lessons' data. */
const STORAGE_KEY = "kids-english.teacher-notes";
const CHANGE_EVENT = "kids-english:teacher-notes";
const NO_NOTES: TeacherNote[] = [];

let cachedRaw: string | null = null;
let cachedNotes: TeacherNote[] = NO_NOTES;

const isNote = (value: unknown): value is TeacherNote =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  "date" in value &&
  "text" in value;

const readNotes = () => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedNotes;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedNotes = Array.isArray(parsed)
      ? parsed
          .filter(isNote)
          .map((note) => ({ ...note, time: note.time ?? "" }))
      : NO_NOTES;
  } catch {
    cachedNotes = NO_NOTES;
  }
  return cachedNotes;
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

export const useTeacherNotes = () =>
  useSyncExternalStore(subscribe, readNotes, () => NO_NOTES);

const writeNotes = (notes: TeacherNote[]) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

/** Adds the note, or replaces the one with the same id. */
export const saveTeacherNote = (note: TeacherNote) => {
  const others = readNotes().filter((item) => item.id !== note.id);
  writeNotes([...others, note]);
};

export const deleteTeacherNote = (id: string) =>
  writeNotes(readNotes().filter((note) => note.id !== id));
