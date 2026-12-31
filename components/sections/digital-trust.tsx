import { FileCheck2, FileSearch, Fingerprint, Landmark } from "lucide-react";

const trust = [
  { title: "النفاذ الوطني", icon: Fingerprint },
  { title: "واثق", icon: FileSearch },
  { title: "الهيئة العامة للعقار", icon: Landmark },
  { title: "التوقيع الإلكتروني", icon: FileCheck2 },
];

export function DigitalTrust() {
  return (
    <section className="trust-band" id="trust">
      <div className="container-page">
        <div>
          <h2>الثقة الرقمية</h2>
          <p>تحقّق من القنوات الرسمية لكل إجراء قبل مشاركة بياناتك أو توقيع أي مستند.</p>
        </div>
        <ul>
          {trust.map(({ title, icon: Icon }) => (
            <li key={title}>
              <Icon size={38} strokeWidth={1.3} />
              {title}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
