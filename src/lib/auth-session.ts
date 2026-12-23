"use client";

import { useSyncExternalStore } from "react";
import {
  confirmPasswordReset,
  fetchAccount,
  logOutSession,
  signInWithPassword,
  signUpTeacherAccount,
  verifyEmailToken,
  type Credentials,
} from "./backend/auth-api";
import { BackendError, isBackendErrorWithCode } from "./backend/backend-client";
import {
  BACKEND_ERROR_CODES,
  HTTP_STATUS,
  STUDENT_ROLE,
  TEACHER_ROLES,
} from "./backend/backend-config";
import type { AccountResponse } from "./backend/backend-types";
import { loadProgressState, loadState } from "./backend/state-loader";
import { createPusher } from "./db-sync";
import { importLegacyGear } from "./gear-store";
import { writeStudentSession } from "./student-session";
import { applyChildResults, enterRemoteMode, leaveRemoteMode } from "./teacher-store";

/*
  Who is signed in on this device. A teacher signs in with email and password; a child's device
  is signed in by the backend when it opens the child's personal link (or joins with the group
  code). Once known, the data is loaded from the backend and the screens use it.
*/

export type AuthState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "teacher"; userId: string; email: string }
  | { status: "child"; userId: string; studentId: string; groupId: string }
  /** A child's device whose personal link was renewed: it must open the new link. */
  | { status: "child-unlinked" }
  | { status: "error"; message: string };

const initialState: AuthState = { status: "loading" };

let state: AuthState = initialState;
let started = false;
const listeners = new Set<() => void>();

const set = (next: AuthState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const loadChild = async (account: AccountResponse, studentId: string) => {
  const data = await loadState();
  const groupId = data.students.find((student) => student.id === studentId)?.groupId ?? "";
  writeStudentSession(groupId, studentId);
  enterRemoteMode(data, createPusher("child", data));
  importLegacyGear(studentId);
  set({ status: "child", userId: account.id, studentId, groupId });
};

const loadTeacher = async (account: AccountResponse) => {
  const data = await loadState();
  const pusher = createPusher("teacher", data);
  enterRemoteMode(data, pusher);
  set({ status: "teacher", userId: account.id, email: account.email ?? "" });
  watchChildResults(account.id, pusher);
};

/** How often the teacher's open cabinet looks for children's new answers. */
const CHILD_RESULTS_EVERY_MS = 60_000;
let stopWatching: (() => void) | null = null;

/**
 * Children answer from their own devices, so the teacher's cabinet fetches their results
 * again when she comes back to the tab and every minute; otherwise only a full reload shows them.
 */
const watchChildResults = (userId: string, pusher: ReturnType<typeof createPusher>) => {
  stopWatching?.();
  let busy = false;
  const refresh = async () => {
    const stillHers = state.status === "teacher" && state.userId === userId;
    if (!stillHers) return stop();
    if (busy || document.visibilityState !== "visible" || !pusher.idle()) return;
    busy = true;
    const pushesBefore = pusher.pushesStarted();
    try {
      const results = await loadProgressState();
      // A save started meanwhile may hold newer data than this fetch: wait for the next round.
      if (pusher.pushesStarted() !== pushesBefore || !pusher.idle()) return;
      pusher.adopt(results);
      applyChildResults(results);
    } catch {
      // Offline or the backend is busy: the next round tries again.
    } finally {
      busy = false;
    }
  };
  const onVisible = () => void refresh();
  const timer = window.setInterval(onVisible, CHILD_RESULTS_EVERY_MS);
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  const stop = () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
    stopWatching = null;
  };
  stopWatching = stop;
};

const isTeacherAccount = (account: AccountResponse) => TEACHER_ROLES.includes(account.role);

const loadAccount = async (account: AccountResponse) => {
  if (account.role === STUDENT_ROLE && account.studentId) {
    await loadChild(account, account.studentId);
    return;
  }
  if (isTeacherAccount(account)) {
    await loadTeacher(account);
    return;
  }
  set({ status: "signed-out" });
};

const signedOutStateFor = (error: unknown): AuthState =>
  isBackendErrorWithCode(error, BACKEND_ERROR_CODES.deviceRevoked)
    ? { status: "child-unlinked" }
    : { status: "signed-out" };

const isUnauthorized = (error: unknown) =>
  error instanceof BackendError && error.status === HTTP_STATUS.unauthorized;

const errorMessageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Не вдалося завантажити дані";

/** Asks the backend who this device is and loads what they may see. */
const loadSession = async () => {
  set({ status: "loading" });
  try {
    await loadAccount(await fetchAccount());
  } catch (error) {
    leaveRemoteMode();
    set(isUnauthorized(error) ? signedOutStateFor(error) : { status: "error", message: errorMessageOf(error) });
  }
};

const start = () => {
  if (started) return;
  started = true;
  void loadSession();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  start();
  return () => listeners.delete(listener);
};

export const useAuth = () => useSyncExternalStore(subscribe, () => state, () => initialState);

export const signInTeacher = async (credentials: Credentials) => {
  await signInWithPassword(credentials);
  await loadSession();
};

/** No session yet: the account opens from the link the backend emails to the teacher. */
export const signUpTeacher = async (credentials: Credentials) => {
  await signUpTeacherAccount(credentials);
};

export const verifyEmailAndSignIn = async (token: string) => {
  await verifyEmailToken(token);
  await loadSession();
};

export const resetPasswordAndSignIn = async (token: string, password: string) => {
  await confirmPasswordReset(token, password);
  await loadSession();
};

export const signOut = async () => {
  stopWatching?.();
  await logOutSession().catch(() => undefined);
  leaveRemoteMode();
  set({ status: "signed-out" });
};

/** After joining or opening a personal link: the backend signed this device in, load the child's world. */
export const reloadSession = () => loadSession();
