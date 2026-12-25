import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft, MapPin } from "lucide-react";
import { getContributions } from "@/lib/supabase/mahabah";
import type { Contribution } from "@/lib/types";
import { formatSar } from "@/lib/utils";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/landing-motion";

function LandingContributionCard({ item }: { item: Contribution }) {
  return (
    <article className="group overflow-hidden rounded-md border border-[#A7815E]/48 bg-[#111820] p-3 text-center text-white shadow-[0_14px_30px_rgb(0_0_0/0.16)] transition duration-300 hover:-translate-y-1 hover:border-[#B89A7A] hover:shadow-[0_24px_48px_rgb(0_0_0/0.22)]">
      <div className="relative h-32 overflow-hidden rounded-md bg-white/8">
        <Image src={item.image} alt="" fill className="object-cover grayscale-[8%] sepia-[8%] transition duration-700 ease-out group-hover:scale-105" sizes="25vw" />
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#111820] to-transparent" />
      </div>
      <h3 className="mt-3 font-display text-xl font-extrabold">{item.titleAr}</h3>
      <p className="mt-1 flex items-center justify-center gap-1 text-sm font-bold text-[#B89A7A]">
        <MapPin className="h-3.5 w-3.5" />
        {item.cityAr}
      </p>
      <p className="mt-3 text-xs font-bold text-white/62">رأس المال <span className="text-white">{formatSar(item.capitalSar)}</span></p>
      <Link href={`/contributions/${item.slug}`} className="mt-3 inline-flex items-center justify-center gap-2 text-sm font-extrabold text-[#B89A7A] transition group-hover:text-white">
        عرض المشروع
        <ArrowUpLeft className="h-4 w-4 transition duration-300 group-hover:-translate-x-0.5 group-hover:translate-y-0.5" />
      </Link>
    </article>
  );
}

export async function ContributionsShowcase() {
  // Only approved contributions are public; show the three newest.
  const contributions = (await getContributions()).data.slice(0, 3);
  if (contributions.length === 0) return null;

  return (
    <section className="py-3" id="contributions">
      <Reveal className="landing-container relative overflow-hidden rounded-lg px-5 py-5 shadow-[0_24px_65px_rgb(24_23_21/0.18)] md:px-8 navy-panel" direction="up">
        <div className="relative z-10 mb-5 grid items-center gap-3 md:grid-cols-[170px_1fr_170px]">
          <Link href="/contributions" className="inline-flex h-10 w-max items-center rounded-md border border-[#A7815E]/45 bg-transparent px-4 text-xs font-extrabold text-[#B89A7A] transition hover:bg-[#A7815E] hover:text-white">
            عرض جميع المساهمات
          </Link>
          <div className="text-center">
            <h2 className="gold-divider justify-center font-display text-3xl font-extrabold text-white">المساهمات العقارية</h2>
            <p className="mt-1 text-sm font-bold text-white/64">مشاريع عقارية مدروسة عبر بوابة الطرح الرسمية للجهات المرخصة</p>
          </div>
          <div />
        </div>
        <Stagger className="landing-three-grid relative z-10 no-scrollbar flex gap-4 overflow-x-auto pb-3" delay={0.12}>
          {contributions.map((item) => <StaggerItem key={item.id} className="mobile-contribution"><LandingContributionCard item={item} /></StaggerItem>)}
        </Stagger>
      </Reveal>
    </section>
  );
}
