import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Banknote, Building2, Calendar, ExternalLink, FileSearch, Layers, MapPin, Ruler } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getContributionBySlug, getContributions, getServices } from "@/lib/supabase/mahabah";
import type { Contribution } from "@/lib/types";
import { FinalCTA } from "@/components/sections/final-cta";
import { InterestActionButton } from "@/components/dashboard/dashboard-actions";
import { decodeSlug, formatSar } from "@/lib/utils";

// Reads the database, so edits show up without a redeploy.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const { data: contribution } = await getContributionBySlug(slug);
  return { title: contribution?.titleAr ?? "مساهمة عقارية", description: contribution?.excerptAr, alternates: { canonical: `/contributions/${slug}` } };
}

function InfoCard({ label, value, icon: Icon }: { label: string; value: string; icon: LucideIcon }) {
  return (
    <article className="rounded-lg border border-line bg-white/72 p-5 text-center">
      <Icon className="mx-auto h-9 w-9 text-[#A7815E]" />
      <h3 className="mt-2 text-xs font-extrabold text-muted">{label}</h3>
      <p className="mt-2 font-display text-lg font-black text-[#1D1916]">{value}</p>
    </article>
  );
}

function SimilarCard({ item }: { item: Contribution }) {
  return (
    <article className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="relative h-32 overflow-hidden bg-surface">
        <Image src={item.image} alt="" fill className="object-cover grayscale-[8%] sepia-[8%]" sizes="25vw" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
      </div>
      <div className="p-4 text-center">
        <h3 className="font-display text-base font-extrabold text-[#1D1916]">{item.titleAr}</h3>
        <p className="mt-2 text-xs font-bold text-muted">رأس المال</p>
        <p className="font-display text-lg font-black text-[#A7815E]">{formatSar(item.capitalSar)}</p>
        <Link href={`/contributions/${item.slug}`} className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-md border border-[#A7815E]/45 text-xs font-extrabold text-[#8F6B4C]">عرض التفاصيل</Link>
      </div>
    </article>
  );
}

function OfferingLink({ href, className }: { href?: string; className: string }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={className}>
      الانتقال إلى جهة الطرح <ExternalLink className="h-4 w-4" />
    </a>
  );
}

