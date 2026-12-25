import type { Metadata } from "next";
import { FAQSection } from "@/components/sections/faq-section";
import { getPublishedFaqs } from "@/lib/supabase/mahabah";

// Reads the database, so published questions show up without a redeploy.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "الأسئلة الشائعة", alternates: { canonical: "/faq" }, description: "إجابات حول المساهمات العقارية والرسوم والمراحل وتوزيع العوائد." };
export default async function FAQPage() { return <FAQSection added={await getPublishedFaqs()} />; }
