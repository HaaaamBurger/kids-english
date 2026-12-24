import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
  Server-only connection with the secret key: it skips the database rules, so it is used
  only in API routes for trusted steps (tying a child's device to their personal link).
  Never import this from a component.
*/

let admin: SupabaseClient | null = null;

export const getAdminSupabase = (): SupabaseClient | null => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return null;
  admin ??= createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
};

/** The anonymous child device that sent this request, from its "Bearer" access token. */
export const anonymousUserFrom = async (request: Request) => {
  const supabase = getAdminSupabase();
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");
  if (!supabase || !token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user?.is_anonymous) return null;
  return data.user;
};

/** 32 random characters for a personal link: unguessable, fine in a URL. */
export const newLinkToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Buffer.from(bytes).toString("base64url");
};

/**
 * Paid or rate-limited routes (AI, photo search) answer only the signed-in teacher.
 * Without the database the app runs on the teacher's own computer, so there is no one to check.
 */
export const isTeacherRequest = async (request: Request) => {
  const supabase = getAdminSupabase();
  if (!supabase) return true;
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const { data, error } = await supabase.auth.getUser(token);
  return !error && Boolean(data.user) && !data.user?.is_anonymous;
};

export const TEACHER_ONLY_MESSAGE =
  "Це може лише вчителька. Увійдіть у кабінет ще раз.";
