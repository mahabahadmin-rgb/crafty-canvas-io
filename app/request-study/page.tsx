import type { Metadata } from "next";
import { headers } from "next/headers";
import { FormPage } from "@/components/sections/form-page";
import { getMahabahAuthContextFromCookieHeader } from "@/lib/supabase/auth";
import { getServices, getSubmitAssetContact } from "@/lib/supabase/mahabah";

export const metadata: Metadata = {
  title: "طلب خدمة عقارية",
  alternates: { canonical: "/request-study" },
  description: "نموذج طلب خدمة عقارية من مهابة لدراسة الأصل أو تقييمه أو تسويقه أو مراجعته.",
};

export default async function RequestStudyPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const [catalog, params, account] = await Promise.all([
    getServices(),
    searchParams,
    getMahabahAuthContextFromCookieHeader((await headers()).get("cookie")),
  ]);
  const contact = account ? await getSubmitAssetContact(account.userId, account.email) : null;
  const services = catalog.data.map(({ id, slug, titleAr, descriptionAr, durationAr }) => ({
    id, slug, titleAr, descriptionAr, durationAr,
  }));
  const selected = services.find((item) => item.slug === params.service);
  return (
    <FormPage key={selected?.id} mode="study" currentUser={contact} accountId={account?.userId}
      services={services} initialService={selected?.titleAr} catalogError={Boolean(catalog.error)} />
  );
}
