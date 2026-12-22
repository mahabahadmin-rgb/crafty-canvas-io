import { NextResponse } from "next/server";
import { getMahabahAuthContext } from "@/lib/supabase/auth";
import { GUEST_VISIBLE_ASSET_STATUS, getAssetBySlug } from "@/lib/supabase/mahabah";
import { decodeSlug } from "@/lib/utils";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const result = await getAssetBySlug(slug);
  if (result.error) return NextResponse.json({ ...result, error: "تعذر تحميل بيانات الأصل العقاري" }, { status: 502 });
  if (!result.data) return NextResponse.json({ ...result, error: "الأصل غير موجود" }, { status: 404 });

  const actor = await getMahabahAuthContext(request);
  if (!actor) {
    if (result.data.statusAr !== GUEST_VISIBLE_ASSET_STATUS) {
      return NextResponse.json({ ...result, data: null, error: "الأصل غير موجود" }, { status: 404 });
    }
    const { statusAr: _statusAr, ...data } = result.data;
    return NextResponse.json({ ...result, data });
  }

  return NextResponse.json(result);
}
