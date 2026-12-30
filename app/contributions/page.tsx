import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ChevronDown, Search } from "lucide-react";
import { FinalCTA } from "@/components/sections/final-cta";
import { ContributionCard } from "@/components/ui/cards";
import { getContributions } from "@/lib/supabase/mahabah";
import type { Contribution } from "@/lib/types";
import { ContributionGuide } from "./guide";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "المساهمات العقارية",
  alternates: { canonical: "/contributions" },
  description: "تعرّف على المساهمات العقارية في السعودية، وتحقّق من رخصة المشروع وترخيص مؤسسة السوق المالية قبل قراءة وثائق الطرح.",
};

type ListingSearchParams = Record<string, string | string[] | undefined>;

function firstParam(params: ListingSearchParams, key: string) {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function contributionType(item: Contribution) {
  const usage = item.usageType?.trim();
  const text = usage || `${item.titleAr} ${item.excerptAr}`;
  if (/مختلط|متعدد/.test(text)) return "متعددة الاستخدام";
  if (/سكن/.test(text)) return "سكنية";
  if (/صناع/.test(text)) return "صناعية";
  if (/فندق|ضياف/.test(text)) return "ضيافة";
  if (/تجار/.test(text)) return "تجارية";
  if (/أرض/.test(text)) return "تطوير أرض";
  return usage || "أخرى";
}

function SelectBox({ label, name, value, options }: { label: string; name: string; value: string; options: string[] }) {
  const choices = [...new Set(options.filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar-SA"));
  return (
    <label className="relative min-w-0">
      <span className="sr-only">{label}</span>
      <ChevronDown aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <select name={name} defaultValue={value} className="h-12 w-full appearance-none rounded-xl border border-line bg-white pr-4 pl-10 text-sm focus:border-[#896041]">
        <option value="">{label}</option>
        {choices.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default async function ContributionsPage({ searchParams }: { searchParams: Promise<ListingSearchParams> }) {
  const [params, result] = await Promise.all([searchParams, getContributions()]);
  const typeParam = firstParam(params, "type");
  const type = typeParam === "مختلطة" ? "متعددة الاستخدام" : typeParam;
  const city = firstParam(params, "city");
  const status = firstParam(params, "status");
  const hasFilters = Boolean(type || city || status);
  // Never present the offline catalogue or database fixtures as public offerings.
  const items = result.source === "supabase" ? result.data : [];
  const example = items.find((item) => item.isExample);
  const published = items.filter((item) => !item.isExample && item.publicLicenseNumber);
  const filtered = published.filter((item) =>
    (!type || contributionType(item) === type) &&
    (!city || item.cityAr === city) &&
    (!status || item.stageAr === status)
  );
  const pageSize = 12;
  const total = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(1, Math.min(total, Math.floor(Number(firstParam(params, "page"))) || 1));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pageHref = (n: number) => `/contributions?${new URLSearchParams({ type, city, status, page: String(n) })}#projects`;

  return (
    <>
      <div className="container-page text-right">
        <header className="relative isolate mt-6 flex min-h-80 flex-col justify-end overflow-hidden rounded-2xl bg-ink px-6 py-9 text-white md:min-h-96 md:p-14">
          <Image src="/images/district.webp" alt="" fill priority className="-z-20 object-cover" sizes="(min-width: 1400px) 1320px, 96vw" />
          <div className="absolute inset-0 -z-10 bg-linear-to-l from-[#201911]/90 via-[#201911]/60 to-[#201911]/20" />
          <h1 className="font-display text-[clamp(2.2rem,4.5vw,4rem)] font-bold leading-snug">المساهمات العقارية</h1>
          <p className="mt-4 max-w-xl leading-8 text-white/95 md:text-lg md:leading-9">
            يشترك المساهمون في تملّك عقار وتطويره ثم بيعه. تثبت شهادة المساهمة حصتك في المشروع، ولا تمنحك ملكية وحدة محددة.
          </p>
          <a href="#verification" className="mt-6 inline-flex min-h-12 w-fit items-center gap-3 rounded-full bg-white px-6 font-bold text-ink! transition-colors hover:bg-ivory">
            كيف أتحقّق من الترخيص؟ <ArrowDown aria-hidden className="size-4" />
          </a>
        </header>

        <section id="projects" className="mt-10 scroll-mt-28 md:mt-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-3xl font-bold">المساهمات المنشورة</h2>
            {hasFilters && <Link href="/contributions#projects" className="font-bold text-[#896041] hover:underline">إلغاء التصفية</Link>}
          </div>
          {published.length > 0 && (
            <form action="/contributions#projects" key={JSON.stringify([type, city, status])} className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
              <SelectBox label="كل الاستخدامات" name="type" value={type} options={published.map(contributionType)} />
              <SelectBox label="كل المدن" name="city" value={city} options={published.map((item) => item.cityAr)} />
              <SelectBox label="كل المراحل" name="status" value={status} options={published.map((item) => item.stageAr)} />
              <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-ink px-8 font-bold text-white transition-colors hover:bg-[#896041]">
                <Search aria-hidden className="size-4" /> بحث
              </button>
            </form>
          )}

          {result.error || result.source !== "supabase" ? (
            <p role="alert" className="mt-5 text-muted">
              تعذّر تحميل المساهمات الآن. <Link href="/contributions" className="font-bold text-[#896041] hover:underline">أعد المحاولة</Link>
            </p>
          ) : visible.length ? (
            <>
              <p className="mt-5 leading-8 text-muted">المعلومات للاطلاع فقط. حفظ المشروع لا يحجز حصة، والعوائد ورأس المال غير مضمونين.</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((item) => <ContributionCard key={item.id} contribution={item} />)}
              </div>
              {total > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-5 text-sm font-bold" aria-label="صفحات المساهمات">
                  {page > 1 && <Link href={pageHref(page - 1)} className="px-3 py-3 hover:underline">السابق</Link>}
                  <span aria-current="page">صفحة {page} من {total}</span>
                  {page < total && <Link href={pageHref(page + 1)} className="px-3 py-3 hover:underline">التالي</Link>}
                </nav>
              )}
            </>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white px-6 py-6">
              <p className="leading-8 text-muted">{published.length ? "لم نجد مساهمات تطابق خياراتك." : "لا توجد مساهمات منشورة حاليًا. يمكنك التعرّف على طريقة قراءة بيانات المشروع."}</p>
              {!published.length && (
                <Link href={example ? `/contributions/${example.slug}` : "/faq"} className="inline-flex min-h-11 items-center gap-3 font-bold text-[#896041] hover:underline">
                  {example ? "استعرض مثالًا تعليميًا" : "الأسئلة الشائعة"} <ArrowLeft aria-hidden className="size-4" />
                </Link>
              )}
            </div>
          )}
        </section>
        <ContributionGuide />
      </div>
      <FinalCTA />
    </>
  );
}
