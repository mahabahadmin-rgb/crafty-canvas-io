import { slugify } from "@/lib/supabase/mahabah";
import { getSupabaseAdmin } from "@/lib/supabase/server";

// Assets and contributions that an administrator adds or edits directly.

export type AdminListingKind = "asset" | "contribution";

export type AdminListingInput = {
  kind: AdminListingKind;
  id?: string;
  status: string;
  /** Image addresses in display order; the first one is the cover. */
  images: string[];
  title: string;
  city: string;
  district?: string;
  description: string;
  usageType?: string;
  areaSqm?: number;
  // Assets
  assetType?: string;
  estimatedValue?: number;
  streetWidth?: number;
  frontageCount?: number;
  deedNumber?: string;
  // Contributions
  stage?: string;
  capitalSar?: number;
  durationMonths?: number;
  fundedPercent?: number;
  investorsCount?: number;
  expectedReturn?: number;
  remainingDays?: number;
  unitsCount?: number;
  licenseNumber?: string;
  offeringUrl?: string;
  licensedEntityName?: string;
  authorizedPlatform?: string;
};

export type AdminListing = Omit<AdminListingInput, "status"> & { id: string; slug: string; status: string };

const tables = { asset: "real_estate_assets", contribution: "real_estate_contributions" } as const;

// The same pictures the database uses when a listing has none.
const placeholders = { asset: "/images/asset-commercial-complex.png", contribution: "/images/contribution-request-hero-sketch.png" } as const;

type Row = Record<string, unknown>;

const record = (value: unknown): Row => (value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {});
const text = (value: unknown) => (typeof value === "string" ? value : "");
const amount = (value: unknown) => (value === null || value === undefined || value === "" ? undefined : Number(value));

function listingImages(kind: AdminListingKind, row: Row) {
  const cover = text(row.image_url);
  const gallery = Array.isArray(row.gallery) ? row.gallery.filter((item): item is string => typeof item === "string") : [];
  return [...new Set([cover, ...gallery])].filter((url) => url && url !== placeholders[kind]);
}

async function findRow(kind: AdminListingKind, id: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data, error } = await supabase.from(tables[kind]).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Row | null;
}

export async function getAdminListing(kind: AdminListingKind, id: string): Promise<AdminListing | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const row = await findRow(kind, id);
  if (!row) return null;
  const metadata = record(row.metadata);
  const common = {
    kind,
    id,
    slug: text(row.slug),
    status: text(row.status),
    images: listingImages(kind, row),
    title: text(row.title_ar),
    city: text(row.city_ar),
    description: text(row.excerpt_ar),
  };

  if (kind === "asset") {
    return {
      ...common,
      district: text(row.district_ar),
      assetType: text(row.asset_type_ar),
      usageType: text(row.usage_type_ar),
      areaSqm: amount(row.area_sqm),
      estimatedValue: amount(row.estimated_value_sar),
      streetWidth: amount(row.street_width_m),
      frontageCount: amount(row.frontage_count),
      deedNumber: text(row.deed_number),
    };
  }

  return {
    ...common,
    district: text(metadata.district),
    usageType: text(metadata.usageType),
    areaSqm: amount(metadata.areaSqm),
    unitsCount: amount(metadata.unitsCount),
    stage: text(row.stage_ar),
    capitalSar: amount(row.capital_sar),
    durationMonths: amount(row.duration_months),
    fundedPercent: amount(row.funded_percent),
    investorsCount: amount(row.investors_count),
    expectedReturn: amount(row.expected_return_percent),
    remainingDays: amount(row.remaining_days),
    licenseNumber: text(row.license_number),
    offeringUrl: text(row.offering_url),
    licensedEntityName: text(metadata.licensedEntityName),
    authorizedPlatform: text(metadata.authorizedPlatform),
  };
}

/** Keeps only pictures the listing already has or that were uploaded for it. */
async function allowedImages(kind: AdminListingKind, id: string, current: string[], requested: string[]) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("documents")
    .select("id")
    .eq("entity_type", "listing_image")
    .eq("entity_id", id)
    .like("mime_type", "image/%");
  if (error) throw new Error(error.message);
  const uploaded = new Set((data ?? []).map((row) => `/api/media/${(row as { id: string }).id}`));
  return requested.filter((url) => uploaded.has(url) || current.includes(url));
}

export async function saveAdminListing(input: AdminListingInput, adminUserId: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const existing = input.id ? await findRow(input.kind, input.id) : null;
  if (input.id && !existing) return null;

  const metadata: Row = { ...record(existing?.metadata) };
  if (!existing) metadata.source = "admin";

  const columns: Row = {
    title_ar: input.title,
    city_ar: input.city,
    excerpt_ar: input.description,
    status: input.status,
  };

  if (input.kind === "asset") {
    Object.assign(columns, {
      district_ar: input.district || null,
      asset_type_ar: input.assetType,
      usage_type_ar: input.usageType,
      area_sqm: input.areaSqm,
      estimated_value_sar: input.estimatedValue ?? null,
      street_width_m: input.streetWidth ?? null,
      frontage_count: input.frontageCount ?? null,
      deed_number: input.deedNumber || null,
    });
    // A stored price per metre no longer matches once the value or area changes.
    if (existing && (amount(existing.area_sqm) !== input.areaSqm || amount(existing.estimated_value_sar) !== input.estimatedValue)) columns.price_per_sqm = null;
  } else {
    Object.assign(metadata, {
      district: input.district || undefined,
      usageType: input.usageType || undefined,
      areaSqm: input.areaSqm,
      unitsCount: input.unitsCount,
      licensedEntityName: input.licensedEntityName || undefined,
      authorizedPlatform: input.authorizedPlatform || undefined,
    });
    Object.assign(columns, {
      stage_ar: input.stage,
      capital_sar: input.capitalSar,
      duration_months: input.durationMonths,
      funded_percent: input.fundedPercent ?? 0,
      investors_count: input.investorsCount ?? 0,
      expected_return_percent: input.expectedReturn ?? null,
      remaining_days: input.remainingDays ?? null,
      license_number: input.licenseNumber || null,
      offering_url: input.offeringUrl || null,
    });
  }
  columns.metadata = metadata;

  let id = input.id;
  let slug = text(existing?.slug);
  if (existing && id) {
    const images = await allowedImages(input.kind, id, listingImages(input.kind, existing), input.images);
    columns.image_url = images[0] ?? placeholders[input.kind];
    if (input.kind === "asset") columns.gallery = images.slice(1);
    const { error } = await supabase.from(tables[input.kind]).update(columns).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    slug = `${slugify(input.title)}-${Date.now()}`;
    columns.slug = slug;
    // The database requires every asset to have an owner.
    if (input.kind === "asset") columns.owner_user_id = adminUserId;
    const { data, error } = await supabase.from(tables[input.kind]).insert(columns).select("id").single();
    if (error) throw new Error(error.message);
    id = (data as { id: string }).id;
  }

  const { error: auditError } = await supabase.from("audit_logs").insert({
    actor_user_id: adminUserId,
    organization_id: null,
    action: existing ? "admin_listing_updated" : "admin_listing_created",
    entity_type: input.kind,
    entity_id: id,
    metadata: { titleAr: input.title, status: input.status },
  });
  if (auditError) throw new Error(auditError.message);

  return { id: id as string, slug };
}
