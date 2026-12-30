import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Mail, Phone } from "lucide-react";
type LegalKind = "privacy" | "terms" | "disclaimer";

type LegalSection = {
  title: string;
  body: string;
  bullets?: string[];
};

type LegalConfig = {
  title: string;
  description: string;
  updated: string;
  sections: LegalSection[];
};

const pages: Record<LegalKind, LegalConfig> = {
  privacy: {
    title: "سياسة الخصوصية",
    description: "تعرّف على البيانات التي تجمعها مهابة عند استخدام خدماتها، وكيفية معالجتها وحمايتها.",
    updated: "آخر تحديث 12 مايو 2026",
    sections: [
      {
        title: "مقدمة",
        body: "تلتزم منصة مهابة لإدارة المساهمات العقارية بحماية خصوصيتك وبياناتك الشخصية، وتعمل وفق أعلى معايير الأمان والسرية والامتثال للأنظمة واللوائح المعمول بها في المملكة العربية السعودية.",
      },
      {
        title: "المعلومات التي نجمعها",
        body: "قد نجمع بعض المعلومات اللازمة عند استخدامك لموقعنا أو خدماتنا، وتشمل البيانات الشخصية وبيانات التواصل وبيانات الأصول والمساهمات والمستندات الضرورية لتقديم الخدمة.",
        bullets: ["الاسم ورقم الهوية ورقم الجوال والبريد الإلكتروني.", "معلومات الأصول العقارية والصكوك والمستندات المرتبطة.", "طلبات الخدمات والمساهمات والتواصل مع فريق مهابة."],
      },
      {
        title: "كيفية استخدام المعلومات",
        body: "نستخدم المعلومات لتقديم الخدمات، دراسة الأصول، إدارة المساهمات، التواصل معك، تحسين تجربة المستخدم، وإرسال الإشعارات المرتبطة بطلباتك.",
        bullets: ["تقديم وعرض الخدمات المرتبطة بالأصول والمساهمات العقارية.", "معالجة الطلبات والمستندات والتحقق من البيانات.", "تحسين المنصة وتجربة الاستخدام والامتثال للمتطلبات النظامية."],
      },
      {
        title: "حماية المعلومات",
        body: "نلتزم بتطبيق إجراءات أمنية مناسبة لحماية بياناتك من الوصول غير المصرح به أو الإفصاح أو التعديل أو التلف، ويتم تخزين البيانات على أنظمة آمنة داخل المملكة العربية السعودية.",
      },
      {
        title: "مشاركة المعلومات",
        body: "لا نقوم ببيع أو تأجير أو مشاركة بياناتك الشخصية مع أي طرف ثالث إلا عند الحاجة لمشاركة البيانات مع مزودي خدمات موثوقين لتنفيذ الخدمات المطلوبة، أو عند الامتثال للمتطلبات النظامية.",
      },
      {
        title: "حقوقك",
        body: "يحق لك في أي وقت الوصول إلى بياناتك الشخصية، طلب نسخة منها، تصحيحها، تحديثها، أو طلب حذفها بما لا يتعارض مع المتطلبات النظامية أو التعاقدية.",
      },
      {
        title: "ملفات تعريف الارتباط (Cookies)",
        body: "قد نستخدم ملفات تعريف الارتباط لتحسين تجربتك على الموقع وتقديم محتوى مخصص، ويمكنك إدارة تفضيلات ملفات الارتباط من إعدادات المتصفح الخاص بك.",
      },
      {
        title: "روابط خارجية",
        body: "قد يحتوي موقعنا على روابط لمواقع أخرى، ولسنا مسؤولين عن ممارسات الخصوصية الخاصة بتلك المواقع.",
      },
      {
        title: "التعديلات على سياسة الخصوصية",
        body: "قد نقوم بتحديث هذه السياسة من وقت لآخر، وسيتم نشر التحديثات على هذه الصفحة مع تحديث تاريخ آخر تعديل.",
      },
      {
        title: "التواصل معنا",
        body: "إذا كان لديك أي استفسار حول سياسة الخصوصية يمكنك التواصل معنا عبر وسائل الاتصال الرسمية أدناه.",
      },
    ],
  },
  terms: {
    title: "شروط الاستخدام",
    description: "تنظّم هذه الشروط استخدام حسابك على منصة مهابة وطلباتك المتعلقة بالأصول والمساهمات والخدمات العقارية.",
    updated: "آخر تحديث 12 مايو 2026",
    sections: [
      { title: "مقدمة", body: "باستخدامك منصة مهابة فإنك توافق على الالتزام بجميع الشروط والأحكام الواردة في هذه الصفحة كما يحق لمهابة تحديث أي من هذه الشروط في أي وقت." },
      { title: "التعريفات", body: "المستخدم هو كل شخص يقوم بالوصول إلى المنصة أو استخدامها. المنصة هي موقع وخدمات مهابة لإدارة الأصول والمساهمات والخدمات العقارية." },
      { title: "الحسابات", body: "يلتزم المستخدم بتقديم معلومات صحيحة ودقيقة عند إنشاء الحساب، والمحافظة على سرية بيانات الدخول وتحمل المسؤولية عن أي نشاط يتم عبر حسابه." },
      { title: "استخدام المنصة", body: "يجب استخدام المنصة للأغراض المشروعة فقط وبما لا يتعارض مع الأنظمة واللوائح المعمول بها في المملكة العربية السعودية." },
      { title: "الأصول العقارية", body: "يتحمل المستخدم مسؤولية صحة ودقة البيانات والمستندات المضافة للأصول العقارية، ولا تضمن مهابة صحة البيانات المقدمة من المستخدمين." },
      { title: "المساهمات العقارية", body: "تعرض المنصة معلومات المساهمات العقارية والفرص الاستثمارية لأغراض الاطلاع فقط، ويجب على المستخدم اتخاذ قراراته بناء على دراسة خاصة." },
      { title: "الخدمات العقارية", body: "يتم تنفيذ الخدمات العقارية وفق نطاق كل خدمة وشروطها الخاصة، وقد تتطلب بعض الخدمات مراجعات أو مستندات إضافية قبل التنفيذ." },
      { title: "الملكية الفكرية", body: "جميع الحقوق المتعلقة بالمنصة والشعارات والمحتوى والنصوص والرسومات والصور محفوظة لمهابة، ولا يجوز استخدامها أو نسخها دون إذن كتابي مسبق." },
      { title: "حدود المسؤولية", body: "لا تتحمل مهابة أي مسؤولية عن أي خسائر مباشرة أو غير مباشرة تنتج عن استخدام المنصة أو الاعتماد على المعلومات المنشورة أو الخدمات المقدمة." },
      { title: "تعديل الشروط", body: "يجوز لمهابة تعديل هذه الشروط والأحكام في أي وقت، وسيتم إشعار المستخدمين بالتحديثات عند نشرها على المنصة." },
      { title: "التواصل معنا", body: "لأي استفسارات أو ملاحظات تتعلق بهذه الشروط يمكنكم التواصل معنا عبر وسائل الاتصال الرسمية أدناه." },
    ],
  },
  disclaimer: {
    title: "إخلاء المسؤولية",
    description: "تعرّف على حدود استخدام المعلومات المنشورة والمخاطر التي قد تواجهها عند دراسة مساهمة عقارية.",
    updated: "آخر تحديث 29 ديسمبر 2026",
    sections: [
      { title: "طبيعة المعلومات", body: "جميع المعلومات المعروضة على منصة مهابة هي لأغراض عامة وإرشادية فقط، ولا تشكل توصية أو عرضاً أو التزاماً قانونياً أو فنياً أو استثمارياً." },
      { title: "دقة المعلومات", body: "نسعى لتقديم معلومات دقيقة ومحدثة، ومع ذلك لا تضمن مهابة دقة أو اكتمال أو ملاءمة المعلومات لأي غرض، كما لا تتحمل أي مسؤولية عن أي أخطاء أو سهو قد تحدث." },
      { title: "حدود المسؤولية", body: "لا تتحمل مهابة أو أي من ممثليها أو شركائها أو موظفيها أي مسؤولية تجاه أي طرف عن أي أضرار مباشرة أو غير مباشرة تنشأ عن استخدام المنصة أو الاعتماد على المعلومات أو الخدمات المقدمة عبرها." },
      { title: "القرارات الاستثمارية", body: "جميع القرارات الاستثمارية التي يتم اتخاذها بناء على المعلومات المعروضة على المنصة تعد مسؤولية المستخدم وحده، ونوصي دائماً باستشارة مستشار مالي أو قانوني مختص." },
      { title: "الخدمات المقدمة", body: "قد تتغير الخدمات أو تتوقف مؤقتاً أو دائماً دون إشعار مسبق، كما قد تخضع بعض القيود حسب الأنظمة واللوائح المعمول بها في المملكة العربية السعودية." },
      { title: "المخاطر", body: "قد تتجاوز تكاليف التطوير التقديرات أو يتأخر البيع أو ينخفض سعر العقار. وقد يتعذّر التخارج في الوقت المطلوب، وقد يخسر المساهم جزءًا من رأس ماله أو كله. وجود ترخيص أو حساب ضمان لا يضمن الأرباح أو استرداد رأس المال. راجع شروط الطرح والرسوم والقيود على نقل الحصص لدى الجهة الطارحة." },
      { title: "الروابط الخارجية", body: "قد تحتوي المنصة على روابط لمواقع خارجية لا تخضع لإدارتنا، ولسنا مسؤولين عن محتواها أو سياساتها أو ممارسات الخصوصية الخاصة بها." },
      { title: "التعديلات", body: "يجوز لمهابة تعديل أو تحديث هذه الصفحة في أي وقت دون إشعار مسبق، ويعد استمرار المستخدم في استخدام المنصة بعد التعديل موافقة على الشروط المحدثة." },
      { title: "التواصل معنا", body: "لأي استفسارات أو ملاحظات بخصوص إخلاء المسؤولية يمكنكم التواصل معنا عبر وسائل الاتصال الرسمية أدناه." },
    ],
  },
};

