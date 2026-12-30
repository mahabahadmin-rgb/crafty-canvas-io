"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  FileCheck2,
  FileSearch,
  Fingerprint,
  Landmark,
  Plus,
} from "lucide-react";

const stages = [
  {
    title: "تحويل الأصول إلى مساهمات منظمة",
    image: "studio",
    label: "تطوير الأصول",
    copy: "تبدأ الرحلة بدراسة الأصل والفرص والتحديات. ويتطلب الطرح والإعلان استيفاء التراخيص والموافقات النظامية.",
  },
  {
    title: "دراسة وتحليل الأصول العقارية",
    image: "plots",
    label: "تحليل الموقع",
    copy: "نراجع موقع العقار ومساحته واستخداماته الممكنة، ونقارن خيارات التطوير في ضوء احتياجات السوق.",
  },
  {
    title: "هيكلة المساهمات العقارية",
    image: "district",
    label: "هيكلة المشروع",
    copy: "نحدّد نطاق المشروع وتكاليفه ومصادر التمويل المقترحة، ونوضّح مسؤوليات الأطراف ومخاطر التنفيذ.",
  },
  {
    title: "إدارة رحلة الطرح والتشغيل",
    image: "skyline",
    label: "الطرح والتشغيل",
    copy: "ننسّق إجراءات الطرح مع الجهات المرخّصة بعد استيفاء الموافقات، ونتابع التنفيذ وفق الجدول المعتمد.",
  },
  {
    title: "التنسيق مع مزودي الخدمات",
    image: "courtyard",
    label: "شركاء التنفيذ",
    copy: "نحدّد احتياجات المشروع من التقييم والهندسة والخدمات القانونية، ونتابع تسليم الأعمال مع المختصين.",
  },
  {
    title: "المتابعة حتى التخارج وتوزيع العوائد",
    image: "riyadh",
    label: "التخارج",
    copy: "نتابع إجراءات البيع وتسوية الالتزامات وتوزيع صافي المتحصلات بحسب وثائق المساهمة ونتائج المشروع.",
  },
];

const trust = [
  { title: "النفاذ الوطني", icon: Fingerprint },
  { title: "واثق", icon: FileSearch },
  { title: "الهيئة العامة للعقار", icon: Landmark },
  { title: "التوقيع الإلكتروني", icon: FileCheck2 },
];

export function AboutHighlights() {
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(true);
  const current = stages[active];
  function selectStage(index: number) {
    setExpanded(index !== active || !expanded);
    setActive(index);
  }
  function move(delta: number) {
    setExpanded(true);
    setActive((i) => (i + delta + stages.length) % stages.length);
  }

  return (
    <section id="about">
      <div className="container-page process">
        <div className="process-intro">
          <p className="eyebrow">عن مهابة</p>
          <h2>
            ماذا تقدم <em>مهابة؟</em>
          </h2>
          <p className="about-intro">
            منظومة متكاملة لتحويل الأصول العقارية إلى مساهمات منظمة وفق أعلى معايير الحوكمة
            والامتثال
          </p>
        </div>
        <figure className="process-photo">
          <div className="process-pan">
            {stages.map(({ image }, i) => (
              <div key={image} className={i === active ? "selected" : ""}>
                <Image
                  src={`/images/${image}.webp`}
                  alt=""
                  fill
                  sizes="(max-width: 800px) 90vw, 45vw"
                />
                {image === "plots" && (
                  <svg
                    className="parcel"
                    viewBox="0 0 420 280"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                  >
                    <path
                      d="M81 119 226 38 296 126 152 215Z"
                      stroke="#fff3da"
                      strokeWidth="1.2"
                      fill="#ffda8570"
                      pathLength="1"
                    />
                    {[
                      [81, 119],
                      [226, 38],
                      [296, 126],
                      [152, 215],
                    ].map(([x, y]) => (
                      <circle key={x} cx={x} cy={y} r="3" stroke="#fff" fill="#794729" />
                    ))}
                  </svg>
                )}
              </div>
            ))}
          </div>
          <figcaption>
            <div aria-live="polite" aria-atomic="true">
              <span dir="ltr">
                0{active + 1} <i /> 06
              </span>
              <strong>{current.label}</strong>
            </div>
            <div className="stage-controls">
              <button type="button" onClick={() => move(-1)} aria-label="المرحلة السابقة">
                <ArrowRight />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="المرحلة التالية">
                <ArrowLeft />
              </button>
            </div>
          </figcaption>
        </figure>
        <div className="process-content">
          <ol>
            {stages.map(({ title, copy }, i) => (
              <li key={title}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded && active === i}
                    aria-controls={`stage-${i}`}
                    onClick={() => selectStage(i)}
                  >
                    <span dir="ltr">0{i + 1}</span>
                    <span>{title}</span>
                    <Plus size={19} />
                  </button>
                </h3>
                <div id={`stage-${i}`} aria-hidden={!expanded || active !== i}>
                  <p>{copy}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="process-links">
            <Link className="action solid" href="/about">
              تعرّف على مهابة <ArrowLeft />
            </Link>
            <Link className="text-action" href="/contributions">
              اعرف متطلبات المساهمة <ArrowLeft />
            </Link>
          </div>
        </div>
      </div>
      <div className="trust-band">
        <div className="container-page">
          <div>
            <h3>الثقة الرقمية</h3>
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
      </div>
    </section>
  );
}
