import { NextResponse } from "next/server";
import { isOfferingUrl } from "@/lib/api/offering-url";
import { z } from "zod";
import { saveAdminListing } from "@/lib/supabase/admin-listings";
import { adminAccessError, getMahabahAuthContext } from "@/lib/supabase/auth";
import { localizedNumber } from "@/lib/validation/localized-number";
import { routeErrorBody } from "@/lib/api/route-errors";

const empty = (value: unknown) => (typeof value === "string" && !value.trim() ? undefined : value);
const optionalNumber = z.preprocess((value) => localizedNumber(empty(value)), z.number().finite().nonnegative().optional());
const wholeNumber = z.number().int().nonnegative().max(2147483647);
const optionalCount = z.preprocess((value) => localizedNumber(empty(value)), wholeNumber.optional());
const positiveNumber = z.preprocess(localizedNumber, z.number().finite().positive());
const optionalText = (max: number) => z.string().trim().max(max).optional();

const common = {
  id: z.string().uuid().optional(),
  status: z.enum(["approved", "draft", "archived", "submitted", "in_review", "needs_changes", "rejected"]),
  images: z.array(z.string().max(300)).max(10),
  title: z.string().trim().min(3).max(180),
  city: z.string().trim().min(2).max(80),
  district: optionalText(80),
  description: z.string().trim().min(3).max(4000),
  usageType: optionalText(80),
};

const schema = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("asset"),
    assetType: z.string().trim().min(2).max(120),
    usageType: z.string().trim().min(2).max(80),
    areaSqm: positiveNumber,
    estimatedValue: optionalNumber,
    streetWidth: optionalNumber,
    frontageCount: optionalCount,
    deedNumber: optionalText(60),
  }),
  z.object({
    ...common,
    kind: z.literal("contribution"),
    stage: z.string().trim().min(2).max(80),
    capitalSar: positiveNumber,
    durationMonths: z.preprocess(localizedNumber, wholeNumber.positive()),
    fundedPercent: optionalCount,
    investorsCount: optionalCount,
    expectedReturn: optionalNumber,
    remainingDays: optionalCount,
    areaSqm: optionalNumber,
    unitsCount: optionalCount,
    licenseNumber: optionalText(80),
    // Visitors click this link, so it must be a web address.
    offeringUrl: z.string().trim().refine((url) => !url || isOfferingUrl(url)).optional(),
    licensedEntityName: optionalText(160),
    authorizedPlatform: optionalText(160),
  }),
]);

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) {
    const badLink = result.error.issues.some((issue) => issue.path[0] === "offeringUrl");
    return NextResponse.json({ error: badLink ? "رابط الطرح يجب أن يبدأ بـ https://" : "الرجاء استكمال البيانات المطلوبة بشكل صحيح", issues: result.error.flatten() }, { status: 400 });
  }

  const data = result.data;
  if (data.kind === "contribution") {
    if (data.status === "approved" && !data.licenseNumber) {
      return NextResponse.json({ error: "أدخل رقم الترخيص قبل نشر المساهمة، أو احفظها كمسودة" }, { status: 400 });
    }
    if ((data.fundedPercent ?? 0) > 100 || (data.expectedReturn ?? 0) > 100) {
      return NextResponse.json({ error: "النسبة يجب ألا تتجاوز 100" }, { status: 400 });
    }
  }

  try {
    const actor = await getMahabahAuthContext(request);
    const accessError = adminAccessError(actor);
    if (!actor || accessError) {
      return NextResponse.json({ error: accessError === "auth_required" ? "يجب تسجيل الدخول كمدير نظام" : "لا يملك الحساب صلاحية الإضافة" }, { status: accessError === "auth_required" ? 401 : 403 });
    }
    const saved = await saveAdminListing(data, actor.userId);
    if (!saved) return NextResponse.json({ error: "تعذر حفظ العنصر، ربما لم يعد موجوداً" }, { status: 404 });
    return NextResponse.json({ ok: true, ...saved });
  } catch (error) {
    return NextResponse.json(routeErrorBody(error, "تعذر الحفظ في قاعدة البيانات"), { status: 500 });
  }
}
