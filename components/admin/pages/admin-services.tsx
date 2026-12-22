import { Plus, Wrench } from "lucide-react";
import { listDashboardAdminServiceCatalog, listDashboardAdminServiceRequests } from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatus, formatAdminNumber, formatAdminSar } from "@/components/admin/admin-ui";
import { AdminHeaderLink, AdminSearchBar, AdminTable, AdminTitleCell, adminResultFooter } from "@/components/admin/admin-list";
import { AdminActionMenu, type AdminMenuItem } from "@/components/admin/admin-action-menu";

type SearchParams = Record<string, string | string[] | undefined>;

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export async function AdminServicesCatalog({ searchParams }: { searchParams: SearchParams }) {
  const [services, requests] = await Promise.all([listDashboardAdminServiceCatalog(), listDashboardAdminServiceRequests()]);
  const q = param(searchParams, "q");
  const base = dashboardHref("admin", "services");
  const all = services.data;
  const rows = all.filter((row) => matchesDashboardSearch(q, [row.id, row.slug, row.titleAr, row.descriptionAr, row.levelAr, row.category]));
  const requestCount = (title: string) => requests.data.filter((request) => request.serviceType === title || request.title.includes(title)).length;

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader
        title="الخدمات العقارية"
        description="الخدمات التي تظهر في الموقع ويمكن للعملاء طلبها. السعر والمدة يظهران للعميل عند الطلب."
        actions={<><AdminHeaderLink href={dashboardHref("admin", "services/pricing")} variant="secondary">أسعار الخدمات</AdminHeaderLink><AdminHeaderLink href={dashboardHref("admin", "services/add")} icon={Plus}>إضافة خدمة</AdminHeaderLink></>}
      />
      <AdminSearchBar action={base} q={q} placeholder="ابحث باسم الخدمة أو نوعها" />
      {services.error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: "الخدمة" },
          { label: "النوع", className: "hidden md:table-cell" },
          { label: "المدة", className: "hidden lg:table-cell" },
          { label: "السعر", className: "hidden lg:table-cell" },
          { label: "الطلبات", className: "hidden xl:table-cell text-center" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={Wrench} title={q ? "لا توجد نتائج مطابقة" : "لا توجد خدمات بعد"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : "أضف أول خدمة لتظهر في صفحة الخدمات."} />}
        footer={rows.length ? adminResultFooter(rows.length, all.length, q) : undefined}
      >
        {rows.map((row) => {
          const Icon = row.icon;
          const editHref = dashboardHref("admin", `services/edit?service=${encodeURIComponent(row.id)}`);
          const items: AdminMenuItem[] = [
            { kind: "link", label: "تعديل الخدمة", href: editHref, icon: "edit" },
            { kind: "link", label: "عرض في الموقع", href: `/services/${encodeURIComponent(row.slug)}`, icon: "view" },
          ];
          if (row.source === "supabase") {
            items.push({ kind: "action", label: "حذف الخدمة", endpoint: "/api/dashboard/admin-management", body: { action: "service_catalog_delete", entityId: row.id, title: row.titleAr }, icon: "reject", tone: "danger", confirm: `حذف خدمة «${row.titleAr}»؟ لا يمكن التراجع عن هذا الإجراء.` });
          }
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#F6F0E9] text-[#8F6B4C]">{Icon ? <Icon className="size-4" /> : null}</span>
                  <AdminTitleCell href={editHref} title={row.titleAr} sub={row.descriptionAr} />
                </div>
              </TableCell>
              <TableCell className="hidden text-sm font-bold text-[#3B332C] md:table-cell">{row.levelAr || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold text-[#6E6258] lg:table-cell">{row.durationAr || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#3B332C] lg:table-cell">{row.basePrice > 0 ? formatAdminSar(row.basePrice) : "حسب الطلب"}</TableCell>
              <TableCell className="hidden text-center text-sm font-bold tabular-nums text-[#3B332C] xl:table-cell">{formatAdminNumber(requestCount(row.titleAr))}</TableCell>
              <TableCell><AdminStatus tone={row.active ? "success" : "neutral"}>{row.active ? "ظاهرة" : "مخفية"}</AdminStatus></TableCell>
              <TableCell className="pe-5"><AdminActionMenu items={items} /></TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
