const knownRouteErrors: Record<string, string> = {
  invoice_not_created: "تعذر إنشاء سجل الفاتورة في قاعدة البيانات",
  payment_not_created: "تعذر إنشاء سجل عملية الدفع في قاعدة البيانات",
  document_not_created: "تعذر إنشاء سجل المستند في قاعدة البيانات",
  message_not_created: "تعذر إنشاء سجل الرسالة في قاعدة البيانات",
  support_ticket_not_created: "تعذر إنشاء سجل تذكرة الدعم في قاعدة البيانات",
  admin_notification_not_created: "تعذر إنشاء سجلات الإشعار في قاعدة البيانات",
  auth_required: "يجب تسجيل الدخول للمتابعة",
  invalid_credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  email_not_confirmed: "لم يتم تأكيد البريد الإلكتروني بعد. أدخل رمز التحقق المرسل إلى بريدك.",
  email_exists: "البريد الإلكتروني مسجل مسبقاً",
  weak_password: "كلمة المرور ضعيفة: 8 أحرف على الأقل وتتضمن حرفاً كبيراً وحرفاً صغيراً ورقماً",
  otp_expired: "رمز التحقق غير صحيح أو انتهت صلاحيته",
  invalid_code: "رمز التحقق غير صحيح",
  over_email_send_rate_limit: "تم إرسال عدة رسائل مؤخراً. انتظر قليلاً ثم أعد المحاولة.",
  over_request_rate_limit: "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.",
  verification_email_not_sent: "تعذر إرسال رمز التحقق. حاول مرة أخرى لاحقاً.",
  account_suspended: "تم إيقاف الحساب. يرجى التواصل مع الدعم الفني.",
  payments_disabled: "الدفع الإلكتروني غير متاح حالياً، سيتم تفعيل بوابة الدفع قريباً",
};

// Raw database/auth messages are useful while developing but must not reach
// end users in production (they leak internals and are not localized).
const exposeErrorDetail = process.env.NODE_ENV !== "production";

function knownMessage(message: unknown) {
  if (typeof message !== "string") return undefined;
  return knownRouteErrors[message.trim()];
}

function errorCode(error: unknown) {
  if (typeof error !== "object" || error === null) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" && code.trim() ? code.trim() : undefined;
}

export function routeErrorBody(error: unknown, fallback: string) {
  const code = errorCode(error);

  if (error instanceof Error && error.message.trim()) {
    return {
      error: knownMessage(code) ?? knownMessage(error.message) ?? fallback,
      // Machine-readable code for clients. Named errorCode (not code) because
      // existing UI helpers concatenate `code` into the visible message.
      errorCode: code,
      detail: exposeErrorDetail ? error.message : undefined,
    };
  }

  if (typeof error === "object" && error !== null) {
    const record = error as { message?: unknown; details?: unknown; hint?: unknown };
    const detail = typeof record.message === "string" && record.message.trim() ? record.message : undefined;
    return {
      error: knownMessage(code) ?? knownMessage(record.message) ?? fallback,
      errorCode: code,
      detail: exposeErrorDetail ? detail : undefined,
      details: exposeErrorDetail && typeof record.details === "string" && record.details.trim() ? record.details : undefined,
      hint: exposeErrorDetail && typeof record.hint === "string" && record.hint.trim() ? record.hint : undefined,
    };
  }

  return { error: fallback };
}
