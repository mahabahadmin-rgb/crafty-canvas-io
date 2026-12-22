import { NextResponse } from "next/server";
import { getContributionBySlug } from "@/lib/supabase/mahabah";
import { decodeSlug } from "@/lib/utils";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const result = await getContributionBySlug(slug);
  if (result.error) return NextResponse.json({ ...result, error: "تعذر تحميل بيانات المساهمة العقارية" }, { status: 502 });
  if (!result.data) return NextResponse.json({ ...result, error: "المساهمة غير موجودة" }, { status: 404 });
  return NextResponse.json(result);
}
