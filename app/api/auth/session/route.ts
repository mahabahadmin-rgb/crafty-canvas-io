import { NextResponse } from "next/server";
import { dashboardRedirect, getMahabahAuthContext } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

/** Lets the public header link to the dashboard for someone already signed in. */
export async function GET(request: Request) {
  const actor = await getMahabahAuthContext(request);
  return NextResponse.json(
    { dashboard: actor ? dashboardRedirect(actor.role) : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
