import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin } from "lucide-react";
import { getContributionBySlug, getContributions, getServices } from "@/lib/supabase/mahabah";
import { FinalCTA } from "@/components/sections/final-cta";
import { InterestActionButton } from "@/components/dashboard/dashboard-actions";
import { ContributionCard } from "@/components/ui/cards";
import { decodeSlug, formatArea, formatSar } from "@/lib/utils";
import { ContributionGuide } from "../guide";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

const publicProject = cache(async (slug: string) => {
  const result = await getContributionBySlug(slug);
  const item = result.data;
  if (result.source !== "supabase" || !item || (!item.isExample && !item.publicLicenseNumber)) notFound();
  return item;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await publicProject(decodeSlug((await params).slug));
  if (item.isExample) {
    return {
      title: "مثال تعليمي على قراءة بيانات مساهمة",
      description: "شرح مبسّط لقراءة رأس المال والمدة في مشروع افتراضي غير مطروح للاكتتاب.",
      robots: { index: false, follow: false },
    };
  }
  return { title: item.titleAr, description: item.excerptAr, alternates: { canonical: `/contributions/${item.slug}` } };
}

export default async function ContributionDetailPage({ params }: Props) {
  const item = await publicProject(decodeSlug((await params).slug));
  const [relatedResult, servicesResult] = await Promise.all([getContributions(), getServices()]);
  const related = relatedResult.source === "supabase"
    ? relatedResult.data.filter((other) => other.slug !== item.slug && !other.isExample && other.publicLicenseNumber).slice(0, 3)
    : [];
  const services = servicesResult.data.slice(0, 6);
  const illustrative = item.isExample || !item.image || item.image.startsWith("/images/");
  const facts = [
    ["المدينة", item.cityAr],
    ["الحي", item.district],
    ["مرحلة المساهمة", item.isExample ? undefined : item.stageAr],
    ["رأس المال", item.capitalSar > 0 ? formatSar(item.capitalSar) : undefined],
    ["المدة بالأشهر", item.durationMonths > 0 ? String(item.durationMonths) : undefined],
    ["نوع الاستخدام", item.usageType],
    ["المساحة", item.areaSqm ? formatArea(item.areaSqm) : undefined],
    ["عدد الوحدات", item.unitsCount ? String(item.unitsCount) : undefined],
    ["رقم الترخيص", item.publicLicenseNumber],
    ["الجهة الطارحة", item.offeringEntity],
    ["منصة الطرح", item.offeringPlatform],
  ].filter(([, value]) => Boolean(value));

  return (
    <>
      <div className="container-page text-right [overflow-wrap:anywhere]">
        <nav aria-label="مسار الصفحة" className="my-7 flex items-center gap-3 text-sm font-bold text-muted">
          <Link href="/" className="hover:underline">الرئيسية</Link>
          <span aria-hidden>/</span>
          <Link href="/contributions" className="hover:underline">المساهمات العقارية</Link>
        </nav>

        <header className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            {item.isExample && (
              <p className="mb-4 font-bold text-[#896041]">مثال تعليمي · غير متاح للاكتتاب</p>
            )}
            <h1 className="font-display text-[clamp(2rem,4vw,4rem)] font-bold leading-snug">{item.titleAr}</h1>
            <p className="mt-3 flex items-center gap-2 text-muted"><MapPin aria-hidden className="size-4" />{item.cityAr}</p>
            <p className="mt-5 whitespace-pre-line text-lg leading-9 text-muted">
              {item.isExample
                ? "هذه بيانات افتراضية لتوضيح طريقة قراءة المشروع. يبيّن رأس المال حجم المساهمة كاملة، ويُحدّد مبلغ المشاركة للفرد في وثائق الطرح. وقد تختلف مدة التنفيذ الفعلية عن التقديرات."
                : item.excerptAr}
            </p>
            {!item.isExample && (
              <div className="mt-6 flex flex-wrap gap-3">
                <InterestActionButton
                  entityType="contribution" entityId={item.id} slug={item.slug} title={item.titleAr}
                  className="inline-flex min-h-12 items-center gap-3 rounded-full border border-line bg-white px-6 font-bold text-[#896041] transition-colors hover:border-[#896041]"
                  icon="heart" iconClassName="size-4" activeIconClassName="size-4 fill-current"
                  activeLabel="إزالة من المحفوظات" inactiveLabel="حفظ المساهمة"
                />
              </div>
            )}
          </div>
          <figure className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
            <Image src={illustrative ? "/images/riyadh.webp" : item.image} alt="" fill priority className="object-cover" sizes="(max-width: 1023px) 95vw, 48vw" />
            {illustrative && <figcaption className="absolute right-4 bottom-4 rounded-full bg-ink/80 px-4 py-2 text-xs text-white">صورة توضيحية</figcaption>}
          </figure>
        </header>

        <section className="mt-12">
          <h2 className="text-3xl font-bold">{item.isExample ? "بيانات المثال" : "بيانات المساهمة"}</h2>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3 lg:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label} className="border-t border-line pt-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-2 text-lg font-bold"><bdi>{value}</bdi></dd>
              </div>
            ))}
          </dl>
        </section>

        <ContributionGuide />

        {!item.isExample && item.publicOfferingUrl && (
          <section className="mb-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line bg-white p-6 md:p-9">
            <div>
              <h2 className="text-2xl font-bold">وثائق الطرح</h2>
              <p className="mt-3 max-w-2xl leading-8 text-muted">تأكّد من عنوان موقع الجهة الطارحة قبل الانتقال إليه، وراجع شروط الأهلية ومواعيد الاكتتاب لديها. حفظ المشروع هنا لا يحجز لك حصة.</p>
            </div>
            <a href={item.publicOfferingUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-12 max-w-full items-center gap-3 rounded-full bg-ink px-6 font-bold text-white! transition-colors hover:bg-[#896041]">
              <span dir="ltr">{new URL(item.publicOfferingUrl).hostname}</span>
              <span className="sr-only">الانتقال إلى جهة الطرح في نافذة جديدة</span>
              <ExternalLink aria-hidden className="size-4 shrink-0" />
            </a>
          </section>
        )}

        {related.length > 0 && (
          <section className="mb-14">
            <h2 className="mb-6 text-3xl font-bold">مساهمات أخرى</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((other) => <ContributionCard key={other.id} contribution={other} />)}
            </div>
          </section>
        )}

        <section className="mb-14 grid items-start gap-7 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <h2 className="text-3xl font-bold">خدمات عقارية</h2>
            <Link href="/request-study" className="mt-3 inline-flex min-h-11 items-center gap-3 font-bold text-[#896041] hover:underline">
              اطلب خدمة <ArrowLeft aria-hidden className="size-4" />
            </Link>
          </div>
          <div className="grid gap-x-8 md:grid-cols-2">
            {services.map((service) => (
              <Link key={service.id} href={`/services/${service.slug}`} className="flex items-center justify-between gap-3 border-t border-line py-5 font-bold transition-colors hover:text-[#896041]">
                {service.titleAr}<ArrowLeft aria-hidden className="size-4 shrink-0 text-[#896041]" />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <FinalCTA />
    </>
  );
}
