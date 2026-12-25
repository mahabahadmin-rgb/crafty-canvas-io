import { NextResponse } from "next/server";
import { z } from "zod";
import { registerMahabahAccount, setMahabahAuthCookies, setMahabahPendingEmailCookie } from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";
import { PASSWORD_RULES_AR, passwordSchema } from "@/lib/validation/password";

const schema = z.object({
  role: z.enum(["individual", "business"]),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320),
  password: passwordSchema,
  phone: z.string().trim().min(8).max(20).optional(),
  city: z.string().trim().max(80).optional(),
  organizationName: z.string().trim().max(160).optional(),
  commercialRegistration: z.string().trim().max(40).optional(),
  delegatedName: z.string().trim().max(120).optional(),
  acceptedTerms: z.boolean().refine(Boolean, "accepted_terms_required"),
});

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) {
    const issues = result.error.flatten();
    const error = issues.fieldErrors.password ? `كلمة المرور يجب أن تكون ${PASSWORD_RULES_AR}` : "بيانات التسجيل غير مكتملة";
    return NextResponse.json({ error, issues }, { status: 400 });
  }

  try {
    const registration = await registerMahabahAccount(result.data);
    const { session, ...body } = registration;
    if (!body.persisted) {
      return NextResponse.json({ ...body, error: "الاتصال بالخادم غير مكتمل، لا يمكن إنشاء الحساب حالياً" }, { status: 503 });
    }
    if ("verificationRequired" in body && body.verificationRequired) {
      const { pendingEmail, ...publicBody } = body as typeof body & { pendingEmail?: string };
      const response = NextResponse.json({
        ...publicBody,
        message: "تم إنشاء الحساب. أرسلنا رمز تحقق إلى بريدك الإلكتروني.",
      }, { status: 201 });
      if (pendingEmail) setMahabahPendingEmailCookie(response, pendingEmail);
      return response;
    }
    if (!session) {
      return NextResponse.json({
        ...body,
        redirect: "/auth/login",
        message: "تم إنشاء الحساب، سجّل الدخول للمتابعة",
      }, { status: 201 });
    }
    const response = NextResponse.json({ ...body, message: "تم إنشاء الحساب بنجاح" });
    setMahabahAuthCookies(response, session);
    return response;
  } catch (error) {
    const body = routeErrorBody(error, "تعذر إنشاء الحساب. حاول مرة أخرى.");
    const status = body.errorCode === "email_exists" ? 409 : body.errorCode === "weak_password" ? 400 : 500;
    return NextResponse.json(body, { status });
  }
}
