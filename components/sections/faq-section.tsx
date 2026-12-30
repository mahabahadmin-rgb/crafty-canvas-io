import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { faqs } from "@/lib/data/faqs";

export function FAQSection({ added = [] }: { added?: Array<{ question: string; answer: string }> }) {
  const items = [...faqs, ...added.map((item, i) => ({ id: `added-${i}`, questionAr: item.question, answerAr: item.answer }))];

  return (
    <section className="grid items-start gap-9 pt-10 text-right md:pt-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
      <header className="lg:sticky lg:top-28">
        <h1 className="font-display text-[clamp(2.2rem,4.5vw,4rem)] font-bold leading-snug">الأسئلة الشائعة</h1>
        <p className="mt-4 max-w-md text-lg leading-9 text-muted">
          من تقديم عقارك للدراسة إلى فهم شروط المساهمة ومخاطرها.
        </p>
        <Link href="/contact" className="mt-3 inline-flex min-h-11 items-center gap-3 font-bold text-[#896041] hover:underline">
          اسأل فريق مهابة <ArrowLeft aria-hidden className="size-4" />
        </Link>
        <div className="relative mt-7 hidden aspect-[1.75] overflow-hidden rounded-2xl lg:block">
          <Image src="/images/district.webp" alt="" fill className="object-cover" sizes="(min-width: 1024px) 37vw, 0px" />
        </div>
      </header>
      <div className="min-w-0 divide-y divide-line border-y border-line">
        {items.map((faq, i) => (
          <details key={faq.id} name="faq" open={i === 0} className="group [overflow-wrap:anywhere]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 text-lg font-bold leading-8 transition-colors group-open:text-[#896041] hover:text-[#896041] [&::-webkit-details-marker]:hidden">
              {faq.questionAr}
              <Plus aria-hidden className="size-5 shrink-0 text-[#896041] transition-transform group-open:rotate-45 motion-reduce:transition-none" />
            </summary>
            <p className="whitespace-pre-line pb-6 leading-9 text-muted md:pl-10">{faq.answerAr}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
