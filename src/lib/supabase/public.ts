import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Creates a stateless, cookie-free Supabase client for public read-only catalog queries
 * (`products`, `categories`, `subcategories`, `banners`).
 * Safe to call inside Next.js 16 `"use cache"` functions.
 */
export function createPublicClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment."
    );
  }

  return createSupabaseClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
