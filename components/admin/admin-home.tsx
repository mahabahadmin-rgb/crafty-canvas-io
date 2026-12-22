import Link from "next/link";
import { ArrowLeft, BadgeCheck, Building2, ClipboardList, Handshake, Headphones, History, Inbox, Users } from "lucide-react";
import {
  getAdminQueueCounts,
  listDashboardAdminAccounts,
  listDashboardAdminAuditLogs,
  listDashboardAdminServiceRequests,
  listDashboardAdminSupportTickets,
} from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AdminCard,
  AdminEmpty,
  AdminPageHeader,
  AdminStatCard,
  AdminStatus,
  formatAdminDate,
  formatAdminNumber,
  reviewStatusMeta,
} from "@/components/admin/admin-ui";
import { ReviewRowActions } from "@/components/admin/review-row-actions";
import { loadReviewQueue } from "@/components/admin/review-queue";

function viewAllLink(href: string, label = "عرض الكل") {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-xs font-extrabold text-[#8F6B4C] transition hover:text-[#1D1916]">
      {label}
      <ArrowLeft className="size-3.5" />
    </Link>
  );
}

export async function AdminHome({ ownerName }: { ownerName: string }) {
  const [counts, { rows: queue, assets, contributions, error: queueError }, serviceRequests, tickets, accounts, audit] = await Promise.all([
    getAdminQueueCounts(),
    loadReviewQueue(),
    listDashboardAdminServiceRequests(),
    listDashboardAdminSupportTickets(),
    listDashboardAdminAccounts(),
    listDashboardAdminAuditLogs(),
  ]);

  const openRequests = serviceRequests.data.filter((row) => !["completed", "cancelled"].includes(row.rawStatus)).slice(0, 5);
  const openTickets = tickets.data.filter((row) => !["completed", "cancelled", "resolved", "closed"].includes(row.status)).slice(0, 5);
  const firstName = ownerName.trim().split(/\s+/)[0] || ownerName;

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <AdminPageHeader
        title={`أهلاً ${firstName}`}
        description={queue.length > 0 ? `لديك ${formatAdminNumber(queue.length)} ${queue.length === 1 ? "طلب ينتظر" : "طلبات تنتظر"} قرارك.` : "لا توجد طلبات بانتظار المراجعة حالياً."}
        actions={
          <Link href={dashboardHref("admin", "review-center")} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1D1916] px-4 text-sm font-extrabold text-white transition hover:bg-[#3B332C]">
            مركز المراجعة
            <ArrowLeft className="size-4" />
          </Link>
        }
      />

      {queueError ? <p className="mb-4 rounded-lg border border-[#F0D8B8] bg-[#FFF7EC] px-4 py-3 text-sm font-extrabold text-[#8F6B4C]">تعذر تحميل بعض البيانات حالياً، فقد تكون الأرقام ناقصة. حاول تحديث الصفحة.</p> : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <AdminStatCard label="أصول بانتظار المراجعة" value={formatAdminNumber(counts.assets)} hint={`من ${formatAdminNumber(assets.data.length)} أصل`} icon={Building2} href={dashboardHref("admin", "assets/pending")} tone={counts.assets ? "attention" : "default"} />
        <AdminStatCard label="مساهمات بانتظار المراجعة" value={formatAdminNumber(counts.contributions)} hint={`من ${formatAdminNumber(contributions.data.length)} مساهمة`} icon={Handshake} href={dashboardHref("admin", "contributions/pending")} tone={counts.contributions ? "attention" : "default"} />
        <AdminStatCard label="طلبات التوثيق" value={formatAdminNumber(counts.verification)} hint="بانتظار القرار" icon={BadgeCheck} href={dashboardHref("admin", "review-center/verification")} tone={counts.verification ? "attention" : "default"} />
        <AdminStatCard label="طلبات خدمات جديدة" value={formatAdminNumber(counts.serviceRequests)} hint={`${formatAdminNumber(openRequests.length)} مفتوحة`} icon={ClipboardList} href={dashboardHref("admin", "service-requests")} />
        <AdminStatCard label="تذاكر دعم مفتوحة" value={formatAdminNumber(counts.support)} hint="بحاجة إلى رد" icon={Headphones} href={dashboardHref("admin", "support")} />
        <AdminStatCard label="الحسابات" value={formatAdminNumber(accounts.data.length)} hint="أفراد ومنشآت ومدراء" icon={Users} href={dashboardHref("admin", "accounts")} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <AdminCard title="بانتظار المراجعة" description="الأحدث أولاً" action={viewAllLink(dashboardHref("admin", "review-center"))}>
          {queue.length === 0 ? (
            <AdminEmpty icon={Inbox} title="لا يوجد شيء بانتظارك" description="عند وصول أصل أو مساهمة أو طلب توثيق جديد سيظهر هنا." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="ps-5 text-right font-extrabold">الطلب</TableHead>
                  <TableHead className="hidden text-right font-extrabold md:table-cell">النوع</TableHead>
                  <TableHead className="hidden text-right font-extrabold lg:table-cell">تاريخ الإرسال</TableHead>
                  <TableHead className="text-right font-extrabold">الحالة</TableHead>
                  <TableHead className="pe-5 text-left font-extrabold"><span className="sr-only">إجراءات</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.slice(0, 8).map((row) => {
                  const status = reviewStatusMeta(row.status);
                  return (
                    <TableRow key={row.key}>
                      <TableCell className="ps-5">
                        <Link href={row.href} className="block max-w-[260px] truncate font-extrabold text-[#1D1916] hover:text-[#8F6B4C]">{row.title}</Link>
                        <span className="mt-0.5 block text-xs font-bold text-[#8A7D70]">{[row.owner !== row.title ? row.owner : null, row.city].filter(Boolean).join(" · ") || "—"}</span>
                      </TableCell>
                      <TableCell className="hidden text-sm font-bold text-[#3B332C] md:table-cell">{row.kindLabel}</TableCell>
                      <TableCell className="hidden text-sm font-bold tabular-nums text-[#6E6258] lg:table-cell">{formatAdminDate(row.submittedAt)}</TableCell>
                      <TableCell><AdminStatus tone={status.tone}>{status.label}</AdminStatus></TableCell>
                      <TableCell className="pe-5"><ReviewRowActions entityType={row.kind} entityId={row.id} href={row.href} /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </AdminCard>

        <AdminCard title="آخر النشاط" action={viewAllLink(dashboardHref("admin", "system/activity-log"))}>
          {audit.data.length === 0 ? (
            <AdminEmpty icon={History} title="لا يوجد نشاط مسجل بعد" />
          ) : (
            <ol className="divide-y divide-[#F1EBE4]">
              {audit.data.slice(0, 7).map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#A7815E]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-[#1D1916]">{entry.event}</p>
                    <p className="mt-0.5 truncate text-xs font-bold text-[#8A7D70]">{entry.user} · {entry.time}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </AdminCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <AdminCard title="طلبات الخدمات المفتوحة" action={viewAllLink(dashboardHref("admin", "service-requests"))}>
          {openRequests.length === 0 ? (
            <AdminEmpty icon={ClipboardList} title="لا توجد طلبات خدمات مفتوحة" />
          ) : (
            <ul className="divide-y divide-[#F1EBE4]">
              {openRequests.map((row) => {
                const status = reviewStatusMeta(row.rawStatus);
                return (
                  <li key={row.id}>
                    <Link href={dashboardHref("admin", `service-requests/details?request=${encodeURIComponent(row.id)}`)} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[#FAF7F3]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#1D1916]">{row.title}</p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#8A7D70]">{row.requester} · {formatAdminDate(row.submittedAt)}</p>
                      </div>
                      <AdminStatus tone={status.tone}>{status.label}</AdminStatus>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>

        <AdminCard title="تذاكر الدعم المفتوحة" action={viewAllLink(dashboardHref("admin", "support"))}>
          {openTickets.length === 0 ? (
            <AdminEmpty icon={Headphones} title="لا توجد تذاكر مفتوحة" description="كل تذاكر الدعم تم الرد عليها." />
          ) : (
            <ul className="divide-y divide-[#F1EBE4]">
              {openTickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link href={dashboardHref("admin", `support?ticket=${encodeURIComponent(ticket.id)}`)} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[#FAF7F3]">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#1D1916]">{ticket.title}</p>
                      <p className="mt-0.5 truncate text-xs font-bold text-[#8A7D70]">{ticket.ownerLabel || ticket.category} · {formatAdminDate(ticket.createdAt)}</p>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-[#8F6B4C]">{ticket.ticketNumber}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
