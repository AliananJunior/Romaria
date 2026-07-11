"use client";

import { createBrowserClient } from "@supabase/ssr";

// client pro browser — usa a anon key, então RLS manda em tudo que ele consegue ver
export function criarSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
