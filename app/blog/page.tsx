import type { Metadata } from "next";
import { KnowledgeLibrary, type LibraryParams } from "@/components/sections/knowledge-library";

export const metadata: Metadata = {
  title: "المدونة",
  alternates: { canonical: "/blog" },
  description: "مقالات وتحليلات متخصصة في القطاع العقاري والمساهمات العقارية.",
};

export default function Page({ searchParams }: { searchParams: LibraryParams }) {
  return <KnowledgeLibrary kind="blog" searchParams={searchParams} />;
}
