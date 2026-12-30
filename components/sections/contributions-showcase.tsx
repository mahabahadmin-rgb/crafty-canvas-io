import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getContributions } from "@/lib/supabase/mahabah";
import { ContributionCard } from "@/components/ui/cards";

export async function ContributionsShowcase() {
  const result = await getContributions();
  const items = result.data
    .filter((item) => !item.isExample && item.publicLicenseNumber)
    .slice(0, 3);
  if (!items.length || result.source !== "supabase") return null;
  return (
    <section className="container-page collection" id="contributions">
      <div className="section-lead">
        <h2>المساهمات العقارية</h2>
        <Link href="/contributions" className="text-action">
          جميع المساهمات <ArrowLeft />
        </Link>
      </div>
      <div className="tile-grid swipe-tiles">
        {items.map((item) => (
          <ContributionCard key={item.id} contribution={item} />
        ))}
      </div>
      <p className="mt-5 text-muted">للاطلاع فقط. رأس المال والعوائد غير مضمونين.</p>
    </section>
  );
}
