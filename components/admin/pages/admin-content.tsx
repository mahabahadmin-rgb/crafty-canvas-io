import { FileText, Newspaper, Plus } from "lucide-react";
import { listDashboardAdminContentComments, listDashboardAdminContentItems, type DashboardAdminContentComment, type DashboardAdminContentCommentStatus, type DashboardAdminContentStatus } from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { TableCell, TableRow } from "@/components/ui/table";
import { matchesDashboardSearch } from "@/components/dashboard/dashboard-ui";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminStatus, formatAdminDate, type AdminTone } from "@/components/admin/admin-ui";
import { AdminHeaderLink, AdminMoreMenu, AdminSearchBar, AdminStatusTabs, AdminTable, AdminTitleCell, adminResultFooter } from "@/components/admin/admin-list";
import { AdminActionMenu, type AdminMenuItem } from "@/components/admin/admin-action-menu";

type SearchParams = Record<string, string | string[] | undefined>;
type Kind = "page" | "article";

const statusMeta: Record<DashboardAdminContentStatus, { label: string; tone: AdminTone }> = {
  published: { label: "منشور", tone: "success" },
  draft: { label: "مسودة", tone: "neutral" },
  review: { label: "بانتظار المراجعة", tone: "pending" },
  archived: { label: "مؤرشف", tone: "neutral" },
};
const STATUSES = Object.keys(statusMeta) as DashboardAdminContentStatus[];

const copy = {
  article: {
    title: "الأخبار والمقالات",
    description: "ما يُنشر في المركز الإعلامي والمكتبة المعرفية على الموقع.",
    path: "content/articles",
    add: { label: "إضافة خبر أو مقال", path: "content/add-article" },
    details: "content/article-details",
    edit: "content/edit-article",
    icon: Newspaper,
  },
  page: {
    title: "صفحات الموقع",
    description: "الصفحات الثابتة مثل من نحن والشروط والخصوصية.",
    path: "content",
    add: { label: "إضافة صفحة", path: "content/add-page" },
    details: "content/details",
    edit: "content/edit-page",
    icon: FileText,
  },
};

