import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../types";

// In the browser, rewrite the Supabase URL's host to whatever host served the
// page (window.location.hostname). This makes the app reachable from BOTH
// http://localhost:8010 and http://<lan-ip>:8010 — the local Supabase runs on
// the same host that served the app. Server-side (SSR / microservices) keeps
// the configured URL (127.0.0.1) untouched.
const resolveBrowserUrl = (configured?: string): string | undefined => {
  if (typeof window === "undefined" || !configured) return configured;
  try {
    const u = new URL(configured);
    u.hostname = window.location.hostname;
    return u.toString().replace(/\/$/, "");
  } catch {
    return configured;
  }
};

// Cache the browser client so every caller (auth, messages, voice presence…)
// shares ONE GoTrue + realtime connection. Multiple clients cause the
// "Multiple GoTrueClient instances" warning and can break realtime presence
// (each connection is a separate socket). Server-side keeps creating fresh
// clients per call (service_role, stateless) — window is undefined there.
let browserClient: SupabaseClient<Database> | null = null;

export const createSupabaseClient = (
  supabaseUrl?: string,
  supabaseKey?: string,
): SupabaseClient<Database> => {
  const isBrowser = typeof window !== "undefined";

  // In the browser with default args, reuse the singleton.
  if (isBrowser && !supabaseUrl && !supabaseKey && browserClient) {
    return browserClient;
  }

  const url =
    supabaseUrl ||
    // Browser: follow the page host so localhost + LAN IP both work.
    (isBrowser ? resolveBrowserUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) : undefined) ||
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    supabaseKey ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase URL or API key");
  }

  const client = createClient<Database>(url, key);
  if (isBrowser && !supabaseUrl && !supabaseKey) {
    browserClient = client;
  }
  return client;
};
