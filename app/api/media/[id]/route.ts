import { NextResponse } from "next/server";
import { getContentImageFile } from "@/lib/supabase/mahabah";
import { getMahabahAuthContext } from "@/lib/supabase/auth";

// Serves uploaded article and page images. The bucket stays private: only
// images of published content are public, drafts need an administrator.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let image = await getContentImageFile(id, { includeUnpublished: false });
  if (!image) {
    const actor = await getMahabahAuthContext(request);
    if (actor?.role === "admin") image = await getContentImageFile(id, { includeUnpublished: true });
  }
  if (!image) return NextResponse.json({ error: "الصورة غير موجودة" }, { status: 404 });

  return new NextResponse(image.file, {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": image.published ? "public, max-age=300" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
