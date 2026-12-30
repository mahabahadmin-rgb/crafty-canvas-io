import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";

const registers = [
  {
    title: "رخصة المشروع",
    instruction: "ابحث باسم المشروع أو رقم الرخصة، وطابق اسم المطوّر مع وثائق المساهمة.",
    label: "الهيئة العامة للعقار",
    href: "https://rega.gov.sa/rega-services/real-estate-inquiries/استعلام-عن-المشاريع-المرخصة-في-البيع-والتأجير-على-الخارطة-المساهمات-العقارية/",
  },
  {
    title: "ترخيص جهة الطرح",
    instruction: "ابحث باسم مؤسسة السوق المالية التي تتولى الطرح وتحقّق من ترخيصها في نشاط «ترتيب».",
    label: "هيئة السوق المالية",
    href: "https://cma.gov.sa/Market/AuthorisedPersons/Pages/default.aspx",
  },
];

export function ContributionGuide() {
  return (
    <section id="verification" className="my-14 grid scroll-mt-28 gap-9 border-t border-line pt-10 text-right md:my-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
      <div>
        <p className="mb-3 text-sm font-bold text-[#896041]">قبل اتخاذ القرار</p>
        <h2 className="font-display text-3xl font-bold leading-snug md:text-4xl">كيف تتحقّق من المساهمة؟</h2>
        <p className="mt-4 max-w-lg leading-8 text-muted">
          راجع وثائق الطرح والرسوم وشروط التخارج. قد يتأخر البيع أو ترتفع تكلفة التطوير، وقد تخسر جزءًا من رأس مالك أو كله.
        </p>
        <Link href="/disclaimer#legal-section-6" className="mt-3 inline-flex min-h-11 items-center gap-2 font-bold text-[#896041] hover:underline">
          اقرأ عن المخاطر
          <ArrowUpLeft className="size-4" aria-hidden />
        </Link>
      </div>
      <ol className="divide-y divide-line">
        {registers.map(({ title, instruction, label, href }, i) => (
          <li key={href} className="grid grid-cols-[auto_1fr] gap-x-4 py-5 first:pt-0 last:pb-0">
            <span aria-hidden className="pt-1 text-sm font-bold tabular-nums text-[#896041]">0{i + 1}</span>
            <div>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-2 leading-8 text-muted">{instruction}</p>
              <a href={href} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#896041] hover:underline">
                {label}
                <span className="sr-only"> (يفتح في نافذة جديدة)</span>
                <ArrowUpLeft aria-hidden className="size-4 motion-safe:transition-transform motion-safe:group-hover:-translate-x-1" />
              </a>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
