import Link from "next/link";
import {
  Boxes,
  Building2,
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  Fingerprint,
  HandCoins,
  Landmark,
  SearchCheck,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/landing-motion";

const offerings: Array<{ title: string; icon: LucideIcon }> = [
  { title: "تحويل الأصول إلى مساهمات منظمة", icon: Building2 },
  { title: "دراسة وتحليل الأصول العقارية", icon: SearchCheck },
  { title: "هيكلة المساهمات العقارية", icon: Boxes },
  { title: "إدارة رحلة الطرح والتشغيل", icon: ClipboardCheck },
  { title: "التنسيق مع مزودي الخدمات", icon: Users },
  { title: "المتابعة حتى التخارج وتوزيع العوائد", icon: HandCoins },
];

const trust: Array<{ title: string; icon: LucideIcon }> = [
  { title: "النفاذ الوطني", icon: Fingerprint },
  { title: "واثق", icon: Landmark },
  { title: "الهيئة العامة للعقار", icon: FileSearch },
  { title: "التوقيع الإلكتروني", icon: FileCheck2 },
];

function MiniCard({ title, icon: Icon }: { title: string; icon: LucideIcon }) {
  return (
    <article className="group flex flex-col items-center gap-2 rounded-lg border border-line bg-white/72 p-4 text-center transition duration-300 hover:-translate-y-1 hover:border-[#A7815E]/55 hover:bg-white">
      <Icon className="h-8 w-8 stroke-[1.5] text-[#A7815E] transition duration-300 group-hover:scale-105" />
      <p className="text-xs font-extrabold leading-6 text-navy">{title}</p>
    </article>
  );
}

export function AboutHighlights() {
  return (
    <section className="py-3" id="about">
      <Reveal className="landing-container rounded-lg border border-line bg-white/44 p-4 shadow-[0_10px_24px_rgb(29_25_22/0.03)] md:px-8">
        <div className="mb-5 grid items-center gap-3 md:grid-cols-[150px_1fr_150px]">
          <Link href="/about" className="inline-flex h-9 w-max items-center justify-center rounded-md border border-[#A7815E]/45 bg-white px-4 text-xs font-extrabold text-[#1D1916] transition hover:bg-[#A7815E] hover:text-white">
            تعرف على مهابة
          </Link>
          <div className="text-center">
            <h2 className="gold-divider justify-center font-display text-3xl font-extrabold text-[#1D1916]">ماذا تقدم مهابة؟</h2>
            <p className="mt-2 text-sm font-bold text-muted">منظومة متكاملة لتحويل الأصول العقارية إلى مساهمات منظمة وفق أعلى معايير الحوكمة والامتثال</p>
          </div>
          <div />
        </div>
        <Stagger className="grid gap-3 md:grid-cols-3 lg:grid-cols-6" stagger={0.045}>
          {offerings.map((item) => <StaggerItem key={item.title}><MiniCard {...item} /></StaggerItem>)}
        </Stagger>

        <div className="mt-6 border-t border-line pt-5">
          <h3 className="text-center font-display text-xl font-extrabold text-[#1D1916]">الثقة الرقمية</h3>
          <Stagger className="mt-4 grid gap-3 md:grid-cols-4" stagger={0.045}>
            {trust.map((item) => <StaggerItem key={item.title}><MiniCard {...item} /></StaggerItem>)}
          </Stagger>
        </div>
      </Reveal>
    </section>
  );
}
