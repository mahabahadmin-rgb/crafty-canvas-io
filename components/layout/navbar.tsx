"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, LayoutDashboard, Menu, Plus, UserRound, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { navigation } from "@/lib/data/navigation";
import { BrandLogo } from "@/components/layout/brand-logo";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const [dashboard, setDashboard] = useState<string | null>(null);
  const account = dashboard
    ? { href: dashboard, label: "لوحة التحكم", Icon: LayoutDashboard }
    : { href: "/auth/login", label: "تسجيل الدخول", Icon: UserRound };
  const home = pathname === "/";

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/session", { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setDashboard(data?.dashboard ?? null))
      .catch(() => undefined);
    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const links = navigation.map((item) => {
    const active =
      pathname === item.href ||
      (item.href !== "/" && pathname.startsWith(item.href + "/")) ||
      (item.href === "/media" && /^\/(blog|news)(\/|$)/.test(pathname));
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={() => setOpen(false)}
      >
        {item.labelAr}
      </Link>
    );
  });

  return (
    <header className={`masthead ${home ? "over-hero" : ""} ${scrolled ? "is-scrolled" : ""}`}>
      <div className="container-page mast-row">
        <BrandLogo priority height={78} className="mast-logo" beta />
        <nav className="mast-nav" aria-label="التنقل الرئيسي">
          {links}
        </nav>
        <div className="mast-actions">
          <Link className="mast-login" href={account.href}>
            <account.Icon size={18} />
            {account.label}
          </Link>
          <Link className="mast-add" href="/submit-asset">
            <Plus size={18} />
            إضافة أصل عقاري
          </Link>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger className="mast-menu" aria-label="فتح القائمة">
              <Menu />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
              <Dialog.Content aria-describedby={undefined} dir="rtl" className="nav-drawer">
                <Dialog.Title className="sr-only">قائمة التنقل</Dialog.Title>
                <div className="flex items-center justify-between">
                  <BrandLogo height={70} beta />
                  <Dialog.Close className="p-3" aria-label="إغلاق القائمة">
                    <X />
                  </Dialog.Close>
                </div>
                <nav aria-label="التنقل الجانبي">{links}</nav>
                <Dialog.Close asChild>
                  <Link className="action solid" href="/submit-asset">
                    إضافة أصل عقاري <ArrowLeft />
                  </Link>
                </Dialog.Close>
                <Dialog.Close asChild>
                  <Link className="action bordered" href={account.href}>
                    {account.label}
                    <account.Icon />
                  </Link>
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
