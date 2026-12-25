import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearMahabahPendingEmailCookie,
  pendingEmailFromCookieHeader,
  setMahabahAuthCookies,
  verifyMahabahEmailCode,
} from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";

const schema = z.object({
  email: z.string().trim().email().max(320).optional(),
  code: z.string().trim().regex(/^\d{6,8}$/),
});

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) {
    return NextResponse.json({ error: "رمز التحقق غير مكتمل", issues: result.error.flatten() }, { status: 400 });
  }

  const email = result.data.email ?? pendingEmailFromCookieHeader(request.headers.get("cookie"));
  if (!email) {
    return NextResponse.json({ error: "أدخل بريدك الإلكتروني مع رمز التحقق", errorCode: "email_required" }, { status: 400 });
  }

  try {
    const verification = await verifyMahabahEmailCode(email, result.data.code);
    if (!verification.persisted) {
      return NextResponse.json({ ...verification, error: "الاتصال بالخادم غير مكتمل، لا يمكن تأكيد الرمز حالياً" }, { status: 503 });
    }
    const { session, ...body } = verification as typeof verification & { session?: Parameters<typeof setMahabahAuthCookies>[1] };
    const response = NextResponse.json({ ...body, message: "تم تأكيد البريد الإلكتروني" });
    setMahabahAuthCookies(response, session);
    clearMahabahPendingEmailCookie(response);
    return response;
  } catch (error) {
    const body = routeErrorBody(error, "رمز التحقق غير صحيح أو انتهت صلاحيته");
    return NextResponse.json(body, { status: body.errorCode === "over_request_rate_limit" ? 429 : 400 });
  }
}
