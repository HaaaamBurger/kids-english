"use client";

import { readTeacherState, setTeacherTasks, useTeacherState } from "./teacher-store";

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

const NO_TASKS: TeacherTask[] = [];

/** Kept with the teacher's settings on the backend, like the calendar notes. */
export const useTeacherTasks = () => useTeacherState().teacherTasks ?? NO_TASKS;

const currentTasks = () => readTeacherState().teacherTasks ?? NO_TASKS;

/** Adds the task, or replaces the one with the same id in its place. */
export const saveTeacherTask = (task: TeacherTask) => {
  const tasks = currentTasks();
  setTeacherTasks(
    tasks.some((item) => item.id === task.id)
      ? tasks.map((item) => (item.id === task.id ? task : item))
      : [...tasks, task],
  );
};

/** Ticking a task off removes it. */
export const finishTeacherTask = (id: string) =>
  setTeacherTasks(currentTasks().filter((task) => task.id !== id));
