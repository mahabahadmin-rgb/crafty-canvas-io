import { NextResponse } from "next/server";
import { z } from "zod";
import { getDashboardDocumentSignedUrl } from "@/lib/supabase/mahabah";
import { getMahabahAuthContext } from "@/lib/supabase/auth";
import { routeErrorBody } from "@/lib/api/route-errors";

const idSchema = z.string().uuid();

// Opens a stored document through a short-lived signed URL.
// Admins can open any document; other accounts only their own or their organization's.
export async function GET(request: Request) {
  const id = idSchema.safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) return NextResponse.json({ error: "معرف المستند غير صالح" }, { status: 400 });

  try {
    const actor = await getMahabahAuthContext(request);
    if (!actor) return NextResponse.json({ error: "يجب تسجيل الدخول لعرض المستند" }, { status: 401 });

    const result = await getDashboardDocumentSignedUrl({ documentId: id.data, actor });
    if (result.status === "ok") {
      const response = NextResponse.redirect(result.url, 302);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    if (result.status === "not_found") return NextResponse.json({ error: "المستند غير موجود" }, { status: 404 });
    if (result.status === "forbidden") return NextResponse.json({ error: "لا يملك الحساب صلاحية عرض هذا المستند" }, { status: 403 });
    return NextResponse.json({ error: "تعذر تجهيز رابط المستند حالياً" }, { status: 503 });
  } catch (error) {
    return NextResponse.json(routeErrorBody(error, "تعذر فتح المستند"), { status: 500 });
  }
}
