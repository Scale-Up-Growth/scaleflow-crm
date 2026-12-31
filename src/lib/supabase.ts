import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://jldvzwgjmqfqgrmhhkzr.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_pkpiEzdMaHYfYTwR0mfrbQ_d8wvPwPI";

export const OWNER_EMAIL = (
  process.env.NEXT_PUBLIC_OWNER_EMAIL || "scaleupgrowthofficial@gmail.com"
)
  .trim()
  .toLowerCase();

const rawEnvUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const rawEnvKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

const supabaseUrl =
  rawEnvUrl.startsWith("https://") && !rawEnvUrl.includes("your-project")
    ? rawEnvUrl
    : DEFAULT_SUPABASE_URL;

const supabaseAnonKey =
  rawEnvKey.length >= 40 && !rawEnvKey.includes("your-publishable")
    ? rawEnvKey
    : DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
