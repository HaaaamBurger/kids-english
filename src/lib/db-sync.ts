"use client";

import { useSyncExternalStore } from "react";
import { saveOwnAvatar, WRITERS, type Writer } from "./backend/state-writers";
import type { TeacherState } from "./teacher-store";

/*
  Moves the app's state between the screen and the backend. The screens keep using the same
  TeacherState; after every change we compare old and new and write only what changed.
*/

/** Who is saving: a teacher may write all her data, a child's device only its own results. */
export type SyncRole = "teacher" | "child";

const byKey = (writer: Writer<unknown>, state: TeacherState) =>
  new Map(writer.items(state).map((item) => [writer.key(item), item]));

const changedItems = (writer: Writer<unknown>, prev: TeacherState, next: TeacherState) => {
  const before = byKey(writer, prev);
  return writer
    .items(next)
    .filter((item) => JSON.stringify(before.get(writer.key(item))) !== JSON.stringify(item));
};

const removedItems = (writer: Writer<unknown>, prev: TeacherState, next: TeacherState) => {
  const after = byKey(writer, next);
  return writer.items(prev).filter((item) => !after.has(writer.key(item)));
};

/** Writes what changed between two states, one item after another; deletes children before parents. */
const pushChanges = async (prev: TeacherState, next: TeacherState, role: SyncRole) => {
  const writers = role === "child" ? WRITERS.filter((writer) => writer.childWrites) : WRITERS;
  if (role === "child") await pushOwnAvatar(prev, next);
  for (const writer of writers) {
    for (const item of changedItems(writer, prev, next)) await writer.save(item);
  }
  for (const writer of [...writers].reverse()) {
    for (const item of removedItems(writer, prev, next)) await writer.remove(item);
  }
};

const pushOwnAvatar = async (prev: TeacherState, next: TeacherState) => {
  for (const student of next.students) {
    const before = prev.students.find((item) => item.id === student.id);
    if (!before || JSON.stringify(before.avatar) === JSON.stringify(student.avatar)) continue;
    await saveOwnAvatar(student.avatar);
  }
};

// ---------- saving status, shown in the corner of the teacher's screens ----------

export type SyncStatus =
  { kind: "saved" } | { kind: "saving" } | { kind: "error"; message: string };

let status: SyncStatus = { kind: "saved" };
const statusListeners = new Set<() => void>();
const setStatus = (next: SyncStatus) => {
  status = next;
  statusListeners.forEach((listener) => listener());
};

export const useSyncStatus = () =>
  useSyncExternalStore(
    (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    () => status,
    () => status,
  );

let retryLast: (() => void) | null = null;

/** Tries again to save whatever didn't reach the backend. */
export const retrySync = () => retryLast?.();

/** What children's devices write; the teacher's screen fetches these again to see new answers. */
export type ChildResults = Pick<
  TeacherState,
  "completions" | "practices" | "legendaries" | "photoSubmissions" | "gearStates"
>;

/**
 * Changes are written one after another, in the order they were made. Each save compares
 * against what the backend last confirmed, so after a failed save the next one (or
 * "Повторити") also writes what was missed.
 */
export const createPusher = (role: SyncRole, initial: TeacherState) => {
  let confirmed = initial;
  let chain = Promise.resolve();
  let pending = 0;
  /** Counts pushes started, so a fetch that overlapped a save can be thrown away. */
  let started = 0;
  const push = (_prev: TeacherState, next: TeacherState) => {
    pending += 1;
    started += 1;
    setStatus({ kind: "saving" });
    retryLast = () => push(next, next);
    chain = chain
      .then(() => pushChanges(confirmed, next, role))
      .then(() => {
        confirmed = next;
        pending -= 1;
        if (pending === 0) setStatus({ kind: "saved" });
      })
      .catch((error: unknown) => {
        pending -= 1;
        setStatus({
          kind: "error",
          message: error instanceof Error ? error.message : "невідома помилка",
        });
      });
  };
  return Object.assign(push, {
    /** Nothing being saved now: safe to take in fresh rows from the backend. */
    idle: () => pending === 0,
    pushesStarted: () => started,
    /** Fresh rows from the backend are already saved: diff the next change against them. */
    adopt: (results: ChildResults) => {
      confirmed = { ...confirmed, ...results };
    },
  });
};
