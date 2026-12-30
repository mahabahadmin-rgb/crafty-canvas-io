import Link from "next/link";
import { ArrowUp, ArrowUpLeft, Mail, Phone } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";

const groups = [
  {
    title: "استكشف مهابة",
    links: [
      ["/about", "عن مهابة"],
      ["/assets", "الأصول العقارية"],
      ["/contributions", "المساهمات العقارية"],
      ["/services", "الخدمات العقارية"],
      ["/media", "المركز الإعلامي"],
    ],
  },
  {
    title: "روابط سريعة",
    links: [
      ["/submit-asset", "إضافة أصل عقاري"],
      ["/request-study", "طلب خدمة عقارية"],
      ["/blog", "المدونة"],
      ["/news", "الأخبار"],
      ["/faq", "الأسئلة الشائعة"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container-page">
        <div className="footer-columns">
          <div className="footer-brand">
            <BrandLogo height={108} src="/brand/mahabah-logo-light.png" />
            <p>منصة سعودية متخصصة في تطوير الأصول العقارية وتحويلها إلى مساهمات عقارية منظمة.</p>
          </div>
          {groups.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="footer-contact">
            <h2>تواصل معنا</h2>
            <address>
              <a href="tel:0510515010">
                <Phone />
                <bdi dir="ltr">0510515010</bdi>
              </a>
              <a href="mailto:info@mahabah.sa">
                <Mail />
                <bdi dir="ltr">info@mahabah.sa</bdi>
              </a>
              <a href="https://x.com/mahabah_sa" aria-label="حساب مهابة على منصة إكس">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M2 2h6.5l5.1 7.1L19.8 2H22l-7.4 8.5L22.8 22h-6.5l-5.5-7.7L4.1 22H2l7.8-9L2 2Zm3 1.6 12.1 16.8h2.7L7.6 3.6H5Z" />
                </svg>
                <bdi dir="ltr">@mahabah_sa</bdi>
              </a>
            </address>
            <Link className="footer-message" href="/contact">
              أرسل رسالة <ArrowUpLeft />
            </Link>
          </div>
        </div>
        <a
          className="footer-top"
          href="#main"
          aria-label="العودة إلى أعلى الصفحة"
          title="العودة إلى أعلى الصفحة"
        >
          <ArrowUp size={22} />
        </a>
      </div>
      <div className="footer-skyline" aria-hidden="true" />
      <div className="container-page footer-bottom">
        <p>
          © {new Date().getFullYear()} مهابة لإدارة المساهمات العقارية <span>نسخة تجريبية</span>
        </p>
        <nav aria-label="السياسات">
          <Link href="/terms">الشروط والأحكام</Link>
          <Link href="/privacy">سياسة الخصوصية</Link>
          <Link href="/disclaimer">إخلاء المسؤولية</Link>
        </nav>
      </div>
    </footer>
  );
}
