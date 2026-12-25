import type { ReactNode } from "react";
import type { DashboardRoleConfig } from "@/lib/data/dashboard";
import type { DashboardActorContext } from "@/lib/supabase/mahabah";
import { AdminReviewList } from "@/components/admin/pages/admin-review-lists";
import { AdminServiceRequestsList } from "@/components/admin/pages/admin-service-requests";
import { AdminVerificationList } from "@/components/admin/pages/admin-verification";
import { AdminAccountsList } from "@/components/admin/pages/admin-accounts";
import { AdminProvidersList } from "@/components/admin/pages/admin-providers";
import { AdminReviewCenter } from "@/components/admin/pages/admin-review-center";
import { AdminContentList } from "@/components/admin/pages/admin-content";
import { AdminServicesCatalog } from "@/components/admin/pages/admin-services";
import { AdminListingPage } from "@/components/admin/pages/admin-listing";

type SearchParams = Record<string, string | string[] | undefined>;

/** Admin routes that use the new page modules; null means "use the legacy page". */
export async function adminRoute({ activePath, searchParams }: { config: DashboardRoleConfig; activePath: string; searchParams: SearchParams; actor: DashboardActorContext | null }): Promise<ReactNode | null> {
  switch (activePath) {
    case "assets/add": return <AdminListingPage kind="asset" />;
    case "assets/edit": return <AdminListingPage kind="asset" searchParams={searchParams} />;
    case "contributions/add": return <AdminListingPage kind="contribution" />;
    case "contributions/edit": return <AdminListingPage kind="contribution" searchParams={searchParams} />;
    case "assets": return <AdminReviewList kind="assets" searchParams={searchParams} />;
    case "assets/pending": return <AdminReviewList kind="assets" status="pending" searchParams={searchParams} />;
    case "assets/approved": return <AdminReviewList kind="assets" status="approved" searchParams={searchParams} />;
    case "assets/rejected": return <AdminReviewList kind="assets" status="rejected" searchParams={searchParams} />;
    case "contributions": return <AdminReviewList kind="contributions" searchParams={searchParams} />;
    case "contributions/pending": return <AdminReviewList kind="contributions" status="pending" searchParams={searchParams} />;
    case "contributions/approved": return <AdminReviewList kind="contributions" status="approved" searchParams={searchParams} />;
    case "contributions/rejected": return <AdminReviewList kind="contributions" status="rejected" searchParams={searchParams} />;
    case "service-requests": return <AdminServiceRequestsList searchParams={searchParams} />;
    case "review-center/verification":
    case "verification-requests": return <AdminVerificationList searchParams={searchParams} />;
    case "accounts": return <AdminAccountsList searchParams={searchParams} />;
    case "accounts/individuals":
    case "users":
    case "users-management": return <AdminAccountsList kind="individual" searchParams={searchParams} />;
    case "accounts/businesses":
    case "businesses":
    case "business-accounts": return <AdminAccountsList kind="business" searchParams={searchParams} />;
    case "accounts/pending": return <AdminAccountsList status="pending" searchParams={searchParams} />;
    case "accounts/verified": return <AdminAccountsList status="verified" searchParams={searchParams} />;
    case "accounts/suspended": return <AdminAccountsList status="suspended" searchParams={searchParams} />;
    case "providers": return <AdminProvidersList searchParams={searchParams} />;
    case "providers/pending": return <AdminProvidersList status="pending" searchParams={searchParams} />;
    case "providers/approved": return <AdminProvidersList status="approved" searchParams={searchParams} />;
    case "providers/rejected": return <AdminProvidersList status="rejected" searchParams={searchParams} />;
    case "review-center": return <AdminReviewCenter searchParams={searchParams} />;
    case "review-center/assets": return <AdminReviewList kind="assets" status="pending" searchParams={searchParams} />;
    case "review-center/contributions": return <AdminReviewList kind="contributions" status="pending" searchParams={searchParams} />;
    case "content":
    case "content-management": return <AdminContentList kind="page" searchParams={searchParams} />;
    case "content/articles": return <AdminContentList kind="article" searchParams={searchParams} />;
    case "services": return <AdminServicesCatalog searchParams={searchParams} />;
    default: return null;
  }
}
