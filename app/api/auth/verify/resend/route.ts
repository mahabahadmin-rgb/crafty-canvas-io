import { NextResponse } from "next/server";
import { z } from "zod";
import { pendingEmailFromCookieHeader, resendMahabahVerificationCode } from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";

const schema = z.object({ email: z.string().trim().email().max(320).optional() });

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => ({})));
  if (!result.success) return NextResponse.json({ error: "البريد الإلكتروني غير صحيح" }, { status: 400 });

  const email = result.data.email ?? pendingEmailFromCookieHeader(request.headers.get("cookie"));
  if (!email) {
    return NextResponse.json({ error: "أدخل بريدك الإلكتروني لإعادة إرسال الرمز", errorCode: "email_required" }, { status: 400 });
  }

  try {
    await resendMahabahVerificationCode(email);
    return NextResponse.json({ ok: true, message: "إذا كان الحساب بانتظار التأكيد فسيصلك رمز جديد خلال دقائق." });
  } catch (error) {
    return NextResponse.json(routeErrorBody(error, "تعذر إعادة إرسال الرمز"), { status: 429 });
  }
}