export function LegalPage({ kind }: { kind: LegalKind }) {
  const config = pages[kind];

  return (
    <article className="container-page text-right">
      <header className="grid items-center gap-8 border-b border-line py-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-14">
        <div>
          <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-3 text-sm font-bold text-muted">
            <Link href="/" className="hover:underline">الرئيسية</Link>
            <span aria-hidden>/</span>
            <span>{config.title}</span>
          </nav>
          <h1 className="font-display text-[clamp(2.3rem,4.4vw,4rem)] font-bold leading-snug">{config.title}</h1>
          <p className="mt-4 max-w-xl text-lg leading-9 text-muted">{config.description}</p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#896041]">
            <CalendarDays className="size-4" aria-hidden />
            {config.updated}
          </p>
        </div>
        <div className="relative hidden aspect-[2.15] overflow-hidden rounded-2xl lg:block">
          <Image src="/images/studio.webp" alt="" fill priority className="object-cover" sizes="(min-width: 1024px) 38vw, 0px" />
        </div>
      </header>
      <div className="grid grid-cols-1 items-start gap-7 py-9 lg:grid-cols-[0.42fr_1fr] lg:gap-16 lg:py-14">
        <nav aria-label="فهرس الصفحة" className="min-w-0 lg:sticky lg:top-28">
          <h2 className="mb-4 text-lg font-bold">في هذه الصفحة</h2>
          <ol className="flex gap-2 overflow-x-auto pb-3 lg:mt-5 lg:max-h-[calc(100svh-11rem)] lg:flex-col lg:gap-0 lg:overflow-y-auto lg:border-r lg:border-line">
            {config.sections.map(({ title }, index) => (
              <li key={title} className="shrink-0">
                <a href={`#legal-section-${index + 1}`} className="flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold transition-colors hover:bg-white hover:text-[#896041] lg:rounded-none lg:border-none">
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="min-w-0 max-w-3xl divide-y divide-line">
          {config.sections.map((section, index) => (
            <section id={`legal-section-${index + 1}`} key={section.title} className="scroll-mt-28 py-8 first:pt-0">
              <h2 className="flex items-baseline gap-4 text-2xl font-bold leading-snug">
                <span className="text-sm font-bold text-[#896041]">{String(index + 1).padStart(2, "0")}</span>
                {section.title}
              </h2>
              <p className="mt-3 leading-9 text-muted">{section.body}</p>
              {section.bullets && (
                <ul className="mt-3 list-disc space-y-2 pr-5 leading-8 text-muted marker:text-[#896041]">
                  {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                </ul>
              )}
              {kind === "disclaimer" && section.title === "المخاطر" && (
                <Link href="/contributions#verification" className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-[#896041] hover:underline">
                  تحقّق من المشروع وجهة الطرح <ArrowLeft className="size-4" aria-hidden />
                </Link>
              )}
            </section>
          ))}
          <address className="flex flex-wrap gap-x-6 gap-y-2 pt-6 font-semibold not-italic text-[#896041]">
            <a href="tel:+966510515010" className="inline-flex min-h-11 items-center gap-2 hover:underline">
              <Phone className="size-4" aria-hidden /><bdi>0510515010</bdi>
            </a>
            <a href="mailto:info@mahabah.sa" className="inline-flex min-h-11 items-center gap-2 hover:underline">
              <Mail className="size-4" aria-hidden /><bdi>info@mahabah.sa</bdi>
            </a>
            <Link href="/contact" className="inline-flex min-h-11 items-center gap-2 hover:underline">تواصل معنا <ArrowLeft aria-hidden className="size-4" /></Link>
          </address>
        </div>
      </div>
    </article>
  );
}
