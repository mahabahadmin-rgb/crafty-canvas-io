import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, MapPin, Scan } from "lucide-react";
import type { Article, Asset, Contribution } from "@/lib/types";
import { formatArea, formatSar } from "@/lib/utils";
import { assetImage, editorialImage, isIllustration } from "@/lib/listing-images";
import { InterestActionButton } from "@/components/dashboard/dashboard-actions";

function PropertyCard({
  item,
  image,
  label,
  detail,
  place,
  type,
}: {
  item: Asset | Contribution;
  image: string;
  label: string;
  detail: React.ReactNode;
  place: string;
  type: "asset" | "contribution";
}) {
  return (
    <article className="property-card">
      <div className="property-photo">
        <Image src={image} fill sizes="(max-width: 680px) 88vw, 32vw" alt="" />
        <span className="property-type">{item.isExample ? "مثال توضيحي" : label}</span>
        {isIllustration(item.image) && <small>صورة توضيحية</small>}
      </div>
      <div className="property-copy">
        <p>
          <MapPin size={16} />
          {place}
        </p>
        <h3>
          <Link href={`/${type}s/${encodeURIComponent(item.slug)}`}>
            {item.titleAr}
            <ArrowUpLeft />
          </Link>
        </h3>
        <div className="property-facts">{detail}</div>
      </div>
      {!item.isExample && (
        <InterestActionButton
          entityType={type}
          entityId={item.id}
          slug={item.slug}
          title={item.titleAr}
          icon="heart"
          inactiveLabel=""
          activeLabel=""
          iconClassName="size-5"
          activeIconClassName="size-5 fill-current"
          ariaLabel={`حفظ ${item.titleAr} في الاهتمامات`}
          className="property-save"
        />
      )}
    </article>
  );
}

export function AssetCard({ asset }: { asset: Asset }) {
  return (
    <PropertyCard
      item={asset}
      image={assetImage(asset)}
      label={asset.assetTypeAr}
      place={[asset.cityAr, asset.districtAr].filter(Boolean).join("، ")}
      type="asset"
      detail={
        <>
          <Scan size={17} />
          {formatArea(asset.areaSqm)}
          <span>{asset.usageTypeAr}</span>
        </>
      }
    />
  );
}

export function ContributionCard({ contribution: item }: { contribution: Contribution }) {
  return (
    <PropertyCard
      item={item}
      image={editorialImage(item.image, "district")}
      label={item.stageAr}
      place={item.cityAr}
      type="contribution"
      detail={
        <>
          {item.capitalSar > 0 && formatSar(item.capitalSar)}
          <span>{item.durationMonths > 0 && `${item.durationMonths} شهرًا`}</span>
        </>
      }
    />
  );
}

export function ArticleCard({
  article,
  kind = "news",
  illustration,
}: {
  article: Article;
  kind?: "blog" | "news";
  illustration?: string;
}) {
  return (
    <Link className="editorial-card" href={`/${kind}/${encodeURIComponent(article.slug)}`}>
      <div>
        <Image
          src={editorialImage(
            article.image,
            illustration ?? (kind === "blog" ? "studio" : "skyline"),
          )}
          alt=""
          fill
          sizes="(max-width:680px) 90vw,33vw"
        />
      </div>
      <p>
        {kind === "blog" ? "المدونة" : "الأخبار"} · {article.date}
      </p>
      <h3>
        {article.titleAr} <ArrowLeft size={20} />
      </h3>
    </Link>
  );
}
