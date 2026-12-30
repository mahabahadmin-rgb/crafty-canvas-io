import {
  BadgeCheck,
  Banknote,
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  HardHat,
  Megaphone,
  MessageSquareText,
  Scale,
  SearchCheck,
  UserCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ServiceItem = {
  id: string;
  slug: string;
  titleAr: string;
  descriptionAr: string;
  durationAr: string;
  levelAr: string; // نوع الخدمة — persisted in services_catalog.level_ar and editable from the admin dashboard
  outputsAr: string;
  icon: LucideIcon;
};

export const realEstateServices: ServiceItem[] = [
  { id: "service-01", slug: "initial-real-estate-consultation", titleAr: "استشارة عقارية أولية", descriptionAr: "جلسة أولية لفهم الأصل العقاري وتحديد الفرص والتحديات.", durationAr: "1 - 3 أيام عمل", levelAr: "استشارية", outputsAr: "ملخص أولي", icon: MessageSquareText },
  { id: "service-02", slug: "detailed-real-estate-consultation", titleAr: "استشارة عقارية مفصلة", descriptionAr: "تحليل متكامل للأصل أو المشروع العقاري يتضمن دراسة الفرص والتحديات والتوصيات الاستثمارية.", durationAr: "5 - 10 أيام عمل", levelAr: "استشارية", outputsAr: "تقرير شامل", icon: SearchCheck },
  { id: "service-03", slug: "initial-feasibility-study", titleAr: "دراسة جدوى عقارية أولية", descriptionAr: "تقدير سريع للجدوى الاقتصادية وإمكانات التطوير.", durationAr: "3 - 5 أيام عمل", levelAr: "دراسات", outputsAr: "تقرير أولي", icon: ClipboardCheck },
  { id: "service-04", slug: "detailed-feasibility-study", titleAr: "دراسة جدوى عقارية مفصلة", descriptionAr: "دراسة مالية وفنية وتسويقية متكاملة للمشروع العقاري.", durationAr: "10 - 15 يوم عمل", levelAr: "دراسات", outputsAr: "دراسة تفصيلية", icon: FileSearch },
  { id: "service-05", slug: "real-estate-valuation", titleAr: "تقييم عقاري", descriptionAr: "تقدير القيمة السوقية للأصل العقاري بواسطة جهة متخصصة.", durationAr: "5 - 7 أيام عمل", levelAr: "تقييم", outputsAr: "تقرير تقييم", icon: BadgeCheck },
  { id: "service-06", slug: "engineering-consultation", titleAr: "استشارة هندسية", descriptionAr: "دراسة الجوانب التخطيطية والهندسية وإمكانية التطوير.", durationAr: "7 - 10 أيام عمل", levelAr: "هندسية", outputsAr: "تقرير فني", icon: HardHat },
  { id: "service-07", slug: "asset-marketing", titleAr: "تسويق أصل أو مشروع", descriptionAr: "تسويق الأصول والمشاريع للمستثمرين والمشترين والمؤهلين.", durationAr: "حسب النطاق", levelAr: "تسويق", outputsAr: "خطة تسويق", icon: Megaphone },
  { id: "service-08", slug: "contribution-financing", titleAr: "تمويل مساهمة عقارية", descriptionAr: "ربط المشروع بالجهات التمويلية المناسبة.", durationAr: "حسب الحالة", levelAr: "تمويل", outputsAr: "ترتيب تمويل", icon: Banknote },
  { id: "service-09", slug: "legal-contract-review", titleAr: "مراجعة عقود قانونية", descriptionAr: "مراجعة وصياغة العقود والاتفاقيات العقارية.", durationAr: "3 - 7 أيام عمل", levelAr: "قانونية", outputsAr: "ملاحظات قانونية", icon: Scale },
  { id: "service-10", slug: "ejar-contract-documentation", titleAr: "توثيق عقد إيجار", descriptionAr: "توثيق عقد إيجار بمنصة إيجار بين المؤجر والمستأجر.", durationAr: "1 - 2 يوم عمل", levelAr: "توثيق", outputsAr: "عقد موثق", icon: FileCheck2 },
  { id: "service-11", slug: "notary-service", titleAr: "خدمة موثق", descriptionAr: "خدمات التوثيق العدلي والعقاري.", durationAr: "حسب الموعد", levelAr: "توثيق", outputsAr: "توثيق رسمي", icon: UserCheck },
  { id: "service-12", slug: "real-estate-registry", titleAr: "خدمة التسجيل العيني للعقار", descriptionAr: "إجراءات التسجيل العيني ومتابعة متطلبات التسجيل.", durationAr: "حسب المتطلبات", levelAr: "تسجيل", outputsAr: "ملف تسجيل", icon: FileCheck2 },
];

// Keep the landing page order independent of the catalog's alphabetical sort.
export const featuredServices = [
  "initial-real-estate-consultation",
  "detailed-real-estate-consultation",
  "real-estate-valuation",
  "ejar-contract-documentation",
].map((slug) => realEstateServices.find((service) => service.slug === slug)!);


export type ProviderSpecialization = {
  label: string;
  value: string;
  keywords: string[];
};

export const providerSpecializations: ProviderSpecialization[] = [
  { label: "المطور العقاري المؤهل", value: "المطور العقاري المؤهل", keywords: ["تطوير", "جدوى", "هندس"] },
  { label: "مدير المساهمة العقارية", value: "مدير المساهمة العقارية", keywords: ["مساهمة", "تمويل"] },
  { label: "دراسة الجدوى العقارية", value: "دراسة الجدوى العقارية", keywords: ["جدوى"] },
  { label: "الاستشاري الهندسي", value: "الاستشاري الهندسي", keywords: ["هندس"] },
  { label: "المحاسب القانوني", value: "المحاسب القانوني", keywords: ["مالية", "تمويل"] },
  { label: "المقيّم العقاري المعتمد", value: "المقيّم العقاري المعتمد", keywords: ["تقييم"] },
  { label: "مؤسسة السوق المالية", value: "مؤسسة السوق المالية", keywords: ["تمويل", "مساهمة"] },
  { label: "الموثّق العقاري", value: "الموثّق العقاري", keywords: ["توثيق", "موثق"] },
  { label: "المسجّل العقاري", value: "المسجّل العقاري", keywords: ["تسجيل"] },
  { label: "الوسيط والمسوق العقاري", value: "الوسيط والمسوق العقاري", keywords: ["تسويق"] },
  { label: "المقاول العام", value: "المقاول العام", keywords: ["هندس", "تطوير"] },
];
