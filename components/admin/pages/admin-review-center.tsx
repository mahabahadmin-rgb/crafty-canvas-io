import Link from "next/link";
import { BadgeCheck, Building2, Handshake, Inbox } from "lucide-react";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatCard, AdminStatus, formatAdminDate, formatAdminNumber, reviewStatusMeta, shortRef } from "@/components/admin/admin-ui";
import { AdminMoreMenu, AdminSearchBar, AdminStatusTabs, AdminTable, adminResultFooter } from "@/components/admin/admin-list";
import { ReviewRowActions } from "@/components/admin/review-row-actions";
import { loadReviewQueue, type ReviewQueueKind } from "@/components/admin/review-queue";

type SearchParams = Record<string, string | string[] | undefined>;
const KINDS: ReviewQueueKind[] = ["asset", "contribution", "verification_request"];
const kindTab: Record<ReviewQueueKind, string> = { asset: "الأصول", contribution: "المساهمات", verification_request: "التوثيق" };

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export async function AdminReviewCenter({ searchParams }: { searchParams: SearchParams }) {
  const { rows: queue, assets, contributions, verifications, error } = await loadReviewQueue();
  const q = param(searchParams, "q");
  const typeParam = param(searchParams, "type");
  const type = (KINDS as string[]).includes(typeParam) ? (typeParam as ReviewQueueKind) : undefined;
  const base = dashboardHref("admin", "review-center");
  const count = (kind: ReviewQueueKind) => queue.filter((row) => row.kind === kind).length;
  const tabs = [
    { label: "كل الطلبات", href: base, count: queue.length, active: !type },
    ...KINDS.map((kind) => ({ label: kindTab[kind], href: `${base}?type=${kind}`, count: count(kind), active: type === kind })),
  ];
  const inTab = type ? queue.filter((row) => row.kind === type) : queue;
  const rows = inTab.filter((row) => matchesDashboardSearch(q, [row.id, row.title, row.owner, row.city, row.kindLabel]));
  const decided = (list: Array<{ rawStatus: string }>) => list.filter((row) => row.rawStatus === "approved" || row.rawStatus === "rejected").length;

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader
        title="مركز المراجعة"
        description={queue.length ? `${formatAdminNumber(queue.length)} ${queue.length === 1 ? "طلب ينتظر" : "طلبات تنتظر"} قرارك. افتح الطلب لمراجعة بياناته ومرفقاته قبل الاعتماد.` : "لا توجد طلبات بانتظار المراجعة حالياً."}
        actions={<AdminMoreMenu label="مراجعات أخرى" items={[{ label: "مراجعة الخدمات", path: "review-center/services" }, { label: "مراجعة المزودين", path: "review-center/providers" }, { label: "مراجعة المحتوى", path: "review-center/content" }, { label: "سجل الاعتمادات", path: "review-center/approvals" }]} />}
      />
      {error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل بعض الطلبات حالياً، فقد تكون القائمة ناقصة. حاول تحديث الصفحة.</p> : null}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <AdminStatCard label="أصول بانتظار المراجعة" value={formatAdminNumber(count("asset"))} hint={`${formatAdminNumber(decided(assets.data))} تم البت فيها`} icon={Building2} href={dashboardHref("admin", "assets/pending")} tone={count("asset") ? "attention" : "default"} />
        <AdminStatCard label="مساهمات بانتظار المراجعة" value={formatAdminNumber(count("contribution"))} hint={`${formatAdminNumber(decided(contributions.data))} تم البت فيها`} icon={Handshake} href={dashboardHref("admin", "contributions/pending")} tone={count("contribution") ? "attention" : "default"} />
        <AdminStatCard label="طلبات توثيق" value={formatAdminNumber(count("verification_request"))} hint={`${formatAdminNumber(decided(verifications.data))} تم البت فيها`} icon={BadgeCheck} href={dashboardHref("admin", "review-center/verification")} tone={count("verification_request") ? "attention" : "default"} />
      </div>
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar action={base} q={q} placeholder="ابحث بالعنوان أو صاحب الطلب" hidden={type ? { type } : undefined} />
      <AdminTable
        head={[
          { label: "الطلب" },
          { label: "النوع", className: "hidden md:table-cell" },
          { label: "صاحب الطلب", className: "hidden lg:table-cell" },
          { label: "تاريخ الإرسال", className: "hidden lg:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={Inbox} title={q ? "لا توجد نتائج مطابقة" : "لا يوجد شيء بانتظارك"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : "عند وصول أصل أو مساهمة أو طلب توثيق جديد سيظهر هنا."} />}
        footer={rows.length ? adminResultFooter(rows.length, inTab.length, q) : undefined}
      >
        {rows.map((row) => {
          const status = reviewStatusMeta(row.status);
          return (
            <TableRow key={row.key}>
              <TableCell className="ps-5">
                <Link href={row.href} className="block max-w-[300px] truncate font-extrabold text-[#1D1916] hover:text-[#8F6B4C]">{row.title}</Link>
                <span className="mt-0.5 block text-xs font-bold text-[#8A7D70]">{[shortRef(row.id), row.city].filter(Boolean).join(" · ")}</span>
              </TableCell>
              <TableCell className="hidden text-sm font-bold text-[#3B332C] md:table-cell">{row.kindLabel}</TableCell>
              <TableCell className="hidden max-w-[200px] truncate text-sm font-bold text-[#3B332C] lg:table-cell">{row.owner || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{formatAdminDate(row.submittedAt)}</TableCell>
              <TableCell><AdminStatus tone={status.tone}>{status.label}</AdminStatus></TableCell>
              <TableCell className="pe-5"><ReviewRowActions entityType={row.kind} entityId={row.id} href={row.href} openLabel={row.kind === "verification_request" ? "الحساب" : "مراجعة"} /></TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
