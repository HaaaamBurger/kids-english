"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
  The browser's connection to Supabase. The publishable key is meant to be public:
  what each person may read or change is decided by the database rules (RLS).
  Without the keys in .env.local the app keeps working from this browser's storage.
*/

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

export const isDatabaseConfigured = Boolean(url && key);

export const getSupabase = (): SupabaseClient | null => {
  if (!url || !key || typeof window === "undefined") return null;
  client ??= createClient(url, key, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      detectSessionInUrl: true,
      autoRefreshToken: true,
    },
  });
  return client;
};
