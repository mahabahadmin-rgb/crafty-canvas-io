import type { Metadata } from "next";
import { AssetCard } from "@/components/ui/cards";
import { PageBanner } from "@/components/ui/page-banner";
import { Pagination } from "@/components/ui/pagination";
import Link from "next/link";
import { headers } from "next/headers";
import { Plus, Search } from "lucide-react";
import type { Asset } from "@/lib/types";

import { GUEST_VISIBLE_ASSET_STATUS, getAssets } from "@/lib/supabase/mahabah";
import { getMahabahAuthContextFromCookieHeader } from "@/lib/supabase/auth";
import { FinalCTA } from "@/components/sections/final-cta";

export const metadata: Metadata = {
  title: "الأصول العقارية",
  alternates: { canonical: "/assets" },
  description:
    "استعرض الأصول العقارية الجاهزة للدراسة والتطوير والتحويل إلى مشاريع استثمارية ومساهمات عقارية منظمة.",
};

const guestVisibleStatus = GUEST_VISIBLE_ASSET_STATUS;
type ListingSearchParams = Record<string, string | string[] | undefined>;

function firstParam(params: ListingSearchParams, key: string) {
  const value = params[key];
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function normalized(value: string | number | undefined) {
  return String(value ?? "")
    .toLocaleLowerCase("ar-SA")
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueValues(values: Array<string | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort(
    (a, b) => a.localeCompare(b, "ar-SA"),
  );
}

function listingHref(pathname: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === "الكل") continue;
    query.set(key, String(value));
  }
  const search = query.toString();
  return search ? `${pathname}?${search}` : pathname;
}

function matchesAsset(
  asset: Asset,
  filters: { q: string; status: string; type: string; city: string; chip: string },
) {
  const haystack = normalized(
    [
      asset.titleAr,
      asset.cityAr,
      asset.districtAr,
      asset.assetTypeAr,
      asset.usageTypeAr,
      asset.statusAr,
      asset.excerptAr,
    ].join(" "),
  );

  return (
    (!filters.q || haystack.includes(normalized(filters.q))) &&
    (!filters.status || filters.status === asset.statusAr) &&
    (!filters.type ||
      [asset.assetTypeAr, asset.usageTypeAr].some((value) =>
        normalized(value).includes(normalized(filters.type)),
      )) &&
    (!filters.city || filters.city === asset.cityAr) &&
    (!filters.chip || haystack.includes(normalized(filters.chip)))
  );
}

export default async function AssetsPage({
  searchParams,
}: {
  searchParams?: Promise<ListingSearchParams>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const q = firstParam(resolvedSearchParams, "q").trim();
  const status = firstParam(resolvedSearchParams, "status").trim();
  const type = firstParam(resolvedSearchParams, "type").trim();
  const city = firstParam(resolvedSearchParams, "city").trim();
  const chip = firstParam(resolvedSearchParams, "chip").trim();
  const requestedPage = Number(firstParam(resolvedSearchParams, "page") || "1");
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.max(1, Math.floor(requestedPage))
      : 1;
  const requestHeaders = await headers();
  const authContext = await getMahabahAuthContextFromCookieHeader(requestHeaders.get("cookie"));
  const isAuthenticated = Boolean(authContext);
  const assetsResult = await getAssets();
  const allAssets = isAuthenticated
    ? assetsResult.data
    : assetsResult.data.filter((asset) => asset.statusAr === guestVisibleStatus);
  const filteredAssets = allAssets.filter((asset) =>
    matchesAsset(asset, { q, status, type, city, chip }),
  );
  const pageSize = 9;
  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleAssets = filteredAssets.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeParams = { q, status, type, city, chip };
  const filters = [
    {
      name: "type",
      label: "جميع أنواع الأصول",
      options: uniqueValues(allAssets.flatMap((item) => [item.assetTypeAr, item.usageTypeAr])),
      value: type,
    },
    {
      name: "city",
      label: "جميع المدن",
      options: uniqueValues(allAssets.map((item) => item.cityAr)),
      value: city,
    },
  ];
  if (isAuthenticated)
    filters.push({
      name: "status",
      label: "جميع الحالات",
      options: uniqueValues(allAssets.map((item) => item.statusAr)),
      value: status,
    });
  return (
    <>
      <div className="container-page">
        <PageBanner
          title="الأصول العقارية"
          description="استعرض الأصول حسب المدينة والاستخدام والمساحة، واطّلع على تفاصيل كل أصل."
          image="land"
        >
          <Link className="action sand" href="/submit-asset">
            <Plus />
            إضافة أصل عقاري
          </Link>
        </PageBanner>
        <form action="/assets#results" className="filters" key={JSON.stringify(activeParams)}>
          <input
            type="search"
            name="q"
            aria-label="ابحث عن أصل"
            placeholder="ابحث بالاسم أو الحي"
            defaultValue={q}
          />
          {filters.map((filter) => (
            <select
              key={filter.name}
              name={filter.name}
              aria-label={filter.label}
              defaultValue={filter.value}
            >
              <option value="">{filter.label}</option>
              {filter.options.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          ))}
          <button className="action solid">
            <Search />
            بحث
          </button>
        </form>
        <section className="collection" id="results">
          <div className="section-lead">
            <h2>الأصول ({filteredAssets.length})</h2>
            {Object.values(activeParams).some(Boolean) && (
              <Link className="text-action" href="/assets#results">
                مسح التصفية
              </Link>
            )}
          </div>
          {assetsResult.error ? (
            <p role="alert">
              تعذر تحميل الأصول.{" "}
              <Link href="/assets" className="text-action">
                أعد المحاولة
              </Link>
            </p>
          ) : visibleAssets.length ? (
            <div className="tile-grid">
              {visibleAssets.map((asset) => (
                <AssetCard asset={asset} key={asset.id} />
              ))}
            </div>
          ) : (
            <p>لا توجد أصول مطابقة لهذه الخيارات.</p>
          )}
          <Pagination
            current={currentPage}
            total={totalPages}
            href={(page) => listingHref("/assets", { ...activeParams, page }) + "#results"}
          />
        </section>
      </div>
      <FinalCTA />
    </>
  );
}
