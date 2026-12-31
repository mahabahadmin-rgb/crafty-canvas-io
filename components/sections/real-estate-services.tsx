import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { getServices } from "@/lib/supabase/mahabah";
import type { ServiceItem } from "@/lib/data/services";
import { featuredServices, providerSpecializations } from "@/lib/data/services";

export function ServiceGrid({
  services,
  illustrated = false,
}: {
  services: ServiceItem[];
  illustrated?: boolean;
}) {
  return (
    <div className="service-grid">
      {services.map((item, index) => (
        <Link key={item.id} href={`/services/${encodeURIComponent(item.slug)}`}>
          {illustrated && (
            <div className="service-art">
              <Image
                src={`/images/elevation-${(index % 4) + 1}.svg`}
                width={360}
                height={215}
                alt=""
              />
            </div>
          )}
          <span className="service-meta">
            {!illustrated && <item.icon size={32} strokeWidth={1.5} />}
            <span dir="ltr">{String(index + 1).padStart(2, "0")}</span>
          </span>
          <h3>{item.titleAr}</h3>
          <p>{item.descriptionAr}</p>
          <span className="service-more">
            عرض التفاصيل <ArrowLeft size={18} />
          </span>
        </Link>
      ))}
    </div>
  );
}

export async function RealEstateServices() {
  const { data, error } = await getServices();
  const featured = featuredServices.flatMap((copy) => {
    const active = data.find((item) => item.slug === copy.slug || item.titleAr === copy.titleAr);
    return active ? [{ ...copy, id: active.id, slug: active.slug }] : [];
  });
  const others = data.filter((item) => !featured.some(({ id }) => item.id === id));
  return (
    <section className="container-page collection" id="services">
      <div className="section-lead">
        <div>
          <p className="eyebrow">خدمات مهابة</p>
          <h2>الخدمات العقارية</h2>
          <p className="about-intro">
            نقدم لك حلولاً متكاملة لإدارة وتطوير أصولك العقارية باحترافية
          </p>
        </div>
      </div>
      <form action="/services#catalog" className="service-search">
        <label htmlFor="home-service">ابحث حسب التخصص</label>
        <select name="type" id="home-service">
          <option value="">جميع التخصصات</option>
          {providerSpecializations.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <button className="action solid" type="submit">
          بحث <Search />
        </button>
      </form>
      {error ? (
        <p role="status" className="catalog-note">
          نعرض نسخة محفوظة من دليل الخدمات. <Link href="/services">تحديث الدليل</Link>
        </p>
      ) : null}
      <ServiceGrid illustrated services={[...featured, ...others].slice(0, 12)} />
      <div className="collection-action">
        <Link className="text-action" href="/services">
          جميع الخدمات <ArrowLeft />
        </Link>
      </div>
    </section>
  );
}
