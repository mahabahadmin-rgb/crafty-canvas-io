import Image from "next/image";
import { Building2, Handshake, Plus } from "lucide-react";
import {
  listDashboardAdminAssets,
  listDashboardAdminContributions,
  type DashboardAdminReviewStatus,
} from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { adminAssetExportRows, adminContributionExportRows, matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminEmpty, AdminPageHeader, AdminStatus, formatAdminDate, formatAdminSar, reviewStatusMeta, shortRef } from "@/components/admin/admin-ui";
import { AdminHeaderLink, AdminRowMenu, AdminSearchBar, AdminStatusTabs, AdminTable, AdminTitleCell, adminResultFooter } from "@/components/admin/admin-list";
import { ReviewRowActions } from "@/components/admin/review-row-actions";
import type { AdminRowMenuItem } from "@/components/admin/admin-row-menu";

type SearchParams = Record<string, string | string[] | undefined>;
type Kind = "assets" | "contributions";

const WAITING = new Set(["submitted", "in_review"]);

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

type ListRow = {
  id: string;
  slug: string;
  title: string;
  image: string;
  owner: string;
  city: string;
  amount: number;
  extra: string;
  submittedAt: string;
  status: DashboardAdminReviewStatus;
  rawStatus: string;
  search: Array<string | number | null | undefined>;
};

const copy = {
  assets: {
    title: "الأصول العقارية",
    description: "كل الأصول المرسلة من الأفراد والمنشآت ونماذج الموقع.",
    search: "ابحث بالاسم أو المالك أو المدينة",
    ownerLabel: "المالك",
    amountLabel: "القيمة التقديرية",
    extraLabel: "المساحة",
    emptyIcon: Building2,
    reviewKind: "asset" as const,
    publicPath: "/assets",
    detailsParam: "asset",
    addLabel: "إضافة أصل",
  },
  contributions: {
    title: "المساهمات العقارية",
    description: "طلبات طرح المساهمات العقارية من المنشآت ونماذج الموقع.",
    search: "ابحث بالاسم أو المنشأة أو المدينة",
    ownerLabel: "المنشأة",
    amountLabel: "رأس المال",
    extraLabel: "المدة",
    emptyIcon: Handshake,
    reviewKind: "contribution" as const,
    publicPath: "/contributions",
    detailsParam: "contribution",
    addLabel: "إضافة مساهمة",
  },
};

type ExportRows = Array<Record<string, string | number | null | undefined>>;

async function loadRows(kind: Kind): Promise<{ rows: ListRow[]; error?: string; exportFor: (ids: Set<string>) => ExportRows }> {
  if (kind === "assets") {
    const result = await listDashboardAdminAssets();
    return {
      error: result.error,
      exportFor: (ids) => adminAssetExportRows(result.data.filter((row) => ids.has(row.id))),
      rows: result.data.map((row) => ({
        id: row.id, slug: row.slug, title: row.titleAr, image: row.image, owner: row.owner, city: [row.cityAr, row.districtAr].filter(Boolean).join(" · "),
        amount: row.estimatedValueSar, extra: row.areaSqm > 0 ? `${row.areaSqm.toLocaleString("en-US")} م²` : "—",
        submittedAt: row.submittedAt, status: row.status, rawStatus: row.rawStatus,
        search: [row.id, row.titleAr, row.owner, row.cityAr, row.districtAr, row.assetTypeAr, row.usageTypeAr],
      })),
    };
  }
  const result = await listDashboardAdminContributions();
  return {
    error: result.error,
    exportFor: (ids) => adminContributionExportRows(result.data.filter((row) => ids.has(row.id))),
    rows: result.data.map((row) => ({
      id: row.id, slug: row.slug, title: row.titleAr, image: row.image, owner: row.sponsor, city: row.cityAr,
      amount: row.capitalSar, extra: row.durationMonths > 0 ? `${row.durationMonths} شهر` : "—",
      submittedAt: row.submittedAt, status: row.status, rawStatus: row.rawStatus,
      search: [row.id, row.titleAr, row.sponsor, row.cityAr, row.stageAr, row.licenseNumber],
    })),
  };
}

