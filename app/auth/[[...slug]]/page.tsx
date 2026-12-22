import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthPage } from "@/components/auth/auth-pages";

export const metadata: Metadata = {
  title: "الدخول إلى مهابة",
  robots: { index: false, follow: true },
  description: "تسجيل الدخول وإنشاء حساب في منصة مهابة.",
};

type PageProps = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function safeNextPath(value: string | string[] | undefined) {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate) return undefined;
  if (!candidate.startsWith("/dashboard/")) return undefined;
  if (candidate.startsWith("//") || candidate.includes("://")) return undefined;
  return candidate;
}

function safeEmail(value: string | string[] | undefined) {
  const candidate = (Array.isArray(value) ? value[0] : value)?.trim().toLowerCase();
  if (!candidate || candidate.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) return undefined;
  return candidate;
}

export default async function AuthRoutePage({ params, searchParams }: PageProps) {
  const { slug = [] } = await params;
  const resolvedSearchParams = await searchParams;
  const nextPath = safeNextPath(resolvedSearchParams.next);
  const path = slug.join("/") || "login";
  if (path === "login") return <AuthPage kind="login" nextPath={nextPath} />;
  if (path === "register") return <AuthPage kind="register" />;
  if (path === "register/individual") return <AuthPage kind="register-individual" />;
  if (path === "register/business") return <AuthPage kind="register-business" />;
  if (path === "account-type") return <AuthPage kind="account-type" />;
  const email = safeEmail(resolvedSearchParams.email);
  if (path === "verify") return <AuthPage kind="verify" email={email} />;
  if (path === "forgot") return <AuthPage kind="forgot" />;
  if (path === "reset") return <AuthPage kind="reset" email={email} invite={resolvedSearchParams.type === "invite"} />;
  if (path === "onboarding/individual") return <AuthPage kind="onboarding-individual" />;
  if (path === "onboarding/business") return <AuthPage kind="onboarding-business" />;
  notFound();
}
