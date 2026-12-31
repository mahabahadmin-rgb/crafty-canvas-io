import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAssets, GUEST_VISIBLE_ASSET_STATUS } from "@/lib/supabase/mahabah";
import { AssetCard } from "@/components/ui/cards";

export async function AssetsCarousel() {
  const result = await getAssets();
  const assets = result.data
    .filter((item) => item.statusAr === GUEST_VISIBLE_ASSET_STATUS)
    .slice(0, 3);
  return (
    <section className="container-page collection" id="assets">
      <div className="section-lead">
        <div>
          <p className="eyebrow">استكشف مهابة</p>
          <h2>الأصول العقارية</h2>
        </div>
      </div>
      {assets.length ? (
        <div className="tile-grid swipe-tiles">
          {assets.map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      ) : (
        <div className="asset-invitation">
          <div>
            <h3>ابدأ بدراسة عقارك</h3>
            <p>شاركنا موقع العقار ومساحته ونوعه لدراسة خيارات تطويره.</p>
            <Link className="action sand" href="/submit-asset">
              أضف أصلًا للدراسة <ArrowLeft />
            </Link>
          </div>
          <p role="status">
            {result.error ? "تعذّر تحميل الأصول الآن." : "لا توجد أصول منشورة حاليًا."}{" "}
            {result.error && <Link href="/assets">أعد المحاولة</Link>}
          </p>
        </div>
      )}
      <div className="collection-action">
        <Link href="/assets" className="text-action">
          عرض جميع الأصول <ArrowLeft />
        </Link>
      </div>
    </section>
  );
}
