import { ClipboardList } from "lucide-react";
import { listDashboardAdminServiceRequests } from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { adminServiceRequestExportRows, matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatus, formatAdminDate, formatAdminSar, reviewStatusMeta, shortRef } from "@/components/admin/admin-ui";
import { AdminRowMenu, AdminSearchBar, AdminStatusTabs, AdminTable, AdminTitleCell, adminResultFooter } from "@/components/admin/admin-list";
import { ReviewRowActions } from "@/components/admin/review-row-actions";

type SearchParams = Record<string, string | string[] | undefined>;

// Tabs and actions follow the request's real status; "urgent" is a priority
// flag (shown as a tag), not a stage.
type Stage = "new" | "in_progress" | "needs_changes" | "completed" | "cancelled";
const STAGES: Array<{ stage: Stage; label: string; raw: string[] }> = [
  { stage: "new", label: "جديدة", raw: ["draft", "submitted", "in_review"] },
  { stage: "in_progress", label: "قيد التنفيذ", raw: ["in_progress"] },
  { stage: "needs_changes", label: "بحاجة لتعديل", raw: ["needs_changes"] },
  { stage: "completed", label: "مكتملة", raw: ["completed"] },
  { stage: "cancelled", label: "ملغاة", raw: ["cancelled"] },
];
const ACTIONABLE = new Set(["submitted", "in_review", "needs_changes"]);

function stageOf(rawStatus: string): Stage {
  return STAGES.find((item) => item.raw.includes(rawStatus))?.stage ?? "new";
}

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export async function AdminServiceRequestsList({ searchParams }: { searchParams: SearchParams }) {
  const result = await listDashboardAdminServiceRequests();
  const q = param(searchParams, "q");
  const statusParam = param(searchParams, "status");
  const filter = STAGES.some((item) => item.stage === statusParam) ? (statusParam as Stage) : undefined;
  const all = result.data;
  const base = dashboardHref("admin", "service-requests");
  const tabs = [
    { label: "الكل", href: base, count: all.length, active: !filter },
    ...STAGES.map((item) => ({ label: item.label, href: `${base}?status=${item.stage}`, count: all.filter((row) => stageOf(row.rawStatus) === item.stage).length, active: filter === item.stage })),
  ];
  const inStatus = filter ? all.filter((row) => stageOf(row.rawStatus) === filter) : all;
  const rows = inStatus
    .filter((row) => matchesDashboardSearch(q, [row.id, row.title, row.serviceType, row.requester, row.provider, row.city, row.assetType]))
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader title="طلبات الخدمات" description="الطلبات الواردة من الأفراد والمنشآت على الخدمات العقارية، من الاستلام حتى الإنجاز." />
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar
        action={base}
        q={q}
        placeholder="ابحث بالخدمة أو مقدم الطلب أو المدينة"
        hidden={filter ? { status: filter } : undefined}
        exportFile={{ filename: "mahabah-service-requests.csv", rows: adminServiceRequestExportRows(rows) }}
      />
      {result.error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: "الطلب" },
          { label: "مقدم الطلب", className: "hidden md:table-cell" },
          { label: "المدينة", className: "hidden lg:table-cell" },
          { label: "القيمة", className: "hidden xl:table-cell" },
          { label: "تاريخ الطلب", className: "hidden lg:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={ClipboardList} title={q ? "لا توجد نتائج مطابقة" : "لا توجد طلبات في هذا التبويب"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : undefined} />}
        footer={rows.length ? adminResultFooter(rows.length, inStatus.length, q) : undefined}
      >
        {rows.map((row) => {
          const meta = reviewStatusMeta(row.rawStatus);
          const stage = stageOf(row.rawStatus);
          const urgent = row.status === "urgent" && stage !== "completed" && stage !== "cancelled";
          const href = dashboardHref("admin", `service-requests/details?request=${encodeURIComponent(row.id)}`);
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5"><AdminTitleCell href={href} title={row.title} sub={`${shortRef(row.id)} · ${row.serviceType}`} /></TableCell>
              <TableCell className="hidden max-w-[200px] truncate text-sm font-bold text-[#3B332C] md:table-cell">{row.requester || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold text-[#6E6258] lg:table-cell">{row.city || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#3B332C] xl:table-cell">{row.price > 0 ? formatAdminSar(row.price) : "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{formatAdminDate(row.submittedAt)}</TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center gap-1.5">
                  <AdminStatus tone={meta.tone}>{meta.label}</AdminStatus>
                  {urgent ? <AdminStatus tone="danger">عاجل</AdminStatus> : null}
                </div>
              </TableCell>
              <TableCell className="pe-5">
                {ACTIONABLE.has(row.rawStatus) ? (
                  <ReviewRowActions entityType="service_request" entityId={row.id} href={href} openLabel="فتح" labels={{ approve: "قبول وبدء التنفيذ", changes: "طلب استكمال بيانات", reject: "إلغاء الطلب" }} />
                ) : (
                  <div className="flex justify-end"><AdminRowMenu items={[{ label: "عرض التفاصيل", href, icon: "view" }]} /></div>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
