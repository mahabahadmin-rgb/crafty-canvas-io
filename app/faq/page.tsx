import type { Metadata } from "next";
import { FAQSection } from "@/components/sections/faq-section";
import { getPublishedFaqs } from "@/lib/supabase/mahabah";
import { ContributionGuide } from "@/app/contributions/guide";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
  alternates: { canonical: "/faq" },
  description: "أجوبة عن دراسة الأصل والمساهمات العقارية في السعودية، وكيفية التحقق من الترخيص وقراءة شروط الطرح والمخاطر.",
};

export default async function FAQPage() {
  return (
    <div className="container-page">
      <FAQSection added={await getPublishedFaqs()} />
      <ContributionGuide />
    </div>
  );
}
