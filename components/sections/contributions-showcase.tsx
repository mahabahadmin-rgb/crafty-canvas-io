import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getContributions } from "@/lib/supabase/mahabah";
import { ContributionCard } from "@/components/ui/cards";

export async function ContributionsShowcase() {
  const result = await getContributions();
  const items = result.data
    .filter((item) => !item.isExample && item.publicLicenseNumber)
    .slice(0, 3);

  return (
    <section className="container-page collection" id="contributions">
      <div className="section-lead">
        <h2>المساهمات العقارية</h2>
      </div>
      {result.source === "supabase" && items.length ? (
        <>
          <div className="tile-grid swipe-tiles">
            {items.map((item) => (
              <ContributionCard key={item.id} contribution={item} />
            ))}
          </div>
          <p className="mt-5 text-muted">للاطلاع فقط. رأس المال والعوائد غير مضمونين.</p>
        </>
      ) : (
        <div className="contribution-guide">
          <p role="status">
            {result.error ? "تعذّر تحميل المساهمات الآن." : "لا توجد مساهمات منشورة حاليًا."}
          </p>
          <Link href="/contributions#verification" className="text-action">
            كيف تتحقّق من المساهمة؟ <ArrowLeft />
          </Link>
        </div>
      )}
      <div className="collection-action">
        <Link href="/contributions" className="text-action">
          جميع المساهمات <ArrowLeft />
        </Link>
      </div>
    </section>
  );
}
