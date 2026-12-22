import { BadgeCheck } from "lucide-react";
import { listDashboardAdminVerificationRequests, type DashboardAdminReviewStatus } from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { matchesDashboardSearch, verificationExportRows } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatus, formatAdminDate, reviewStatusMeta, shortRef } from "@/components/admin/admin-ui";
import { AdminRowMenu, AdminSearchBar, AdminStatusTabs, AdminTable, AdminTitleCell, adminResultFooter } from "@/components/admin/admin-list";
import { ReviewRowActions } from "@/components/admin/review-row-actions";

type SearchParams = Record<string, string | string[] | undefined>;
const STATUSES: DashboardAdminReviewStatus[] = ["pending", "needs_changes", "approved", "rejected"];
const tabLabel: Record<DashboardAdminReviewStatus, string> = { pending: "بانتظار المراجعة", needs_changes: "بحاجة لتعديل", approved: "موثّقة", rejected: "مرفوضة" };

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export async function AdminVerificationList({ searchParams }: { searchParams: SearchParams }) {
  const result = await listDashboardAdminVerificationRequests();
  const q = param(searchParams, "q");
  const statusParam = param(searchParams, "status");
  const filter = (STATUSES as string[]).includes(statusParam) ? (statusParam as DashboardAdminReviewStatus) : undefined;
  const all = result.data;
  const base = dashboardHref("admin", "review-center/verification");
  const tabs = [
    { label: "الكل", href: base, count: all.length, active: !filter },
    ...STATUSES.map((status) => ({ label: tabLabel[status], href: `${base}?status=${status}`, count: all.filter((row) => row.status === status).length, active: filter === status })),
  ];
  const inStatus = filter ? all.filter((row) => row.status === filter) : all;
  const rows = inStatus
    .filter((row) => matchesDashboardSearch(q, [row.id, row.requester, row.typeLabel, row.city, row.notes]))
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader title="طلبات التوثيق" description="طلبات توثيق حسابات الأفراد والمنشآت. التوثيق يمنح الحساب شارة موثّق ويتيح له نشر الأصول والمساهمات." />
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar
        action={base}
        q={q}
        placeholder="ابحث باسم صاحب الطلب أو المدينة"
        hidden={filter ? { status: filter } : undefined}
        exportFile={{ filename: "mahabah-verification-requests.csv", rows: verificationExportRows(rows) }}
      />
      {result.error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: "صاحب الطلب" },
          { label: "نوع الحساب", className: "hidden md:table-cell" },
          { label: "اكتمال الملف", className: "hidden lg:table-cell" },
          { label: "تاريخ الطلب", className: "hidden lg:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={BadgeCheck} title={q ? "لا توجد نتائج مطابقة" : "لا توجد طلبات توثيق في هذا التبويب"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : undefined} />}
        footer={rows.length ? adminResultFooter(rows.length, inStatus.length, q) : undefined}
      >
        {rows.map((row) => {
          const meta = reviewStatusMeta(row.rawStatus);
          const accountRef = row.type === "business" ? row.organizationId : row.requesterUserId;
          const accountHref = accountRef ? dashboardHref("admin", `accounts/details?account=${encodeURIComponent(accountRef)}`) : base;
          const waiting = row.rawStatus === "submitted" || row.rawStatus === "in_review";
          const percent = Math.max(0, Math.min(100, Math.round(row.completionPercent)));
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5"><AdminTitleCell href={accountHref} title={row.requester} sub={`${shortRef(row.id)}${row.city && row.city !== "غير محدد" ? ` · ${row.city}` : ""}`} /></TableCell>
              <TableCell className="hidden text-sm font-bold text-[#3B332C] md:table-cell">{row.typeLabel}</TableCell>
              <TableCell className="hidden lg:table-cell">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[#F1EAE2]"><span className="block h-full rounded-full bg-[#A7815E]" style={{ width: `${percent}%` }} /></span>
                  <span className="text-xs font-extrabold tabular-nums text-[#6E6258]">{percent}%</span>
                </div>
              </TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{formatAdminDate(row.submittedAt)}</TableCell>
              <TableCell><AdminStatus tone={meta.tone}>{row.status === "approved" ? "موثّق" : meta.label}</AdminStatus></TableCell>
              <TableCell className="pe-5">
                {waiting ? (
                  <ReviewRowActions entityType="verification_request" entityId={row.id} href={accountHref} openLabel="الحساب" labels={{ approve: "توثيق الحساب", changes: "طلب استكمال", reject: "رفض التوثيق" }} />
                ) : (
                  <div className="flex justify-end"><AdminRowMenu items={[{ label: "عرض الحساب", href: accountHref, icon: "view" }]} /></div>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
