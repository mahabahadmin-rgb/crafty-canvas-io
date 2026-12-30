import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function FinalCTA() {
  return (
    <section className="closing-banner">
      <Image src="/images/skyline.webp" alt="" fill className="object-cover" sizes="100vw" />
      <div className="container-page">
        <h2>لديك أصل عقاري؟</h2>
        <p>أرسل تفاصيل عقارك لنراجع معك إمكانات تطويره.</p>
        <Link className="action sand" href="/submit-asset">
          إضافة أصل عقاري <ArrowLeft />
        </Link>
      </div>
    </section>
  );
}
