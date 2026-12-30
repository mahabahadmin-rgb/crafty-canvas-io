import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleCard } from "@/components/ui/cards";
import { PageBanner } from "@/components/ui/page-banner";
import { getPublicKnowledgeResources, getPublicNewsArticles } from "@/lib/supabase/mahabah";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "المركز الإعلامي",
  alternates: { canonical: "/media" },
  description: "أخبار مهابة ومقالات عن المساهمات العقارية ودراسة الأصول في السعودية.",
};

export default async function MediaPage() {
  const [news, blog] = await Promise.all([getPublicNewsArticles(), getPublicKnowledgeResources()]);
  return (
    <div className="container-page">
      <PageBanner
        title="المركز الإعلامي"
        image="courtyard"
        description="مستجدات القطاع العقاري ومقالات عن تطوير الأصول في السعودية."
      />
      {(["news", "blog"] as const).map((kind) => {
        const result = kind === "news" ? news : blog;
        return (
          <section key={kind} className="collection">
            <div className="section-lead">
              <h2>{kind === "news" ? "آخر الأخبار" : "المدونة"}</h2>
              <Link className="text-action" href={`/${kind}`}>
                {kind === "news" ? "جميع الأخبار" : "جميع المقالات"}
                <ArrowLeft />
              </Link>
            </div>
            {result.error ? (
              <p role="alert">تعذّر تحميل المحتوى الآن.</p>
            ) : result.data.length ? (
              <div className="tile-grid">
                {result.data.slice(0, 3).map((article) => (
                  <ArticleCard key={article.id} article={article} kind={kind} />
                ))}
              </div>
            ) : (
              <p>لا توجد مواد منشورة حاليًا.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
