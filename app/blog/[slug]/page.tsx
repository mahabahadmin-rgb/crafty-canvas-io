import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicKnowledgeResources } from "@/lib/supabase/mahabah";
import { ContentDetailPage } from "@/components/sections/content-detail-page";
import { decodeSlug } from "@/lib/utils";

export async function generateStaticParams() {
  const result = await getPublicKnowledgeResources();
  return result.data.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const result = await getPublicKnowledgeResources();
  const item = result.data.find((article) => article.slug === slug);
  return {
    title: item?.titleAr ?? "المقال",
    description: item?.excerptAr,
    alternates: { canonical: `/blog/${slug}` },
  };
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const result = await getPublicKnowledgeResources();
  const item = result.data.find((article) => article.slug === slug);
  if (!item) notFound();

  return <ContentDetailPage item={item} variant="article" />;
}
