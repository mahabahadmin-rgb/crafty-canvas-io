import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The service-role client holds no user session (persistSession: false), so a
// single shared instance is safe.
let adminClient: SupabaseClient | null = null;

export function getSupabaseStatus() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicConfigured = Boolean(url && anonKey);
  const adminConfigured = Boolean(url && serviceKey);
  const missing = [
    !url ? "NEXT_PUBLIC_SUPABASE_URL" : "",
    !anonKey ? "NEXT_PUBLIC_SUPABASE_ANON_KEY" : "",
    !serviceKey ? "SUPABASE_SERVICE_ROLE_KEY" : "",
  ].filter(Boolean);

  return {
    configured: missing.length === 0,
    publicConfigured,
    adminConfigured,
    missing,
  };
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) return null;
  if (!adminClient) {
    adminClient = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}

/**
 * Returns a NEW anon-key client on every call.
 *
 * Auth calls such as signInWithPassword / verifyOtp / refreshSession store the
 * resulting session on the client instance. Sharing one instance across
 * concurrent requests would let one user's session bleed into another
 * request, so this client must never be cached.
 */
export function getSupabasePublic(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * When true, new accounts must confirm their email with a one-time code
 * before they can sign in. Enable only after a real SMTP provider is
 * configured in Supabase Auth (the built-in mailer is heavily rate limited).
 */
export function emailVerificationRequired() {
  return process.env.MAHABAH_EMAIL_VERIFICATION === "required";
}
