"use client";

import { getSupabase, isDatabaseConfigured } from "./supabase";

/** The signed-in teacher's token for the app's own paid routes (AI, photo search). */
export const teacherAuthHeaders = async (): Promise<Record<string, string>> => {
  if (!isDatabaseConfigured) return {};
  const { data } = (await getSupabase()?.auth.getSession()) ?? { data: null };
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
};