export async function AdminReviewList({ kind, status, searchParams }: { kind: Kind; status?: DashboardAdminReviewStatus; searchParams: SearchParams }) {
  const meta = copy[kind];
  const q = param(searchParams, "q");
  const statusFilter = status ?? (param(searchParams, "status") === "needs_changes" ? "needs_changes" : undefined);
  const drafts = !status && param(searchParams, "status") === "draft";
  const { rows: all, error, exportFor } = await loadRows(kind);

  // A draft has not been sent to anyone, so it is not waiting for review.
  const inTab = (value: DashboardAdminReviewStatus) => (row: ListRow) => (value === "pending" ? WAITING.has(row.rawStatus) : row.status === value);
  const count = (value?: DashboardAdminReviewStatus) => (value ? all.filter(inTab(value)).length : all.length);
  const base = dashboardHref("admin", kind);
  const tabs = [
    { label: "الكل", href: base, count: count(), active: !statusFilter && !drafts },
    { label: "بانتظار المراجعة", href: dashboardHref("admin", `${kind}/pending`), count: count("pending"), active: statusFilter === "pending" },
    { label: "بحاجة لتعديل", href: `${base}?status=needs_changes`, count: count("needs_changes"), active: statusFilter === "needs_changes" },
    { label: "معتمدة", href: dashboardHref("admin", `${kind}/approved`), count: count("approved"), active: statusFilter === "approved" },
    { label: "مرفوضة", href: dashboardHref("admin", `${kind}/rejected`), count: count("rejected"), active: statusFilter === "rejected" },
    { label: "مسودات", href: `${base}?status=draft`, count: all.filter((row) => row.rawStatus === "draft").length, active: drafts },
  ];

  const inStatus = drafts ? all.filter((row) => row.rawStatus === "draft") : statusFilter ? all.filter(inTab(statusFilter)) : all;
  const rows = inStatus
    .filter((row) => matchesDashboardSearch(q, row.search))
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  const currentPath = statusFilter && statusFilter !== "needs_changes" ? dashboardHref("admin", `${kind}/${statusFilter}`) : base;
  const exportRows = exportFor(new Set(rows.map((row) => row.id)));

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader title={meta.title} description={meta.description} actions={<AdminHeaderLink href={dashboardHref("admin", `${kind}/add`)} icon={Plus}>{meta.addLabel}</AdminHeaderLink>} />
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar
        action={currentPath}
        q={q}
        placeholder={meta.search}
        hidden={statusFilter === "needs_changes" ? { status: "needs_changes" } : drafts ? { status: "draft" } : undefined}
        exportFile={{ filename: `mahabah-${kind}.csv`, rows: exportRows }}
      />
      {error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: kind === "assets" ? "الأصل" : "المساهمة" },
          { label: meta.ownerLabel, className: "hidden md:table-cell" },
          { label: meta.amountLabel, className: "hidden lg:table-cell" },
          { label: meta.extraLabel, className: "hidden xl:table-cell" },
          { label: "تاريخ الإرسال", className: "hidden lg:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={meta.emptyIcon} title={q ? "لا توجد نتائج مطابقة" : "لا توجد عناصر في هذا التبويب"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : undefined} />}
        footer={rows.length ? adminResultFooter(rows.length, inStatus.length, q) : undefined}
      >
        {rows.map((row) => {
          const statusMeta = reviewStatusMeta(row.rawStatus);
          const waiting = WAITING.has(row.rawStatus);
          const reviewHref = dashboardHref("admin", `review-center/${kind}/details?id=${encodeURIComponent(row.id)}`);
          const detailsHref = dashboardHref("admin", `${kind}/details?${meta.detailsParam}=${encodeURIComponent(row.slug || row.id)}`);
          const menu: AdminRowMenuItem[] = [
            { label: "تعديل", href: dashboardHref("admin", `${kind}/edit?id=${encodeURIComponent(row.id)}`), icon: "edit" },
            { label: "عرض التفاصيل", href: detailsHref, icon: "view" },
            { label: "صفحة المراجعة", href: reviewHref, icon: "reopen" },
          ];
          if (row.rawStatus === "approved" && row.slug) menu.push({ label: "عرض في الموقع", href: `${meta.publicPath}/${encodeURIComponent(row.slug)}`, icon: "external", newTab: true });
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5">
                <div className="flex items-center gap-3">
                  <span className="relative hidden size-10 shrink-0 overflow-hidden rounded-lg bg-[#F6F0E9] sm:block">
                    {row.image ? <Image src={row.image} alt="" fill sizes="40px" className="object-cover" /> : null}
                  </span>
                  <AdminTitleCell href={waiting ? reviewHref : detailsHref} title={row.title} sub={`${shortRef(row.id)} · ${row.city || "—"}`} />
                </div>
              </TableCell>
              <TableCell className="hidden max-w-[200px] truncate text-sm font-bold text-[#3B332C] md:table-cell">{row.owner || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#3B332C] lg:table-cell">{formatAdminSar(row.amount)}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] xl:table-cell">{row.extra}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{formatAdminDate(row.submittedAt)}</TableCell>
              <TableCell><AdminStatus tone={statusMeta.tone}>{statusMeta.label}</AdminStatus></TableCell>
              <TableCell className="pe-5">
                {waiting ? <ReviewRowActions entityType={meta.reviewKind} entityId={row.id} href={reviewHref} editHref={dashboardHref("admin", `${kind}/edit?id=${encodeURIComponent(row.id)}`)} /> : <div className="flex justify-end"><AdminRowMenu items={menu} /></div>}
              </TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
    </div>
  );
}
