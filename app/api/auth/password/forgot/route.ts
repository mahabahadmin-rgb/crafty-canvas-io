import { NextResponse } from "next/server";
import { z } from "zod";
import { requestMahabahPasswordReset } from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";

const schema = z.object({ email: z.string().trim().email().max(320) });

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) return NextResponse.json({ error: "أدخل بريداً إلكترونياً صحيحاً" }, { status: 400 });

  try {
    await requestMahabahPasswordReset(result.data.email);
    // Same answer whether or not the account exists (no account enumeration).
    return NextResponse.json({
      ok: true,
      message: "إذا كان البريد مسجلاً لدينا فسيصلك رمز لإعادة تعيين كلمة المرور.",
      redirect: `/auth/reset?email=${encodeURIComponent(result.data.email.trim().toLowerCase())}`,
    });
  } catch (error) {
    return NextResponse.json(routeErrorBody(error, "تعذر إرسال رمز إعادة التعيين"), { status: 429 });
  }
}
