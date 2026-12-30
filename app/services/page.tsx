import type { Metadata } from "next";
import { PageBanner } from "@/components/ui/page-banner";
import { ServiceGrid } from "@/components/sections/real-estate-services";
import Link from "next/link";
import { ArrowLeft, Search, Star, ShieldCheck, Handshake } from "lucide-react";
import type { ServiceItem } from "@/lib/data/services";
import { providerSpecializations } from "@/lib/data/services";
import { getServices } from "@/lib/supabase/mahabah";
import { FinalCTA } from "@/components/sections/final-cta";

export const metadata: Metadata = {
  title: "الخدمات العقارية",
  alternates: { canonical: "/services" },
  description: "خدمات عقارية متخصصة لدعم الأصول والمشاريع والمساهمات العقارية.",
};

const benefits = [
  { title: "خبرات متخصصة", copy: "فريق عمل متخصص بخبرات عالية في القطاع العقاري.", icon: Star },
  {
    title: "حوكمة وامتثال",
    copy: "جميع خدماتنا وفق أعلى معايير الحوكمة والامتثال.",
    icon: ShieldCheck,
  },
  {
    title: "شبكة شركاء متكاملة",
    copy: "شبكة واسعة من الشركاء المتخصصين لتقديم أفضل الخدمات.",
    icon: Handshake,
  },
];
const journey = ["اختيار الخدمة", "إدخال البيانات", "مراجعة الطلب", "إسناد الخدمة", "بدء التنفيذ"];

const serviceTypes = [
  "استشارة",
  "دراسة",
  "تقييم",
  "هندسية",
  "تسويق",
  "تمويل",
  "قانونية",
  "توثيق",
  "تسجيل",
  ...providerSpecializations.map((specialization) => specialization.value),
];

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

function matchesService(service: ServiceItem, filters: { type: string }) {
  const haystack = normalized(
    `${service.titleAr} ${service.descriptionAr} ${service.outputsAr} ${service.levelAr}`,
  );
  const specialization = providerSpecializations.find((item) => item.value === filters.type);
  return (
    !filters.type ||
    haystack.includes(normalized(filters.type)) ||
    (specialization
      ? specialization.keywords.some((keyword) => haystack.includes(normalized(keyword)))
      : false)
  );
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams?: Promise<ListingSearchParams>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const type = firstParam(resolvedSearchParams, "type").trim();
  const servicesResult = await getServices();
  const services = servicesResult.data.filter((service) => matchesService(service, { type }));

  const options = new Set([...servicesResult.data.map((item) => item.levelAr), ...serviceTypes]);
  return (
    <>
      <div className="container-page">
        <PageBanner
          title="الخدمات العقارية"
          image="studio"
          description="نقدم لك حلولاً متكاملة لإدارة وتطوير أصولك العقارية باحترافية"
        >
          <Link href="/request-study" className="action sand">
            طلب خدمة عقارية <ArrowLeft />
          </Link>
        </PageBanner>
        <form action="/services#catalog" key={type} className="filters">
          <select name="type" defaultValue={type} aria-label="نوع الخدمة">
            <option value="">جميع الخدمات</option>
            {Array.from(options)
              .filter(Boolean)
              .map((option) => (
                <option key={option}>{option}</option>
              ))}
          </select>
          <button className="action solid">
            بحث <Search />
          </button>
        </form>
        <section className="collection" id="catalog">
          <div className="section-lead">
            <h2>دليل الخدمات</h2>
            {type && (
              <Link className="text-action" href="/services#catalog">
                مسح التصفية
              </Link>
            )}
          </div>
          {servicesResult.error ? (
            <p role="alert">
              تعذّر تحديث الخدمات.{" "}
              <Link className="text-action" href="/services">
                أعد المحاولة
              </Link>
            </p>
          ) : null}
          {services.length ? (
            <ServiceGrid services={services} />
          ) : (
            <p>لا توجد خدمات مطابقة حاليًا.</p>
          )}
        </section>
        <section className="collection">
          <div className="section-lead">
            <h2>لماذا خدمات مهابة؟</h2>
          </div>
          <div className="tile-grid">
            {benefits.map(({ title, copy, icon: Icon }) => (
              <article className="border-t border-line pt-6" key={title}>
                <Icon className="text-[var(--bronze)]" />
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="about-intro">{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="collection">
          <div className="section-lead">
            <h2>خطوات طلب الخدمة</h2>
            <Link className="text-action" href="/request-study">
              طلب خدمة عقارية <ArrowLeft />
            </Link>
          </div>
          <ol className="grid gap-4 md:grid-cols-5">
            {journey.map((step, index) => (
              <li
                className="flex items-center gap-4 border-t border-line py-5 font-semibold"
                key={step}
              >
                <span className="text-[var(--bronze)]">0{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>
      </div>
      <FinalCTA />
    </>
  );
}
