"use client";

import { backendRequest } from "./backend-client";
import type { TeacherState } from "../teacher-store";

/** One kind of item: how to list it in the state, recognise it, save it and remove it. */
export type Writer<T> = {
  items: (state: TeacherState) => T[];
  key: (item: T) => string;
  save: (item: T) => Promise<unknown>;
  remove: (item: T) => Promise<unknown>;
  /** A child's device may write these (its own results); everything else is the teacher's. */
  childWrites?: boolean;
};

export const writer = <T>(value: Writer<T>) => value as Writer<unknown>;

export const omit = <T extends object, K extends keyof T>(item: T, ...keys: K[]) => {
  const copy = { ...item };
  keys.forEach((key) => delete copy[key]);
  return copy as Omit<T, K>;
};

export const put = (path: string, body: unknown) => backendRequest(path, "PUT", body);
export const remove = (path: string) => backendRequest(path, "DELETE");
