import type { Metadata } from "next";
import { KnowledgeLibrary, type LibraryParams } from "@/components/sections/knowledge-library";

export const metadata: Metadata = {
  title: "الأخبار",
  alternates: { canonical: "/news" },
  description: "تابع آخر أخبار القطاع العقاري والمساهمات العقارية وتحديثات مهابة.",
};

export default function Page({ searchParams }: { searchParams: LibraryParams }) {
  return <KnowledgeLibrary kind="news" searchParams={searchParams} />;
}
