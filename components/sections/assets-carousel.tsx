import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { getAssets } from "@/lib/supabase/mahabah";
import type { Asset } from "@/lib/types";
import { formatArea } from "@/lib/utils";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/landing-motion";

function LandingAssetCard({ asset }: { asset: Asset }) {
  return (
    <Link href={`/assets/${asset.slug}`} className="group block overflow-hidden rounded-lg border border-line bg-white shadow-[0_10px_22px_rgb(29_25_22/0.04)] transition duration-300 hover:-translate-y-1 hover:border-[#A7815E]/55 hover:shadow-[0_20px_42px_rgb(29_25_22/0.1)]">
      <div className="relative h-36 bg-[#f3eee8]">
        <Image src={asset.image} alt="" fill className="object-cover grayscale-[12%] sepia-[10%] transition duration-700 ease-out group-hover:scale-105" sizes="25vw" />
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
        <span className="absolute right-3 top-3 rounded-br-md rounded-tl-md bg-[#A7815E] px-3 py-1 text-xs font-extrabold text-white">{asset.usageTypeAr}</span>
      </div>
      <div className="-mt-6 p-4 pt-0 text-center">
        <div className="flex items-center justify-center gap-1 text-xs font-bold text-muted">
          <MapPin className="h-3.5 w-3.5 text-[#A7815E]" />
          {asset.cityAr}
        </div>
        <h3 className="mt-2 font-display text-xl font-extrabold text-navy">{asset.titleAr}</h3>
        <p className="mt-1 text-xs font-bold leading-6 text-muted">{asset.districtAr ? `${asset.districtAr} - ${asset.cityAr}` : asset.cityAr}</p>
        <p className="mt-2 text-xs font-bold text-muted">المساحة <span className="text-navy">{formatArea(asset.areaSqm)}</span></p>
      </div>
    </Link>
  );
}

export async function AssetsCarousel() {
  // Only approved assets are public; show the three newest.
  const assets = (await getAssets()).data.slice(0, 3);
  if (assets.length === 0) return null;

  return (
    <section className="pb-3 pt-2" id="assets">
      <div className="landing-container relative">
        <Reveal className="mb-4 grid items-end gap-3 md:grid-cols-[160px_1fr_160px]">
          <Link href="/assets" className="inline-flex h-10 w-max items-center justify-center rounded-md border border-[#A7815E]/45 bg-white px-4 text-xs font-extrabold text-[#1D1916] transition hover:bg-[#A7815E] hover:text-white">
            عرض جميع الأصول
          </Link>
          <div className="text-center">
            <h2 className="gold-divider justify-center font-display text-3xl font-extrabold text-[#1D1916]">الأصول العقارية</h2>
            <p className="mt-2 text-sm font-bold text-muted">أصول متنوعة جاهزة للدراسة والتطوير والتحويل إلى مشاريع استثمارية</p>
          </div>
          <div />
        </Reveal>
        <Stagger className="landing-three-grid no-scrollbar flex gap-5 overflow-x-auto px-1 pb-3">
          {assets.map((asset) => <StaggerItem key={asset.id} className="mobile-card"><LandingAssetCard asset={asset} /></StaggerItem>)}
        </Stagger>
      </div>
    </section>
  );
}
