import { NextResponse } from "next/server";
import { z } from "zod";
import {
  MahabahAuthError,
  loginMahabahAccount,
  sendVerificationCodeForLogin,
  setMahabahAuthCookies,
  setMahabahPendingEmailCookie,
} from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";

const schema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) {
    return NextResponse.json({ error: "بيانات الدخول غير مكتملة", issues: result.error.flatten() }, { status: 400 });
  }

  try {
    const login = await loginMahabahAccount(result.data);
    const { session, ...body } = login;
    if (body.persisted && !body.authenticated && body.message === "account_suspended") {
      return NextResponse.json({ ...body, errorCode: "account_suspended", error: "تم إيقاف الحساب. يرجى التواصل مع الدعم الفني." }, { status: 403 });
    }
    if (body.persisted && !body.authenticated && body.message === "auth_session_missing") {
      return NextResponse.json({ ...body, error: "تعذر إنشاء جلسة دخول. أعد المحاولة." }, { status: 401 });
    }
    if (!body.persisted || !body.authenticated || !session) {
      return NextResponse.json({ ...body, error: "الاتصال بالخادم غير مكتمل، لا يمكن تسجيل الدخول حالياً" }, { status: 503 });
    }
    const response = NextResponse.json({ ...body, message: "تم تسجيل الدخول بنجاح" });
    setMahabahAuthCookies(response, session);
    return response;
  } catch (error) {
    // Correct password but unconfirmed email: send a fresh code and route the
    // person to the verification screen.
    if (error instanceof MahabahAuthError && error.code === "email_not_confirmed") {
      await sendVerificationCodeForLogin(result.data.email);
      const response = NextResponse.json({
        ...routeErrorBody(error, "لم يتم تأكيد البريد الإلكتروني بعد"),
        redirect: "/auth/verify",
      }, { status: 403 });
      setMahabahPendingEmailCookie(response, result.data.email);
      return response;
    }
    const body = routeErrorBody(error, "تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.");
    const status = body.errorCode === "over_request_rate_limit" ? 429 : 401;
    return NextResponse.json(body, { status });
  }
}