function param(searchParams: SearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export async function AdminContentList({ kind, searchParams }: { kind: Kind; searchParams: SearchParams }) {
  const meta = copy[kind];
  const [result, comments] = await Promise.all([listDashboardAdminContentItems(), kind === "article" ? listDashboardAdminContentComments() : Promise.resolve(null)]);
  const q = param(searchParams, "q");
  const statusParam = param(searchParams, "status");
  const filter = (STATUSES as string[]).includes(statusParam) ? (statusParam as DashboardAdminContentStatus) : undefined;
  const all = result.data.filter((row) => row.kind === kind);
  const base = dashboardHref("admin", meta.path);
  const tabs = [
    { label: "الكل", href: base, count: all.length, active: !filter },
    ...STATUSES.map((status) => ({ label: statusMeta[status].label, href: `${base}?status=${status}`, count: all.filter((row) => row.status === status).length, active: filter === status })),
  ].filter((tab) => tab.active || tab.count > 0 || tab.label === "الكل");
  const inTab = filter ? all.filter((row) => row.status === filter) : all;
  const sort = param(searchParams, "sort");
  const rows = inTab
    .filter((row) => matchesDashboardSearch(q, [row.id, row.slug, row.title, row.category, row.author]))
    .sort((a, b) => {
      if (sort === "status") return statusMeta[a.status].label.localeCompare(statusMeta[b.status].label, "ar");
      if (sort === "category") return a.category.localeCompare(b.category, "ar");
      return String(b.updatedAt).localeCompare(String(a.updatedAt));
    });

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader title={meta.title} description={meta.description} actions={<><AdminMoreMenu label="عناصر الموقع" items={[{ label: "التصنيفات", path: "content/categories" }, { label: "الوسائط", path: "content/media" }, { label: "البنرات", path: "content/banners" }, { label: "الأسئلة الشائعة", path: "content/faq" }, { label: "الشركاء", path: "content/partners" }]} /><AdminHeaderLink href={dashboardHref("admin", meta.add.path)} icon={Plus}>{meta.add.label}</AdminHeaderLink></>} />
      <AdminStatusTabs tabs={tabs} />
      <AdminSearchBar action={base} q={q} placeholder="ابحث بالعنوان أو التصنيف" hidden={{ ...(filter ? { status: filter } : {}), ...(sort ? { sort } : {}) }} />
      {result.error ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل البيانات الحية حالياً. حاول تحديث الصفحة.</p> : null}
      <AdminTable
        head={[
          { label: "العنوان" },
          { label: "التصنيف", className: "hidden md:table-cell" },
          { label: "الكاتب", className: "hidden xl:table-cell" },
          { label: "آخر تحديث", className: "hidden lg:table-cell" },
          { label: "الحالة" },
          { label: "" },
        ]}
        isEmpty={rows.length === 0}
        empty={<AdminEmpty icon={meta.icon} title={q ? "لا توجد نتائج مطابقة" : "لا يوجد محتوى هنا بعد"} description={q ? "جرّب كلمة بحث أخرى أو امسح البحث." : undefined} />}
        footer={rows.length ? adminResultFooter(rows.length, inTab.length, q) : undefined}
      >
        {rows.map((row) => {
          const status = statusMeta[row.status];
          const ref = encodeURIComponent(row.slug || row.id);
          const href = dashboardHref("admin", `${meta.details}?content=${ref}`);
          const setStatus = (next: DashboardAdminContentStatus) => ({ action: "content_status", entityId: row.id, slug: row.slug, title: row.title, status: next });
          const items: AdminMenuItem[] = [
            { kind: "link", label: "عرض التفاصيل", href, icon: "view" },
            { kind: "link", label: "تعديل", href: dashboardHref("admin", `${meta.edit}?content=${ref}`), icon: "edit" },
          ];
          if (row.status !== "published") items.push({ kind: "action", label: "نشر", endpoint: "/api/dashboard/admin-management", body: setStatus("published"), icon: "approve", tone: "success" });
          if (row.status === "published") items.push({ kind: "action", label: "إلغاء النشر (مسودة)", endpoint: "/api/dashboard/admin-management", body: setStatus("draft"), icon: "pending", tone: "warning" });
          if (row.status !== "archived") items.push({ kind: "action", label: "أرشفة", endpoint: "/api/dashboard/admin-management", body: setStatus("archived"), icon: "suspend", tone: "danger", confirm: `أرشفة «${row.title}»؟ لن يظهر في الموقع.` });
          return (
            <TableRow key={row.id}>
              <TableCell className="ps-5"><AdminTitleCell href={href} title={row.title} sub={row.typeLabel.includes("/") ? null : row.typeLabel} /></TableCell>
              <TableCell className="hidden text-sm font-bold text-[#3B332C] md:table-cell">{row.category || "—"}</TableCell>
              <TableCell className="hidden max-w-[180px] truncate text-sm font-bold text-[#6E6258] xl:table-cell">{row.author || "—"}</TableCell>
              <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{formatAdminDate(row.updatedAt)}</TableCell>
              <TableCell><AdminStatus tone={status.tone}>{status.label}</AdminStatus></TableCell>
              <TableCell className="pe-5"><AdminActionMenu items={items} /></TableCell>
            </TableRow>
          );
        })}
      </AdminTable>
      {comments?.error ? <p className="mt-5 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل تعليقات الزوار حالياً، وقد تكون هناك تعليقات بانتظار المراجعة. حاول تحديث الصفحة.</p> : null}
      {comments && comments.data.length > 0 ? <CommentsCard comments={comments.data} /> : null}
    </div>
  );
}

const commentStatus: Record<DashboardAdminContentCommentStatus, { label: string; tone: AdminTone }> = {
  submitted: { label: "بانتظار المراجعة", tone: "pending" },
  approved: { label: "ظاهر", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
  archived: { label: "مؤرشف", tone: "neutral" },
};

function CommentsCard({ comments }: { comments: DashboardAdminContentComment[] }) {
  const waiting = comments.filter((comment) => comment.status === "submitted").length;
  const sorted = [...comments].sort((a, b) => Number(b.status === "submitted") - Number(a.status === "submitted") || String(b.createdAt).localeCompare(String(a.createdAt)));
  return (
    <div className="mt-5">
      <AdminCard title="تعليقات الزوار" description={waiting ? `${waiting} بانتظار المراجعة. لا يظهر التعليق في الموقع قبل اعتماده.` : "لا يظهر التعليق في الموقع قبل اعتماده."}>
        <ul className="divide-y divide-[#F1EBE4]">
          {sorted.map((comment) => {
            const meta = commentStatus[comment.status];
            const body = (status: DashboardAdminContentCommentStatus) => ({ action: "content_comment_status", entityId: comment.id, slug: comment.contentSlug, title: comment.authorName, status, payload: {} });
            const items: AdminMenuItem[] = [];
            if (comment.status !== "approved") items.push({ kind: "action", label: "اعتماد وإظهار", endpoint: "/api/dashboard/admin-management", body: body("approved"), icon: "approve", tone: "success" });
            if (comment.status !== "rejected") items.push({ kind: "action", label: "رفض", endpoint: "/api/dashboard/admin-management", body: body("rejected"), icon: "reject", tone: "danger" });
            if (comment.status !== "archived") items.push({ kind: "action", label: "أرشفة", endpoint: "/api/dashboard/admin-management", body: body("archived"), icon: "suspend", tone: "warning" });
            return (
              <li key={comment.id} className="flex items-start gap-4 px-5 py-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F1EAE2] text-sm font-extrabold text-[#8F6B4C]">{comment.authorName.trim().charAt(0) || "؟"}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-extrabold text-[#1D1916]">{comment.authorName}</span>
                    <span className="text-xs font-bold text-[#8A7D70]">على {comment.contentType === "news" ? "خبر" : "مقال"} · {formatAdminDate(comment.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold leading-7 text-[#3B332C]">{comment.body}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <AdminStatus tone={meta.tone}>{meta.label}</AdminStatus>
                  <AdminActionMenu items={items} />
                </div>
              </li>
            );
          })}
        </ul>
      </AdminCard>
    </div>
  );
}
