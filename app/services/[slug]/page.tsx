import type { Metadata } from "next";
import { PageBanner } from "@/components/ui/page-banner";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServices } from "@/lib/supabase/mahabah";
import { ServiceGrid } from "@/components/sections/real-estate-services";
import { FinalCTA } from "@/components/sections/final-cta";
import { decodeSlug } from "@/lib/utils";

// Reads the database, so edits show up without a redeploy.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const servicesResult = await getServices();
  const service = servicesResult.data.find((item) => item.slug === slug);
  return {
    title: service?.titleAr ?? "خدمة عقارية",
    description: service?.descriptionAr,
    alternates: { canonical: `/services/${slug}` },
  };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const servicesResult = await getServices();
  const service = servicesResult.data.find((item) => item.slug === slug);
  if (!service) notFound();
  const related = servicesResult.data.filter((item) => item.id !== service.id).slice(0, 3);
  return (
    <>
      <div className="container-page pb-16">
        <PageBanner title={service.titleAr} description={service.descriptionAr} image="courtyard">
          <Link
            className="action sand"
            href={`/request-study?service=${encodeURIComponent(service.slug)}`}
          >
            طلب هذه الخدمة <ArrowLeft />
          </Link>
        </PageBanner>
        <section className="collection">
          <div className="section-lead">
            <h2>ماذا تشمل الخدمة؟</h2>
            <Link className="text-action" href="/services">
              جميع الخدمات <ArrowLeft />
            </Link>
          </div>
          <dl className="grid gap-6 md:grid-cols-2">
            {[
              ["نوع الخدمة", service.levelAr],
              ["المدة التقديرية", service.durationAr],
              ["مخرجات الخدمة", service.outputsAr],
              ["الفئات المستفيدة", "ملاك الأصول العقارية، المستثمرون، الشركات العقارية"],
            ].map(([label, value]) => (
              <div key={label} className="border-t border-line pt-6">
                <dt className="text-muted">{label}</dt>
                <dd className="mt-3 text-xl font-semibold">{value || "حسب نطاق الطلب"}</dd>
              </div>
            ))}
          </dl>
        </section>
        <Link className="action bordered" href="/contact">
          تواصل معنا <ArrowLeft />
        </Link>
        {related.length > 0 && (
          <section className="collection">
            <div className="section-lead">
              <h2>خدمات ذات صلة</h2>
            </div>
            <ServiceGrid services={related} />
          </section>
        )}
      </div>
      <FinalCTA />
    </>
  );
}
