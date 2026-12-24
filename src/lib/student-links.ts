"use client";

import { getSupabase } from "./supabase";
import { setStudentLinkToken } from "./teacher-store";

/** 32 unguessable URL-safe characters. */
const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

export const personalLinkFor = (linkToken: string) =>
  `${window.location.origin}/s/${linkToken}`;

/**
 * Makes a new personal link for a child. The old link stops working and every device that
 * used it is signed out of the child's world, so a lost or shared link can be "changed".
 */
export const renewStudentLink = async (studentId: string) => {
  const supabase = getSupabase();
  if (!supabase) throw new Error("База не підключена");
  const token = randomToken();
  const { error } = await supabase
    .from("students")
    .update({ link_token: token })
    .eq("id", studentId);
  if (error) throw new Error(error.message);
  const { error: devicesError } = await supabase
    .from("student_devices")
    .delete()
    .eq("student_id", studentId);
  if (devicesError) throw new Error(devicesError.message);
  setStudentLinkToken(studentId, token);
  return token;
};
