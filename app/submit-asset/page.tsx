import type { Metadata } from "next";
import { headers } from "next/headers";
import { FormPage } from "@/components/sections/form-page";
import { getMahabahAuthContextFromCookieHeader } from "@/lib/supabase/auth";
import { getSubmitAssetContact } from "@/lib/supabase/mahabah";
export const metadata: Metadata = { title: "إضافة أصل عقاري", alternates: { canonical: "/submit-asset" }, description: "نموذج إضافة أصل عقاري للدراسة والتأهيل." };
export default async function SubmitAssetPage() {
  const requestHeaders = await headers();
  const authContext = await getMahabahAuthContextFromCookieHeader(requestHeaders.get("cookie"));
  const currentUser = authContext ? await getSubmitAssetContact(authContext.userId, authContext.email) : null;
  return <FormPage mode="submit" currentUser={currentUser} accountId={authContext?.userId} />;
}
