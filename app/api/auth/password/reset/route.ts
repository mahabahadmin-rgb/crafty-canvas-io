import { NextResponse } from "next/server";
import { z } from "zod";
import { resetMahabahPasswordWithCode, setMahabahAuthCookies } from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";
import { PASSWORD_RULES_AR, passwordSchema } from "@/lib/validation/password";

const schema = z.object({
  email: z.string().trim().email().max(320),
  code: z.string().trim().regex(/^\d{6,8}$/),
  password: passwordSchema,
  type: z.enum(["recovery", "invite"]).default("recovery"),
});

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) {
    const issues = result.error.flatten();
    const error = issues.fieldErrors.password ? `كلمة المرور يجب أن تكون ${PASSWORD_RULES_AR}` : "تحقق من البريد والرمز وكلمة المرور الجديدة";
    return NextResponse.json({ error, issues }, { status: 400 });
  }

  try {
    const reset = await resetMahabahPasswordWithCode(result.data);
    if (!reset.persisted) {
      return NextResponse.json({ ...reset, error: "الاتصال بالخادم غير مكتمل حالياً" }, { status: 503 });
    }
    const { session, ...body } = reset as typeof reset & { session?: Parameters<typeof setMahabahAuthCookies>[1] };
    const response = NextResponse.json({ ...body, message: "تم تعيين كلمة المرور الجديدة" });
    setMahabahAuthCookies(response, session);
    return response;
  } catch (error) {
    const body = routeErrorBody(error, "تعذر تعيين كلمة المرور. تحقق من الرمز وأعد المحاولة.");
    return NextResponse.json(body, { status: body.errorCode === "over_request_rate_limit" ? 429 : 400 });
  }
}
