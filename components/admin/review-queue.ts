import {
  listDashboardAdminAssets,
  listDashboardAdminContributions,
  listDashboardAdminVerificationRequests,
} from "@/lib/supabase/mahabah";
import { dashboardHref } from "@/lib/data/dashboard";

export const WAITING_STATUSES = new Set(["submitted", "in_review"]);

export type ReviewQueueKind = "asset" | "contribution" | "verification_request";

export type ReviewQueueRow = {
  key: string;
  kind: ReviewQueueKind;
  kindLabel: string;
  id: string;
  title: string;
  owner: string;
  city: string;
  submittedAt: string;
  status: string;
  href: string;
};

/** Everything waiting for an admin decision, newest first. */
export async function loadReviewQueue() {
  const [assets, contributions, verifications] = await Promise.all([
    listDashboardAdminAssets(),
    listDashboardAdminContributions(),
    listDashboardAdminVerificationRequests(),
  ]);
  const rows: ReviewQueueRow[] = [
    ...assets.data.filter((row) => WAITING_STATUSES.has(row.rawStatus)).map((row) => ({
      key: `asset-${row.id}`, kind: "asset" as const, kindLabel: "أصل عقاري", id: row.id, title: row.titleAr, owner: row.owner, city: row.cityAr,
      submittedAt: row.submittedAt, status: row.rawStatus, href: dashboardHref("admin", `review-center/assets/details?id=${encodeURIComponent(row.id)}`),
    })),
    ...contributions.data.filter((row) => WAITING_STATUSES.has(row.rawStatus)).map((row) => ({
      key: `contribution-${row.id}`, kind: "contribution" as const, kindLabel: "مساهمة عقارية", id: row.id, title: row.titleAr, owner: row.sponsor, city: row.cityAr,
      submittedAt: row.submittedAt, status: row.rawStatus, href: dashboardHref("admin", `review-center/contributions/details?id=${encodeURIComponent(row.id)}`),
    })),
    ...verifications.data.filter((row) => WAITING_STATUSES.has(row.rawStatus)).map((row) => {
      const accountRef = row.type === "business" ? row.organizationId : row.requesterUserId;
      return {
        key: `verification-${row.id}`, kind: "verification_request" as const, kindLabel: `توثيق ${row.typeLabel}`, id: row.id, title: row.requester, owner: row.requester,
        city: row.city === "غير محدد" ? "" : row.city, submittedAt: row.submittedAt, status: row.rawStatus,
        href: accountRef ? dashboardHref("admin", `accounts/details?account=${encodeURIComponent(accountRef)}`) : dashboardHref("admin", "review-center/verification"),
      };
    }),
  ].sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  const error = assets.error || contributions.error || verifications.error || null;
  return { rows, assets, contributions, verifications, error };
}
