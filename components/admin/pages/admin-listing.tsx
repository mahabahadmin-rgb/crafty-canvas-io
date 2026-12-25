import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ListingForm } from "@/components/admin/listing-form";
import { dashboardHref } from "@/lib/data/dashboard";
import { getAdminListing, type AdminListingKind } from "@/lib/supabase/admin-listings";

type SearchParams = Record<string, string | string[] | undefined>;

const titles = {
  asset: { add: "إضافة أصل عقاري", edit: "تعديل أصل عقاري", list: "assets" },
  contribution: { add: "إضافة مساهمة عقارية", edit: "تعديل مساهمة عقارية", list: "contributions" },
};

/** Without searchParams this adds a new record; with them it edits the one in ?id=. */
export async function AdminListingPage({ kind, searchParams }: { kind: AdminListingKind; searchParams?: SearchParams }) {
  const id = searchParams?.id;
  const listing = searchParams ? await getAdminListing(kind, (Array.isArray(id) ? id[0] : id) ?? "") : null;
  if (searchParams && !listing) notFound();
  const meta = titles[kind];

  return (
    <div className="mx-auto w-full max-w-[1100px]">
      <AdminPageHeader title={listing ? meta.edit : meta.add} description={listing ? listing.title : "تُنشر على الموقع مباشرة، أو تُحفظ كمسودة."} />
      <ListingForm key={listing?.id ?? "new"} kind={kind} listing={listing} listHref={dashboardHref("admin", meta.list)} />
    </div>
  );
}
