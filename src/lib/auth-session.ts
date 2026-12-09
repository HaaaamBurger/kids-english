"use client";

import { useSyncExternalStore } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { createPusher, loadState } from "./db-sync";
import { writeStudentSession } from "./student-session";
import { getSupabase, isDatabaseConfigured } from "./supabase";
import { enterRemoteMode, leaveRemoteMode } from "./teacher-store";

/*
  Who is signed in on this device. A teacher signs in with an email link; a child's device
  signs in anonymously and is tied to the child by their personal link (or by joining with
  the group code). Once known, the data is loaded from the database and the screens use it.
*/

export type AuthState =
  | { status: "local" }
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "teacher"; userId: string; email: string }
  | { status: "child"; userId: string; studentId: string; groupId: string }
  /** A child's device that isn't tied to any child yet (or whose link was renewed). */
  | { status: "child-unlinked"; userId: string }
  | { status: "error"; message: string };

let state: AuthState = isDatabaseConfigured
  ? { status: "loading" }
  : { status: "local" };
let loadedFor: string | null = null;
let started = false;
const listeners = new Set<() => void>();

const set = (next: AuthState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const loadChild = async (supabase: SupabaseClient, userId: string) => {
  const [{ data: studentId }, { data: teacherId }] = await Promise.all([
    supabase.rpc("current_student_id"),
    supabase.rpc("current_student_teacher"),
  ]);
  if (typeof studentId !== "string" || typeof teacherId !== "string") {
    leaveRemoteMode();
    set({ status: "child-unlinked", userId });
    return;
  }
  const data = await loadState(supabase);
  const groupId =
    data.students.find((student) => student.id === studentId)?.groupId ?? "";
  writeStudentSession(groupId, studentId);
  enterRemoteMode(
    data,
    createPusher(supabase, { teacherId, role: "child" }, data),
  );
  set({ status: "child", userId, studentId, groupId });
};

const loadTeacher = async (
  supabase: SupabaseClient,
  userId: string,
  email: string,
) => {
  const data = await loadState(supabase);
  enterRemoteMode(
    data,
    createPusher(supabase, { teacherId: userId, role: "teacher" }, data),
  );
  set({ status: "teacher", userId, email });
};

const handleSession = async (session: Session | null, force = false) => {
  const supabase = getSupabase();
  if (!supabase) return;
  if (!session) {
    loadedFor = null;
    leaveRemoteMode();
    set({ status: "signed-out" });
    return;
  }
  const { user } = session;
  if (loadedFor === user.id && !force) return;
  loadedFor = user.id;
  set({ status: "loading" });
  try {
    if (user.is_anonymous) await loadChild(supabase, user.id);
    else await loadTeacher(supabase, user.id, user.email ?? "");
  } catch (error) {
    loadedFor = null;
    set({
      status: "error",
      message:
        error instanceof Error ? error.message : "Не вдалося завантажити дані",
    });
  }
};

const start = () => {
  if (started) return;
  started = true;
  const supabase = getSupabase();
  if (!supabase) {
    set({ status: "local" });
    return;
  }
  supabase.auth.onAuthStateChange((_event, session) => {
    // Run outside the auth callback: Supabase warns against awaiting inside it.
    window.setTimeout(() => void handleSession(session), 0);
  });
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  start();
  return () => listeners.delete(listener);
};

const serverState: AuthState = isDatabaseConfigured
  ? { status: "loading" }
  : { status: "local" };

export const useAuth = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );

/** Sends the sign-in link; the email opens /teacher in this browser and signs her in. */
export const sendTeacherLink = async (email: string) => {
  const supabase = getSupabase();
  if (!supabase) throw new Error("База не підключена");
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/teacher` },
  });
  if (error) throw error;
};

export const signOut = async () => {
  await getSupabase()?.auth.signOut();
};

/**
 * A child's device: signs in anonymously if needed and returns the access token for the
 * join / claim requests. A teacher signed in here is not replaced: she must use another browser.
 */
export const childAccessToken = async () => {
  const supabase = getSupabase();
  if (!supabase) throw new Error("База не підключена");
  const { data } = await supabase.auth.getSession();
  if (data.session && !data.session.user.is_anonymous) {
    throw new Error("teacher-signed-in");
  }
  if (data.session) return data.session.access_token;
  const { data: created, error } = await supabase.auth.signInAnonymously();
  if (error || !created.session)
    throw new Error(error?.message ?? "Не вдалося увійти");
  return created.session.access_token;
};

/** After joining or opening a link: load the child's world for this device. */
export const reloadChild = async () => {
  const supabase = getSupabase();
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  await handleSession(data.session, true);
};