export default async function ContributionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const { data: contribution } = await getContributionBySlug(slug);
  if (!contribution) notFound();
  const [relatedResult, servicesResult] = await Promise.all([getContributions(), getServices()]);
  const related = relatedResult.data.filter((item) => item.slug !== contribution.slug).slice(0, 4);
  const relatedServices = servicesResult.data.slice(0, 6);

  // A fact is listed only when the offering actually has it.
  const facts = [
    { label: "المدينة", value: contribution.cityAr, icon: MapPin },
    { label: "الحي", value: contribution.district, icon: MapPin },
    { label: "مرحلة المساهمة", value: contribution.stageAr, icon: BadgeCheck },
    { label: "رأس المال", value: contribution.capitalSar > 0 ? formatSar(contribution.capitalSar) : undefined, icon: Banknote },
    { label: "مدة المساهمة", value: contribution.durationMonths > 0 ? `${contribution.durationMonths} شهراً` : undefined, icon: Calendar },
    { label: "نوع الاستخدام", value: contribution.usageType, icon: Building2 },
    { label: "المساحة", value: contribution.areaSqm ? `${contribution.areaSqm.toLocaleString("en-US")} م²` : undefined, icon: Ruler },
    { label: "عدد الوحدات", value: contribution.unitsCount ? String(contribution.unitsCount) : undefined, icon: Layers },
    { label: "رقم الترخيص", value: contribution.publicLicenseNumber, icon: FileSearch },
    { label: "الجهة الطارحة", value: contribution.offeringEntity, icon: Building2 },
    { label: "منصة الطرح", value: contribution.offeringPlatform, icon: Building2 },
  ].filter((fact): fact is { label: string; value: string; icon: LucideIcon } => Boolean(fact.value));

  return (
    <>
      <section className="section-compact">
        <div className="container-page">
          <nav className="mb-5 text-xs font-bold text-muted">
            <Link href="/">الرئيسية</Link><span className="mx-2 text-[#A7815E]">›</span><Link href="/contributions">المساهمات العقارية</Link><span className="mx-2 text-[#A7815E]">›</span>تفاصيل المساهمة
          </nav>
          <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative h-[350px] overflow-hidden rounded-lg bg-surface">
              <Image src={contribution.image} alt="" fill priority className="object-cover grayscale-[5%] sepia-[6%]" sizes="52vw" />
            </div>
            <div className="text-right">
              <h1 className="font-display text-[clamp(2rem,4vw,4rem)] font-black leading-tight text-[#1D1916]">{contribution.titleAr}</h1>
              <p className="mt-3 flex items-center gap-2 text-sm font-extrabold text-muted"><MapPin className="h-4 w-4 text-[#A7815E]" />{contribution.cityAr}</p>
              {contribution.offeringEntity ? (
                <>
                  <p className="mt-5 text-sm font-bold text-muted">الجهة الطارحة</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-[#1D1916]">{contribution.offeringEntity}</p>
                </>
              ) : null}
              <div className="mt-5 flex flex-wrap gap-3">
                <OfferingLink href={contribution.publicOfferingUrl} className="inline-flex h-12 items-center gap-2 rounded-md bg-[#A7815E] px-7 text-sm font-extrabold text-white" />
                <InterestActionButton
                  entityType="contribution"
                  entityId={contribution.id}
                  slug={contribution.slug}
                  title={contribution.titleAr}
                  className="inline-flex h-12 items-center gap-2 rounded-md border border-[#A7815E]/45 bg-white px-7 text-sm font-extrabold text-[#8F6B4C]"
                  icon="heart"
                  iconClassName="h-4 w-4"
                  activeIconClassName="h-4 w-4 fill-current"
                  activeLabel="إزالة الاهتمام"
                  inactiveLabel="الاهتمام بالمساهمة"
                />
              </div>
            </div>
          </div>

          {contribution.excerptAr ? (
            <section className="mt-8 rounded-lg border border-line bg-white/72 p-5 text-right">
              <h2 className="font-display text-2xl font-extrabold text-[#1D1916]">نبذة عن المساهمة</h2>
              <p className="mt-3 whitespace-pre-line text-sm font-bold leading-9 text-muted">{contribution.excerptAr}</p>
            </section>
          ) : null}

          <section className="mt-7">
            <h2 className="mb-5 text-center font-display text-2xl font-extrabold text-[#1D1916]">معلومات المساهمة</h2>
            <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
              {facts.map((fact) => <InfoCard key={fact.label} label={fact.label} value={fact.value} icon={fact.icon} />)}
            </div>
          </section>

          {contribution.publicOfferingUrl ? (
            <section className="mt-7 rounded-lg border border-line bg-white/72 p-5 text-right">
              <h2 className="font-display text-2xl font-extrabold text-[#1D1916]">الاستثمار متاح عبر الجهة المرخصة</h2>
              <p className="mt-3 text-sm font-bold leading-8 text-muted">للاطلاع على شروط الاستثمار والتفاصيل الكاملة يرجى زيارة موقع الجهة الطارحة.</p>
              <OfferingLink href={contribution.publicOfferingUrl} className="mt-5 inline-flex h-12 items-center gap-2 rounded-md bg-[#A7815E] px-7 text-sm font-extrabold text-white" />
            </section>
          ) : null}

          <section className="mt-7">
            <h2 className="mb-5 text-center font-display text-2xl font-extrabold text-[#1D1916]">خدمات مرتبطة بالمساهمة</h2>
            <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
              {relatedServices.map((service) => {
                const Icon = service.icon;
                return (
                  <Link key={service.id} href={`/services/${service.slug}`} className="rounded-lg border border-line bg-white/72 p-4 text-center">
                    <Icon className="mx-auto h-8 w-8 text-[#A7815E]" />
                    <h3 className="mt-2 text-xs font-extrabold leading-6 text-[#1D1916]">{service.titleAr}</h3>
                  </Link>
                );
              })}
            </div>
            <div className="mt-5 text-center">
              <Link href="/request-study" className="inline-flex h-11 items-center rounded-md border border-[#A7815E]/45 px-7 text-sm font-extrabold text-[#8F6B4C]">طلب خدمة عقارية +</Link>
            </div>
          </section>

          {related.length ? (
            <section className="mt-8">
              <div className="mb-5 grid items-center gap-3 md:grid-cols-[160px_1fr_160px]">
                <Link href="/contributions" className="inline-flex h-10 w-max items-center rounded-md border border-line bg-white px-4 text-xs font-extrabold text-navy">عرض جميع المساهمات</Link>
                <h2 className="justify-center text-center font-display text-3xl font-extrabold text-[#1D1916] gold-divider">مساهمات مشابهة</h2>
                <div />
              </div>
              <div className="grid gap-4 md:grid-cols-4">
                {related.map((item) => <SimilarCard key={item.id} item={item} />)}
              </div>
            </section>
          ) : null}
        </div>
      </section>
      <FinalCTA />
    </>
  );
}
