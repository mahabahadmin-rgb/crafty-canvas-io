import Link from "next/link";
import { BriefcaseBusiness, Plus, Star } from "lucide-react";
import { listDashboardAdminProviders, type DashboardAdminProviderStatus } from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatus, formatAdminDate, formatAdminNumber, type AdminTone } from "@/components/admin/admin-ui";
import { AdminHeaderLink, AdminMoreMenu, AdminSearchBar, AdminStatusTabs, AdminTable, AdminTitleCell, adminResultFooter } from "@/components/admin/admin-list";
import { AdminActionMenu, type AdminMenuItem } from "@/components/admin/admin-action-menu";

type SearchParams = Record<string, string | string[] | undefined>;

const statusMeta: Record<DashboardAdminProviderStatus, { label: string; tone: AdminTone }> = {
  pending: { label: "بانتظار المراجعة", tone: "pending" },
  approved: { label: "معتمد", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
};

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export async function AdminProvidersList({ status, searchParams }: { status?: DashboardAdminProviderStatus; searchParams: SearchParams }) {
  const result = await listDashboardAdminProviders();
  const q = param(searchParams, "q");
  const all = result.data;
  const tabs = [
    { label: "الكل", href: dashboardHref("admin", "providers"), count: all.length, active: !status },
    ...(["pending", "approved", "rejected"] as const).map((value) => ({
      label: statusMeta[value].label,
      href: dashboardHref("admin", `providers/${value}`),
      count: all.filter((row) => row.status === value).length,
      active: status === value,
    })),
  ];
  const category = param(searchParams, "category");
  const sort = param(searchParams, "sort");
  const inStatus = status ? all.filter((row) => row.status === status) : all;
  const inTab = category ? inStatus.filter((row) => matchesDashboardSearch(category, [row.category])) : inStatus;
  const rows = inTab
    .filter((row) => matchesDashboardSearch(q, [row.id, row.slug, row.name, row.category, row.city, row.contact, row.license]))
    .sort((a, b) => {
      if (sort === "category") return a.category.localeCompare(b.category, "ar");
      if (sort === "city") return a.city.localeCompare(b.city, "ar");
      if (sort === "joined") return String(b.joinedAt).localeCompare(String(a.joinedAt));
      return 0;
    });
  const currentPath = tabs.find((item) => item.active)?.href ?? dashboardHref("admin", "providers");

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader
        title="مزودو الخدمات"
        description="الجهات المعتمدة لتقديم الخدمات العقارية عبر المنصة: التقييم، الاستشارات الهندسية، التوثيق وغيرها."
        actions={<><AdminMoreMenu items={[{ label: "مستندات المزودين", path: "providers/documents" }, { label: "التقييمات", path: "providers/ratings" }, { label: "التصنيفات", path: "providers/categories" }]} /><AdminHeaderLink href={dashboardHref("admin", "providers/add")} icon={Plus}>إضافة مزود</AdminHeaderLink></>}
      />
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar action={currentPath} q={q} placeholder="ابحث بالاسم أو التخصص أو المدينة" hidden={{ ...(category ? { category } : {}), ...(sort ? { sort } : {}) }} />
      {category ? (
        <p className="-mt-2 mb-4 flex items-center gap-2 text-sm font-bold text-[#6E6258]">
          التصنيف: <span className="rounded-full bg-[#F1EAE2] px-2.5 py-0.5 font-extrabold text-[#1D1916]">{category}</span>
          <Link href={currentPath} className="text-xs font-extrabold text-[#8F6B4C] hover:text-[#1D1916]">إزالة التصفية</Link>
        </p>
      ) : null}
      {result.error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: "المزود" },
          { label: "المدينة", className: "hidden md:table-cell" },
          { label: "الطلبات", className: "hidden lg:table-cell text-center" },
          { label: "التقييم", className: "hidden lg:table-cell" },
          { label: "تاريخ الانضمام", className: "hidden xl:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={BriefcaseBusiness} title={q ? "لا توجد نتائج مطابقة" : "لا يوجد مزودون في هذا التبويب"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : undefined} />}
        footer={rows.length ? adminResultFooter(rows.length, inTab.length, q) : undefined}
      >
        {rows.map((row) => {
          const meta = statusMeta[row.status];
          const ref = encodeURIComponent(row.slug || row.id);
          const href = dashboardHref("admin", `providers/details?provider=${ref}`);
          const body = (next: DashboardAdminProviderStatus) => ({ action: "provider_status", entityId: row.id, slug: row.slug, title: row.name, status: next });
          const items: AdminMenuItem[] = [
            { kind: "link", label: "عرض الملف", href, icon: "view" },
            { kind: "link", label: "تعديل البيانات", href: dashboardHref("admin", `providers/edit?provider=${ref}`), icon: "edit" },
          ];
          if (row.status !== "approved") items.push({ kind: "action", label: "اعتماد المزود", endpoint: "/api/dashboard/admin-management", body: body("approved"), icon: "approve", tone: "success" });
          if (row.status !== "pending") items.push({ kind: "action", label: "إعادة للمراجعة", endpoint: "/api/dashboard/admin-management", body: body("pending"), icon: "pending", tone: "warning" });
          if (row.status !== "rejected") items.push({ kind: "action", label: "رفض المزود", endpoint: "/api/dashboard/admin-management", body: body("rejected"), icon: "reject", tone: "danger", confirm: `رفض «${row.name}»؟ سيختفي من قائمة المزودين في الموقع.` });
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5"><AdminTitleCell href={href} title={row.name} sub={row.category} /></TableCell>
              <TableCell className="hidden text-sm font-bold text-[#6E6258] md:table-cell">{row.city || "—"}</TableCell>
              <TableCell className="hidden text-center text-sm font-bold tabular-nums text-[#3B332C] lg:table-cell">{formatAdminNumber(row.requests)}</TableCell>
              <TableCell className="hidden lg:table-cell">
                {row.rating > 0 ? <span className="inline-flex items-center gap-1 text-sm font-extrabold tabular-nums text-[#3B332C]"><Star className="size-3.5 fill-[#D9A441] text-[#D9A441]" />{row.rating.toFixed(1)}</span> : <span className="text-sm font-bold text-[#A89C90]">—</span>}
              </TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] xl:table-cell">{formatAdminDate(row.joinedAt)}</TableCell>
              <TableCell><AdminStatus tone={meta.tone}>{meta.label}</AdminStatus></TableCell>
              <TableCell className="pe-5"><AdminActionMenu items={items} /></TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
