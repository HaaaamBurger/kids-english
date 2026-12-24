"use client";

import { useSyncExternalStore } from "react";

/** The name the teacher typed for herself, kept in this browser only (not in the database yet). */
const STORAGE_KEY = "kids-english.teacher-name";
const CHANGE_EVENT = "kids-english:teacher-name";

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const readName = () => window.localStorage.getItem(STORAGE_KEY) ?? "";

export const useSavedTeacherName = () => useSyncExternalStore(subscribe, readName, () => "");

export const saveTeacherName = (name: string) => {
  const trimmed = name.trim();
  if (trimmed) window.localStorage.setItem(STORAGE_KEY, trimmed);
  else window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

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
