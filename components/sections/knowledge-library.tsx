import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicKnowledgeResources, getPublicNewsArticles } from "@/lib/supabase/mahabah";
import { ArticleCard } from "@/components/ui/cards";
import { Pagination } from "@/components/ui/pagination";
import { PageBanner } from "@/components/ui/page-banner";
import { NewsletterForm } from "@/components/sections/newsletter-form";
import { FinalCTA } from "@/components/sections/final-cta";

export type LibraryParams = Promise<Record<string, string | string[] | undefined>>;

export async function KnowledgeLibrary({
  kind,
  searchParams,
}: {
  kind: "news" | "blog";
  searchParams: LibraryParams;
}) {
  const isNews = kind === "news";
  const [params, result] = await Promise.all([
    searchParams,
    isNews ? getPublicNewsArticles() : getPublicKnowledgeResources(),
  ]);
  const category = typeof params.category === "string" ? params.category.trim() : "";
  const categories = Array.from(
    new Set(result.data.map((item) => item.categoryAr).filter(Boolean)),
  );
  const filtered = result.data.filter(
    (item) =>
      !category ||
      [item.categoryAr, item.titleAr, item.excerptAr, "tabAr" in item && item.tabAr]
        .join(" ")
        .includes(category),
  );
  const total = Math.max(1, Math.ceil(filtered.length / 9));
  const current = Math.min(total, Math.max(1, Math.floor(Number(params.page)) || 1));
  const href = (filter: string, page = 1) => {
    const query = new URLSearchParams();
    if (filter) query.set("category", filter);
    if (page > 1) query.set("page", String(page));
    return `/${kind}${query.size ? "?" + query.toString() : ""}#articles`;
  };
  return (
    <>
      <div className="container-page">
        <PageBanner
          title={isNews ? "الأخبار" : "المدونة"}
          image={isNews ? "skyline" : "studio"}
          description={
            isNews
              ? "آخر مستجدات مهابة والقطاع العقاري في السعودية."
              : "مقالات عن دراسة الأصول وتطويرها ومراحل المساهمة العقارية."
          }
        />
        <section className="collection" id="articles">
          <nav className="mb-8 flex flex-wrap gap-3" aria-label="تصنيف المحتوى">
            {["", ...categories].map((value) => (
              <Link
                key={value}
                className={`action ${value === category ? "solid" : "bordered"}`}
                aria-current={value === category ? "page" : undefined}
                href={href(value)}
              >
                {value || "الكل"}
              </Link>
            ))}
          </nav>
          {result.error ? (
            <p role="alert">
              تعذّر تحميل المحتوى. <Link href={href(category)}>أعد المحاولة</Link>
            </p>
          ) : filtered.length ? (
            <div className="tile-grid">
              {filtered.slice((current - 1) * 9, current * 9).map((article) => (
                <ArticleCard key={article.id} article={article} kind={kind} />
              ))}
            </div>
          ) : (
            <p>لا توجد مواد منشورة ضمن هذا التصنيف.</p>
          )}
          <Pagination current={current} total={total} href={(page) => href(category, page)} />
          <Link href={isNews ? "/blog" : "/news"} className="text-action mt-8">
            {isNews ? "تصفّح المدونة" : "تصفّح الأخبار"}
            <ArrowLeft />
          </Link>
          {isNews && (
            <div className="filters">
              <h2 className="text-xl font-bold">اشترك في النشرة الإخبارية</h2>
              <NewsletterForm />
            </div>
          )}
        </section>
      </div>
      <FinalCTA />
    </>
  );
}
