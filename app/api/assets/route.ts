import { NextResponse } from "next/server";
import { getMahabahAuthContext } from "@/lib/supabase/auth";
import { GUEST_VISIBLE_ASSET_STATUS, getAssets, supabaseRuntimeState } from "@/lib/supabase/mahabah";

export { POST } from "@/app/api/submit-asset/route";

export async function GET(request: Request) {
  const actor = await getMahabahAuthContext(request);
  const result = await getAssets();
  const data = actor
    ? result.data
    : result.data
      .filter((asset) => asset.statusAr === GUEST_VISIBLE_ASSET_STATUS)
      .map(({ statusAr: _statusAr, ...asset }) => asset);
  return NextResponse.json({ data, source: result.source, supabase: supabaseRuntimeState() });
}
