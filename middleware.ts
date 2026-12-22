import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

const REFRESH_WINDOW_SECONDS = 5 * 60;
const REFRESH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const MAHABAH_AUTH_COOKIES = {
  accessToken: "mahabah_access_token",
  refreshToken: "mahabah_refresh_token",
} as const;

function tokenExpiresSoon(accessToken?: string) {
  if (!accessToken) return true;

  const [, payload] = accessToken.split(".");
  if (!payload) return true;

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const parsed = JSON.parse(atob(padded)) as { exp?: unknown };
    const expiresAt = typeof parsed.exp === "number" ? parsed.exp : 0;
    return expiresAt <= Math.floor(Date.now() / 1000) + REFRESH_WINDOW_SECONDS;
  } catch {
    return true;
  }
}

type RefreshOutcome =
  | { kind: "unchanged" }
  | { kind: "refreshed"; accessToken: string; refreshToken: string }
  | { kind: "invalid" };

async function refreshIfNeeded(request: NextRequest): Promise<RefreshOutcome> {
  const accessToken = request.cookies.get(MAHABAH_AUTH_COOKIES.accessToken)?.value;
  const refreshToken = request.cookies.get(MAHABAH_AUTH_COOKIES.refreshToken)?.value;
  if (!refreshToken || refreshToken.startsWith("dev-admin:")) return { kind: "unchanged" };
  if (!tokenExpiresSoon(accessToken)) return { kind: "unchanged" };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return { kind: "unchanged" };

  const supabase = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  try {
    const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) {
      // Revoked / unknown / already-used refresh token: the session is dead.
      // Network or 5xx errors keep the cookies so the next request can retry.
      const status = error?.status ?? 0;
      return status >= 400 && status < 500 ? { kind: "invalid" } : { kind: "unchanged" };
    }
    return { kind: "refreshed", accessToken: data.session.access_token, refreshToken: data.session.refresh_token };
  } catch {
    return { kind: "unchanged" };
  }
}

export async function middleware(request: NextRequest) {
  // One canonical host: www.mahabah.sa would otherwise serve a duplicate copy.
  if (request.headers.get("host")?.toLowerCase() === "www.mahabah.sa") {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, "https://mahabah.sa");
    return NextResponse.redirect(target, 308);
  }

  const outcome = await refreshIfNeeded(request);
  if (outcome.kind === "unchanged") return NextResponse.next();

  // Forward the new state to the route handler / server component handling
  // THIS request, and persist it in the browser via the response.
  if (outcome.kind === "refreshed") {
    request.cookies.set(MAHABAH_AUTH_COOKIES.accessToken, outcome.accessToken);
    request.cookies.set(MAHABAH_AUTH_COOKIES.refreshToken, outcome.refreshToken);
  } else {
    request.cookies.delete(MAHABAH_AUTH_COOKIES.accessToken);
    request.cookies.delete(MAHABAH_AUTH_COOKIES.refreshToken);
  }

  const response = NextResponse.next({ request: { headers: request.headers } });
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE,
  };

  if (outcome.kind === "refreshed") {
    response.cookies.set(MAHABAH_AUTH_COOKIES.accessToken, outcome.accessToken, cookieOptions);
    response.cookies.set(MAHABAH_AUTH_COOKIES.refreshToken, outcome.refreshToken, cookieOptions);
  } else {
    response.cookies.delete(MAHABAH_AUTH_COOKIES.accessToken);
    response.cookies.delete(MAHABAH_AUTH_COOKIES.refreshToken);
  }
  return response;
}

export const config = {
  // Every page and API route (session-aware), but not static assets.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|brand/|images/|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
