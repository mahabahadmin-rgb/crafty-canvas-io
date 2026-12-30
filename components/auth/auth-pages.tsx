import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  UserRound,
} from "lucide-react";
import { AuthForgotPasswordForm, AuthLoginForm, AuthOnboardingForm, AuthRegisterForm, AuthResetPasswordForm, AuthVerifyForm } from "@/components/auth/auth-client-forms";
import { BrandLogo } from "@/components/layout/brand-logo";
import styles from "./auth.module.css";

type AuthKind =
  | "login"
  | "register"
  | "register-individual"
  | "register-business"
  | "account-type"
  | "verify"
  | "forgot"
  | "reset"
  | "onboarding-individual"
  | "onboarding-business";

const individualFeatures = ["إضافة أصل عقاري", "استعراض المساهمات", "طلب خدمة عقارية", "متابعة الطلبات"];
const businessFeatures = ["إضافة أصل عقاري", "إضافة مساهمة عقارية", "طلب خدمة عقارية", "إدارة المنشأة"];

function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main className={styles.shell}>
      <section className={styles.content} data-wide={wide}>
        <nav aria-label="مسار الصفحة">
          <BrandLogo height={62} priority />
          <Link href="/">العودة للرئيسية <ArrowLeft size={17} /></Link>
        </nav>
        <div className={styles.body}>{children}</div>
      </section>
      <div className={styles.photo}>
        <Image src="/images/courtyard.webp" fill priority sizes="(min-width: 960px) 48vw, 1px" alt="" className="object-cover"/>
      </div>
    </main>
  );
}

export function AuthPage({ kind, nextPath, email, invite }: { kind: AuthKind; nextPath?: string; email?: string; invite?: boolean }) {
  if (kind === "login") return <LoginPage nextPath={nextPath} />;
  if (kind === "verify") return <VerifyPage email={email} />;
  if (kind === "forgot") return <NarrowPage><AuthForgotPasswordForm /></NarrowPage>;
  if (kind === "reset") return <NarrowPage><AuthResetPasswordForm email={email} invite={invite} /></NarrowPage>;
  if (kind === "register" || kind === "account-type") return <RegisterTypePage />;
  if (kind === "onboarding-individual" || kind === "onboarding-business") return <OnboardingPage business={kind === "onboarding-business"} />;
  if (kind === "register-business") return <RegisterPage active="business" />;
  return <RegisterPage active="individual" />;
}

function RegisterTypeCard({ business }: { business: boolean }) {
  const href = business ? "/auth/register/business" : "/auth/register/individual";
  const title = business ? "حساب الأعمال" : "حساب الأفراد";
  const features = business ? businessFeatures : individualFeatures;
  const Icon = business ? Building2 : UserRound;
  const cta = business ? "إنشاء حساب أعمال" : "إنشاء حساب أفراد";
  return (
    <Link className={styles.account} href={href}>
      <Icon size={32} strokeWidth={1.5} />
      <h2>{title}</h2>
      <ul>{features.map(item => <li key={item}><CheckCircle2 size={16} /> {item}</li>)}</ul>
      <span>{cta}<ArrowLeft size={18}/></span>
    </Link>
  );
}

function RegisterTypePage() {
  return (
    <AuthShell wide>
      <div className="text-right">
        <h1 className="font-display text-4xl font-extrabold leading-tight text-navy sm:text-5xl">إنشاء حساب جديد</h1>
        <p className="mt-3 max-w-2xl text-sm font-bold leading-7 text-muted-foreground">
          اختر نوع الحساب ثم أكمل البيانات الأساسية للانتقال إلى لوحة التحكم المناسبة.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <RegisterTypeCard business={false} />
        <RegisterTypeCard business />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <span className="text-sm font-extrabold text-navy">لديك حساب بالفعل؟</span>
        <Link href="/auth/login" className="text-sm font-extrabold text-[#8F6B4C] underline underline-offset-4">
          تسجيل الدخول
        </Link>
      </div>
    </AuthShell>
  );
}

function RegisterForm({ business }: { business: boolean }) {
  return <AuthRegisterForm business={business} />;
}

function RegisterPage({ active }: { active: "individual" | "business" }) {
  return (
    <AuthShell wide>
      <RegisterForm business={active === "business"} />
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <span className="text-sm font-extrabold text-navy">لديك حساب بالفعل؟</span>
        <Link href="/auth/login" className="text-sm font-extrabold text-[#8F6B4C] underline underline-offset-4">
          تسجيل الدخول
        </Link>
      </div>
    </AuthShell>
  );
}

function LoginPage({ nextPath }: { nextPath?: string }) {
  return (
    <AuthShell>
      <AuthLoginForm nextPath={nextPath} />
    </AuthShell>
  );
}

function NarrowPage({ children }: { children: ReactNode }) {
  return (
    <AuthShell>
      <div className="mx-auto w-full max-w-xl">{children}</div>
    </AuthShell>
  );
}

function VerifyPage({ email }: { email?: string }) {
  return (
    <NarrowPage>
      <AuthVerifyForm email={email} />
    </NarrowPage>
  );
}

function OnboardingPage({ business }: { business: boolean }) {
  return (
    <AuthShell wide>
      <div className="mx-auto w-full max-w-3xl">
        <AuthOnboardingForm business={business} />
      </div>
    </AuthShell>
  );
}
