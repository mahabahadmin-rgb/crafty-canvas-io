import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicKnowledgeResources, getPublicNewsArticles } from "@/lib/supabase/mahabah";
import { ArticleCard } from "@/components/ui/cards";

export async function MediaCenter() {
  const [news, blog] = await Promise.all([getPublicNewsArticles(), getPublicKnowledgeResources()]);
  const items = [
    news.data[0],
    blog.data[0],
    blog.data[1],
    ...news.data.slice(1),
    ...blog.data.slice(2),
  ]
    .filter(Boolean)
    .slice(0, 3);
  return (
    <section id="media" className="container-page collection">
      <div className="section-lead">
        <h2>الأخبار والمقالات</h2>
      </div>
      {items.length ? (
        <div className="editorial-layout">
          {items.map((article, index) => (
            <ArticleCard
              key={article.id}
              article={article}
              illustration={["district", "studio", "courtyard"][index]}
              kind={news.data.includes(article) ? "news" : "blog"}
            />
          ))}
        </div>
      ) : (
        <div className="reading-links">
          <Link href="/news">
            الأخبار <ArrowLeft />
          </Link>
          <Link href="/blog">
            المدونة <ArrowLeft />
          </Link>
          <Link href="/faq">
            الأسئلة الشائعة <ArrowLeft />
          </Link>
        </div>
      )}
      <div className="collection-action">
        <Link className="text-action" href="/media">
          المركز الإعلامي <ArrowLeft />
        </Link>
      </div>
    </section>
  );
}
