import { NextResponse } from "next/server";
import { clearMahabahAuthCookies, signOutMahabahSessionFromCookieHeader } from "@/lib/supabase/auth";

// Next.js <Link> prefetches (and browser speculative loads) issue GET requests
// to this URL without the user clicking. Those must never end the session.
function isPrefetch(request: Request) {
  const headers = request.headers;
  const purpose = `${headers.get("purpose") ?? ""} ${headers.get("sec-purpose") ?? ""}`.toLowerCase();
  return headers.has("next-router-prefetch") || headers.has("rsc") || purpose.includes("prefetch");
}

async function logout(request: Request) {
  await signOutMahabahSessionFromCookieHeader(request.headers.get("cookie"));
  const response = NextResponse.redirect(new URL("/auth/login", request.url), { status: 303 });
  clearMahabahAuthCookies(response);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: Request) {
  if (isPrefetch(request)) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return logout(request);
}

export async function POST(request: Request) {
  return logout(request);
}
