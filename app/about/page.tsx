import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FinalCTA } from "@/components/sections/final-cta";
import { Reveal } from "@/components/ui/landing-motion";

export const metadata: Metadata = {
  title: "عن مهابة",
  alternates: { canonical: "/about" },
  description: "تعرّف على دور مهابة في دراسة الأصول العقارية ومساعدة الملاك على فهم خيارات التطوير ومتطلبات المساهمات العقارية في السعودية.",
};

const steps = [
  {
    title: "توصيف العقار",
    copy: "نبدأ بالموقع والمساحة والاستخدام الحالي ووثائق الملكية. تساعدنا هذه التفاصيل على تحديد ما يحتاج إلى مراجعة قبل دراسة المشروع.",
  },
  {
    title: "دراسة خيارات التطوير",
    copy: "تختلف احتياجات الأرض الخام عن احتياجات المبنى القائم. نساعدك على تحديد نطاق الدراسة وطلب التقييم أو الاستشارة التي تناسب أصلك.",
  },
  {
    title: "تحديد الخطوة التالية",
    copy: "تساعدك نتائج الدراسة على اختيار مسار التطوير. إذا كانت المساهمة العقارية أحد الخيارات، تبدأ بعدها إجراءات التأهيل والترخيص مع الجهات المختصة.",
  },
];

export default function AboutPage() {
  return (
    <>
      <div className="container-page text-right">
        <header className="grid items-center gap-8 py-9 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-14">
          <div>
            <p className="mb-4 text-sm font-bold text-[#896041]">عن مهابة</p>
            <h1 className="font-display text-[clamp(2.3rem,4.35vw,4.4rem)] font-bold leading-[1.4]">
              نبدأ من عقارك
              <span className="block text-[#896041]">وندرس إمكاناته</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-9 text-muted">
              تجمع مهابة في مكان واحد بيانات عقارك وطلبات الدراسة والخدمات المتخصصة، لتتمكّن من مقارنة خيارات التطوير ومتابعة طلباتك من حسابك.
            </p>
            <Link href="/services" className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-full bg-ink px-6 font-bold text-white! transition-colors hover:bg-[#896041]">
              استكشف خدماتنا <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface lg:aspect-[1.12]">
            <Image src="/images/courtyard.webp" alt="" fill priority className="object-cover" sizes="(max-width: 1023px) 95vw, 50vw" />
          </div>
        </header>

        <section className="grid items-start gap-7 border-y border-line py-10 md:py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-32">
            <h2 className="font-display text-3xl font-bold leading-snug md:text-4xl">كيف نعمل مع المالك؟</h2>
            <Link href="/request-study" className="mt-4 inline-flex min-h-11 items-center gap-3 font-bold text-[#896041] hover:underline">
              اطلب دراسة <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </div>
          <ol className="divide-y divide-line">
            {steps.map(({ title, copy }, index) => (
              <li key={title} className="py-8 first:pt-0 last:pb-0">
                <Reveal className="grid grid-cols-[auto_1fr] items-baseline gap-5 md:gap-10">
                  <span aria-hidden className="text-lg font-bold text-[#896041]">0{index + 1}</span>
                  <div>
                    <h3 className="text-2xl font-bold">{title}</h3>
                    <p className="mt-2 leading-8 text-muted">{copy}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-6 py-12 md:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <h2 className="font-display text-3xl font-bold leading-snug md:text-4xl">متى يبدأ طرح المساهمة؟</h2>
          <div>
            <p className="text-lg leading-9 text-muted">
              تقديم الأصل للدراسة لا يمنح إذنًا بطرحه. يتطلب الإعلان عن المساهمة أو تسويقها أو طرحها أو جمع الأموال لها موافقة هيئة السوق المالية وترخيص الهيئة العامة للعقار. وتتولى طرح الشهادات مؤسسة سوق مالية مرخّص لها في نشاط الترتيب.
            </p>
            <Link href="/contributions#verification" className="mt-4 inline-flex min-h-11 items-center gap-3 font-bold text-[#896041] hover:underline">
              تعرّف على خطوات التحقّق <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </div>
      <FinalCTA />
    </>
  );
}
