import Link from "next/link";
import { Users } from "lucide-react";
import { listDashboardAdminAccounts, type DashboardAdminAccountKind, type DashboardAdminAccountStatus } from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { adminAccountExportRows, matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatus, formatAdminDate, formatAdminNumber, type AdminTone } from "@/components/admin/admin-ui";
import { AdminHeaderLink, AdminSearchBar, AdminStatusTabs, AdminTable, adminResultFooter } from "@/components/admin/admin-list";
import { AdminActionMenu, type AdminMenuItem } from "@/components/admin/admin-action-menu";

type SearchParams = Record<string, string | string[] | undefined>;
type Kind = Exclude<DashboardAdminAccountKind, "admin">;

const statusMeta: Record<DashboardAdminAccountStatus, { label: string; tone: AdminTone }> = {
  pending: { label: "بانتظار التوثيق", tone: "pending" },
  verified: { label: "موثّق", tone: "success" },
  suspended: { label: "موقوف", tone: "danger" },
};

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

const MISSING = "غير متوفر";
function contactLine(email?: string | null, phone?: string | null) {
  const usable = (value?: string | null) => (value && value.trim() && value.trim() !== MISSING ? value.trim() : "");
  return usable(email) || usable(phone) || "—";
}

function validDate(value?: string | null) {
  return Boolean(value && !Number.isNaN(new Date(value).getTime()));
}

export async function AdminAccountsList({ kind, status, searchParams }: { kind?: Kind; status?: DashboardAdminAccountStatus; searchParams: SearchParams }) {
  const result = await listDashboardAdminAccounts();
  const q = param(searchParams, "q");
  const all = result.data.filter((row) => row.kind !== "admin");
  const ofKind = kind ? all.filter((row) => row.kind === kind) : all;
  const count = (predicate: (row: (typeof all)[number]) => boolean) => all.filter(predicate).length;
  const tab = (label: string, path: string, n: number, active: boolean) => ({ label, href: dashboardHref("admin", path), count: n, active });
  const tabs = [
    tab("كل الحسابات", "accounts", all.length, !kind && !status),
    tab("الأفراد", "accounts/individuals", count((row) => row.kind === "individual"), kind === "individual"),
    tab("المنشآت", "accounts/businesses", count((row) => row.kind === "business"), kind === "business"),
    tab("بانتظار التوثيق", "accounts/pending", count((row) => row.status === "pending"), status === "pending"),
    tab("موثّقة", "accounts/verified", count((row) => row.status === "verified"), status === "verified"),
    tab("موقوفة", "accounts/suspended", count((row) => row.status === "suspended"), status === "suspended"),
  ];
  const inTab = status ? ofKind.filter((row) => row.status === status) : ofKind;
  const sort = param(searchParams, "sort");
  const rows = inTab
    .filter((row) => matchesDashboardSearch(q, [row.id, row.name, row.email, row.phone, row.city, row.typeLabel, row.commercialRegistration]))
    .sort((a, b) => {
      if (sort === "city") return a.city.localeCompare(b.city, "ar");
      if (sort === "lastLogin") return String(b.lastLogin).localeCompare(String(a.lastLogin));
      if (sort === "profile") return b.profileCompletion - a.profileCompletion;
      return String(b.joinedAt).localeCompare(String(a.joinedAt));
    });
  const currentPath = tabs.find((item) => item.active)?.href ?? dashboardHref("admin", "accounts");

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader title="الحسابات" description="حسابات الأفراد والمنشآت المسجلة في المنصة، وحالة توثيق كل حساب." actions={<AdminHeaderLink href={dashboardHref("admin", "accounts/settings")} variant="secondary">إعدادات الحسابات</AdminHeaderLink>} />
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar action={currentPath} q={q} placeholder="ابحث بالاسم أو البريد أو الجوال" hidden={sort ? { sort } : undefined} exportFile={{ filename: "mahabah-accounts.csv", rows: adminAccountExportRows(rows) }} />
      {result.error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: "الحساب" },
          { label: "النوع", className: "hidden md:table-cell" },
          { label: "المدينة", className: "hidden xl:table-cell" },
          { label: "الأصول", className: "hidden lg:table-cell text-center" },
          { label: "المساهمات", className: "hidden lg:table-cell text-center" },
          { label: "تاريخ التسجيل", className: "hidden lg:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={Users} title={q ? "لا توجد نتائج مطابقة" : "لا توجد حسابات في هذا التبويب"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : undefined} />}
        footer={rows.length ? adminResultFooter(rows.length, inTab.length, q) : undefined}
      >
        {rows.map((row) => {
          const meta = statusMeta[row.status];
          const href = dashboardHref("admin", `accounts/details?account=${encodeURIComponent(row.id)}`);
          const body = (next: DashboardAdminAccountStatus) => ({ accountId: row.id, kind: row.kind, status: next });
          const items: AdminMenuItem[] = [{ kind: "link", label: "عرض الحساب", href, icon: "view" }];
          if (row.status !== "verified") items.push({ kind: "action", label: "توثيق الحساب", endpoint: "/api/dashboard/accounts", body: body("verified"), icon: "approve", tone: "success" });
          if (row.status !== "pending") items.push({ kind: "action", label: "إعادة للمراجعة", endpoint: "/api/dashboard/accounts", body: body("pending"), icon: "pending", tone: "warning" });
          if (row.status !== "suspended") items.push({ kind: "action", label: "إيقاف الحساب", endpoint: "/api/dashboard/accounts", body: body("suspended"), icon: "suspend", tone: "danger", confirm: `إيقاف حساب «${row.name}»؟ لن يتمكن من استخدام لوحة التحكم حتى إعادة تفعيله.` });
          const initial = row.name.trim().charAt(0) || "؟";
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5">
                <div className="flex items-center gap-3">
                  <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-[#F1EAE2] text-sm font-extrabold text-[#8F6B4C] sm:grid">{initial}</span>
                  <div className="min-w-0">
                    <Link href={href} className="block max-w-[140px] truncate sm:max-w-[240px] font-extrabold text-[#1D1916] hover:text-[#8F6B4C]">{row.name}</Link>
                    <span className="block max-w-[140px] truncate sm:max-w-[240px] text-xs font-bold text-[#8A7D70]" dir="ltr">{contactLine(row.email, row.phone)}</span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden text-sm font-bold text-[#3B332C] md:table-cell">{row.typeLabel}</TableCell>
              <TableCell className="hidden text-sm font-bold text-[#6E6258] xl:table-cell">{row.city && row.city !== "غير محدد" ? row.city : "—"}</TableCell>
              <TableCell className="hidden text-center text-sm font-bold tabular-nums text-[#3B332C] lg:table-cell">{formatAdminNumber(row.assets)}</TableCell>
              <TableCell className="hidden text-center text-sm font-bold tabular-nums text-[#3B332C] lg:table-cell">{formatAdminNumber(row.contributions)}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{validDate(row.joinedAt) ? formatAdminDate(row.joinedAt) : "—"}</TableCell>
              <TableCell><AdminStatus tone={meta.tone}>{meta.label}</AdminStatus></TableCell>
              <TableCell className="pe-5"><AdminActionMenu items={items} /></TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
