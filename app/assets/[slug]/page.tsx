import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";

import { GUEST_VISIBLE_ASSET_STATUS, getAssetBySlug, getAssets } from "@/lib/supabase/mahabah";
import { getMahabahAuthContextFromCookieHeader } from "@/lib/supabase/auth";
import { AssetCard } from "@/components/ui/cards";
import { assetImage, isIllustration } from "@/lib/listing-images";
import { formatArea, decodeSlug } from "@/lib/utils";
import { FinalCTA } from "@/components/sections/final-cta";
import { InterestActionButton } from "@/components/dashboard/dashboard-actions";

// Reads the database, so edits show up without a redeploy.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const { data: asset } = await getAssetBySlug(slug);
  return {
    robots: asset?.isExample ? { index: false, follow: false } : undefined,
    title: asset?.titleAr ?? "أصل عقاري",
    description: asset?.excerptAr,
    alternates: { canonical: `/assets/${slug}` },
  };
}

export default async function AssetDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const requestHeaders = await headers();
  const authContext = await getMahabahAuthContextFromCookieHeader(requestHeaders.get("cookie"));
  const isAuthenticated = Boolean(authContext);
  const { data: asset } = await getAssetBySlug(slug);
  if (!asset) notFound();
  if (!isAuthenticated && asset.statusAr !== GUEST_VISIBLE_ASSET_STATUS) notFound();

  const gallery = (asset.gallery ?? []).filter(
    (image) =>
      image !== asset.image && !isIllustration(image) && /^(?:https:\/\/|\/(?!\/))/.test(image),
  );
  const relatedResult = await getAssets();
  const relatedPool = isAuthenticated
    ? relatedResult.data
    : relatedResult.data.filter((item) => item.statusAr === GUEST_VISIBLE_ASSET_STATUS);
  const related = relatedPool.filter((item) => item.slug !== asset.slug).slice(0, 3);

  const facts = [
    ["نوع الأصل", asset.assetTypeAr],
    ["الاستخدام", asset.usageTypeAr],
    ["المساحة", formatArea(asset.areaSqm)],
    ["عدد الواجهات", asset.frontageCount],
    ["عرض الشارع", asset.streetWidthM && asset.streetWidthM + " م"],
    ["حالة الأصل", isAuthenticated && asset.statusAr],
  ];
  return (
    <>
      <div className="container-page py-10">
        <Link className="text-action mb-5" href="/assets">
          الأصول العقارية <ArrowLeft />
        </Link>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <div className="relative aspect-5/4 overflow-hidden rounded-2xl">
              <Image
                src={assetImage(asset)}
                alt=""
                fill
                priority
                className="object-cover"
                sizes="(max-width:1024px) 90vw,45vw"
              />
              {isIllustration(asset.image) && (
                <span className="absolute right-4 bottom-4 rounded-full bg-black/70 px-4 py-2 text-xs text-white">
                  صورة توضيحية
                </span>
              )}
            </div>
            {gallery.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                {gallery.map((src, i) => (
                  <a key={src + i} href={src} target="_blank" rel="noopener noreferrer">
                    <Image
                      src={src}
                      alt={asset.titleAr + " " + (i + 1)}
                      width={250}
                      height={160}
                      className="h-24 w-full rounded-xl object-cover"
                    />
                  </a>
                ))}
              </div>
            )}
          </div>
          <div>
            {asset.isExample && <p className="eyebrow">مثال توضيحي</p>}
            <h1 className="my-4 text-4xl leading-snug font-bold md:text-5xl">{asset.titleAr}</h1>
            <p className="flex items-center gap-2 text-muted">
              <MapPin size={17} />
              {[asset.cityAr, asset.districtAr].filter(Boolean).join("، ")}
            </p>
            <p className="mt-6 leading-8">{asset.excerptAr}</p>
            <dl className="my-7">
              {facts.map(([label, value]) =>
                value ? (
                  <div
                    key={String(label)}
                    className="flex justify-between border-b border-line py-3"
                  >
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            <div className="flex flex-wrap gap-3">
              <Link href="/request-study" className="action solid">
                طلب خدمة عقارية <ArrowLeft />
              </Link>
              {!asset.isExample && (
                <InterestActionButton
                  entityType="asset"
                  entityId={asset.id}
                  slug={asset.slug}
                  title={asset.titleAr}
                  className="action bordered"
                  icon="heart"
                  activeIconClassName="fill-current"
                />
              )}
            </div>
          </div>
        </div>
        {related.length > 0 && (
          <section className="collection">
            <div className="section-lead">
              <h2>أصول أخرى</h2>
              <Link href="/assets" className="text-action">
                جميع الأصول <ArrowLeft />
              </Link>
            </div>
            <div className="tile-grid swipe-tiles">
              {related.map((item) => (
                <AssetCard key={item.id} asset={item} />
              ))}
            </div>
          </section>
        )}
      </div>
      <FinalCTA />
    </>
  );
}
