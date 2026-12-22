import Link from "next/link";
import { Search, type LucideIcon } from "lucide-react";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FinancialExportButton } from "@/components/dashboard/financial-actions";
import { AdminRowMenuClient, type AdminRowMenuItem } from "@/components/admin/admin-row-menu";
import { cn } from "@/lib/utils";
import { dashboardHref } from "@/lib/data/dashboard";

// Building blocks shared by the admin list pages.

export type AdminTab = { label: string; href: string; count?: number; active: boolean };

export function AdminStatusTabs({ tabs }: { tabs: AdminTab[] }) {
  return (
    <nav aria-label="تصفية حسب الحالة" className="no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto border-b border-[#EDE6DE] px-1">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "relative inline-flex h-10 shrink-0 items-center gap-2 px-3 text-sm font-extrabold transition",
            tab.active
              ? "text-[#1D1916] after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-[#1D1916]"
              : "text-[#8A7D70] hover:text-[#1D1916]",
          )}
        >
          {tab.label}
          {typeof tab.count === "number" ? (
            <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", tab.active ? "bg-[#1D1916] text-white" : "bg-[#F1EAE2] text-[#6E6258]")}>{tab.count}</span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

export function AdminSearchBar({
  action,
  q,
  placeholder,
  hidden,
  exportFile,
}: {
  action: string;
  q: string;
  placeholder: string;
  /** Extra query values to keep when searching. */
  hidden?: Record<string, string>;
  exportFile?: { filename: string; rows: Array<Record<string, string | number | null | undefined>> };
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <form action={action} className="relative min-w-[220px] flex-1 sm:max-w-sm" role="search">
        {Object.entries(hidden ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#8A7D70]" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          className="h-9 w-full rounded-lg border border-[#E5DED6] bg-white ps-9 pe-3 text-sm font-bold text-[#1D1916] outline-none transition placeholder:text-[#A89C90] focus:border-[#A7815E] focus:ring-2 focus:ring-[#A7815E]/15"
        />
      </form>
      {q ? (
        <Link href={action} className="h-9 rounded-lg px-3 text-xs font-extrabold leading-9 text-[#8A7D70] hover:text-[#1D1916]">مسح البحث</Link>
      ) : null}
      {exportFile ? (
        <FinancialExportButton
          filename={exportFile.filename}
          rows={exportFile.rows}
          className="ms-auto inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5DED6] bg-white px-3 text-xs font-extrabold text-[#3B332C] transition hover:border-[#A7815E]/60"
        >
          تصدير CSV
        </FinancialExportButton>
      ) : null}
    </div>
  );
}

export function AdminTable({
  head,
  isEmpty,
  empty,
  children,
  footer,
}: {
  head: Array<{ label: string; className?: string }>;
  isEmpty: boolean;
  empty: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#EDE6DE] bg-white shadow-[0_1px_2px_rgb(29_25_22/0.04)]">
      {isEmpty ? (
        empty
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="bg-[#FBF9F6] hover:bg-[#FBF9F6]">
              {head.map((column, index) => (
                <TableHead key={`${column.label}-${index}`} className={cn("h-10 text-right text-xs font-extrabold text-[#6E6258]", index === 0 ? "ps-5" : "", index === head.length - 1 ? "pe-5" : "", column.className)}>
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </Table>
      )}
      {footer ? <div className="border-t border-[#F1EBE4] px-5 py-3 text-xs font-bold text-[#8A7D70]">{footer}</div> : null}
    </section>
  );
}

export function AdminRowMenu({ items }: { items: AdminRowMenuItem[] }) {
  return <AdminRowMenuClient items={items} />;
}

/** Header menu for a section's secondary pages ("المزيد"). */
export function AdminMoreMenu({ items, label = "المزيد" }: { items: Array<{ label: string; path: string }>; label?: string }) {
  return <AdminRowMenuClient label={label} items={items.map((item) => ({ label: item.label, href: dashboardHref("admin", item.path), icon: "view" as const }))} />;
}

export function AdminHeaderLink({ href, icon: Icon, children, variant = "primary" }: { href: string; icon?: LucideIcon; children: React.ReactNode; variant?: "primary" | "secondary" }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-extrabold transition",
        variant === "primary" ? "bg-[#1D1916] text-white hover:bg-[#3B332C]" : "border border-[#E5DED6] bg-white text-[#3B332C] hover:border-[#A7815E]/60",
      )}
    >
      {Icon ? <Icon className="size-4" /> : null}
      {children}
    </Link>
  );
}

/** Cell with a bold title and a muted second line. */
export function AdminTitleCell({ href, title, sub }: { href?: string; title: string; sub?: string | null }) {
  return (
    <div className="min-w-0">
      {href ? (
        <Link href={href} className="block max-w-[170px] truncate sm:max-w-[280px] font-extrabold text-[#1D1916] hover:text-[#8F6B4C]">{title}</Link>
      ) : (
        <span className="block max-w-[170px] truncate sm:max-w-[280px] font-extrabold text-[#1D1916]">{title}</span>
      )}
      {sub ? <span className="mt-0.5 block max-w-[170px] truncate sm:max-w-[280px] text-xs font-bold text-[#8A7D70]">{sub}</span> : null}
    </div>
  );
}

export function adminResultFooter(shown: number, total: number, q: string) {
  if (q) return `${shown} من ${total} نتيجة مطابقة لـ «${q}»`;
  return `${total} ${total === 1 ? "عنصر" : "عناصر"}`;
}
