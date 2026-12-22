"use client";

import Link from "next/link";
import {
  Bell,
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  ExternalLink,
  Handshake,
  Headphones,
  History,
  Home,
  LayoutTemplate,
  LogOut,
  MessageSquare,
  Newspaper,
  ScanSearch,
  Settings2,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { LinkPendingIcon } from "@/components/ui/link-pending-icon";
import { Separator } from "@/components/ui/separator";
import { adminNav, adminNavItemFor, type AdminNavIcon } from "@/lib/data/admin-nav";
import { dashboardHref } from "@/lib/data/dashboard";
import type { AdminQueueCounts } from "@/lib/supabase/mahabah";
import { cn } from "@/lib/utils";

const icons: Record<AdminNavIcon, LucideIcon> = {
  home: Home,
  review: ScanSearch,
  building: Building2,
  handshake: Handshake,
  clipboard: ClipboardList,
  badge: BadgeCheck,
  users: Users,
  briefcase: BriefcaseBusiness,
  newspaper: Newspaper,
  layout: LayoutTemplate,
  settings: Settings2,
  message: MessageSquare,
  headset: Headphones,
  bell: Bell,
  chart: BarChart3,
  shield: ShieldCheck,
  history: History,
};

function AdminSidebar({ activePath, counts, ownerName }: { activePath: string; counts: AdminQueueCounts; ownerName: string }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const active = adminNavItemFor(activePath);
  const close = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar side="right" collapsible="icon" variant="inset" dir="rtl">
      <SidebarHeader className="px-3 pt-4">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
          <BrandLogo height={44} className="group-data-[collapsible=icon]:hidden" />
          <span className="hidden size-8 place-items-center rounded-lg bg-[#1D1916] text-sm font-black text-white group-data-[collapsible=icon]:grid">م</span>
          <span className="ms-auto rounded-md border border-[#A7815E]/30 bg-[#A7815E]/10 px-2 py-0.5 text-[11px] font-extrabold text-[#8F6B4C] group-data-[collapsible=icon]:hidden">
            الإدارة
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0 pb-4">
        {adminNav.map((group) => (
          <SidebarGroup key={group.title} className="py-1.5">
            <SidebarGroupLabel className="text-[11px] font-extrabold tracking-normal text-[#8A7D70]">{group.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = icons[item.icon];
                  const isActive = active?.item === item;
                  const badge = item.badge ? counts[item.badge] : 0;
                  return (
                    <SidebarMenuItem key={item.path || "home"}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.label}
                        className={cn(
                          "h-9 gap-2.5 rounded-lg text-[13.5px] font-bold text-[#3B332C] hover:bg-[#F1EAE2] hover:text-[#1D1916]",
                          "data-[active=true]:bg-[#1D1916] data-[active=true]:text-white data-[active=true]:hover:bg-[#1D1916]",
                        )}
                      >
                        <Link href={dashboardHref("admin", item.path)} onClick={close}>
                          <LinkPendingIcon><Icon className="size-4 shrink-0" /></LinkPendingIcon>
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {badge > 0 ? (
                        <SidebarMenuBadge className={cn("left-1 right-auto rounded-full px-1.5 text-[11px] font-extrabold", isActive ? "bg-white text-[#1D1916]" : "bg-[#A7815E] text-white")}>
                          {badge}
                        </SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F1EAE2] text-sm font-black text-[#8F6B4C]">
            {ownerName.trim().charAt(0) || "م"}
          </span>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-extrabold text-[#1D1916]">{ownerName}</p>
            <p className="text-xs font-bold text-[#8A7D70]">مدير النظام</p>
          </div>
          <form action="/api/auth/logout" method="post" className="ms-auto group-data-[collapsible=icon]:hidden">
            <button type="submit" className="grid size-8 place-items-center rounded-md text-[#8A7D70] transition hover:bg-[#F1EAE2] hover:text-[#1D1916]" aria-label="تسجيل الخروج" title="تسجيل الخروج">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export function AdminShell({
  activePath,
  counts,
  ownerName,
  children,
}: {
  activePath: string;
  counts: AdminQueueCounts;
  ownerName: string;
  children: React.ReactNode;
}) {
  const active = adminNavItemFor(activePath);
  const sectionTitle = active?.item.label ?? "لوحة التحكم";

  return (
    <SidebarProvider dir="rtl" className="admin-ui bg-sidebar" style={{ "--sidebar-width": "16.5rem" } as React.CSSProperties}>
      <AdminSidebar activePath={activePath} counts={counts} ownerName={ownerName} />
      <SidebarInset dir="rtl" className="min-w-0 bg-white md:border md:border-[#EDE6DE]">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-[#EDE6DE] bg-white/95 px-4 backdrop-blur md:rounded-t-xl lg:px-6">
          <SidebarTrigger className="-ms-1 text-[#6E6258] rtl:rotate-180" aria-label="إظهار أو طي القائمة" />
          <Separator orientation="vertical" className="mx-1 h-5" />
          <nav aria-label="مسار الصفحة" className="flex min-w-0 items-center gap-1.5 text-sm">
            {active && active.item.path !== "" ? (
              <>
                <span className="hidden font-bold text-[#8A7D70] sm:inline">{active.group.title}</span>
                <span className="hidden text-[#C9BCAE] sm:inline">/</span>
              </>
            ) : null}
            <span className="truncate font-extrabold text-[#1D1916]">{sectionTitle}</span>
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <Link href="/" target="_blank" className="hidden h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold text-[#6E6258] transition hover:bg-[#F6F0E9] hover:text-[#1D1916] sm:inline-flex">
              عرض الموقع
              <ExternalLink className="size-3.5" />
            </Link>
            <Link href={dashboardHref("admin", "notifications")} className="relative grid size-9 place-items-center rounded-lg text-[#6E6258] transition hover:bg-[#F6F0E9] hover:text-[#1D1916]" aria-label="الإشعارات">
              <Bell className="size-[18px]" />
            </Link>
            <Link href={dashboardHref("admin", "support")} className="relative grid size-9 place-items-center rounded-lg text-[#6E6258] transition hover:bg-[#F6F0E9] hover:text-[#1D1916]" aria-label="الدعم الفني">
              <Headphones className="size-[18px]" />
              {counts.support > 0 ? <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-[#C54B00]" /> : null}
            </Link>
          </div>
        </header>
        <div className="min-w-0 flex-1 p-4 lg:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
