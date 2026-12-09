export type SupabasePublicEnv = {
  url: string;
  anonKey: string;
};

/** Read the public Supabase settings and fail with an actionable message. */
export function getSupabasePublicEnv(): SupabasePublicEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !anonKey && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(
      `Supabase is not configured. Add ${missing.join(" and ")} to .env.local, then restart the Next.js server.`,
    );
  }

  return { url: url!, anonKey: anonKey! };
}
