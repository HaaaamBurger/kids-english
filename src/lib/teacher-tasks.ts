"use client";

import { useSyncExternalStore } from "react";

/** A teacher's own to-do on the home page, next to the ones the app finds for her. */
export type TeacherTask = {
  id: string;
  text: string;
  /** The group it is about, if any. */
  groupId?: string;
  /** "YYYY-MM-DD", local; by when it should be done. */
  dueDate?: string;
  priority?: TaskPriority;
};

export type TaskPriority = "urgent" | "important" | "normal";

/** Kept in this browser only for now (not in the database yet), like the calendar notes. */
const STORAGE_KEY = "kids-english.teacher-tasks";
const CHANGE_EVENT = "kids-english:teacher-tasks";
const NO_TASKS: TeacherTask[] = [];

let cachedRaw: string | null = null;
let cachedTasks: TeacherTask[] = NO_TASKS;

const isTask = (value: unknown): value is TeacherTask =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "text" in value &&
  typeof value.text === "string";

const readTasks = () => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedTasks;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedTasks = Array.isArray(parsed) ? parsed.filter(isTask) : NO_TASKS;
  } catch {
    cachedTasks = NO_TASKS;
  }
  return cachedTasks;
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

export const useTeacherTasks = () =>
  useSyncExternalStore(subscribe, readTasks, () => NO_TASKS);

const writeTasks = (tasks: TeacherTask[]) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

/** Adds the task, or replaces the one with the same id in its place. */
export const saveTeacherTask = (task: TeacherTask) => {
  const tasks = readTasks();
  writeTasks(
    tasks.some((item) => item.id === task.id)
      ? tasks.map((item) => (item.id === task.id ? task : item))
      : [...tasks, task],
  );
};

/** Ticking a task off removes it. */
export const finishTeacherTask = (id: string) =>
  writeTasks(readTasks().filter((task) => task.id !== id));
