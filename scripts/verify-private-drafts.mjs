// BASE_URL=http://localhost:3100 node --env-file=.env.local scripts/verify-private-drafts.mjs
// Exercises a local server against its configured Supabase project. Uses fresh accounts,
// private drafts and disposable storage objects. Never approves or sends a submission.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";

const base = new URL(process.env.BASE_URL || "http://localhost:3100");
assert(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Run against a local server.");
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { autoRefreshToken: false, persistSession: false },
  },
);
const tag = randomUUID();
const users = [];
const bucket = db.storage.from("mahabah-documents");
const tables = ["real_estate_assets", "real_estate_contributions", "service_requests"];
const sample = { city: "الرياض", description: "سجل تجريبي خاص غير منشور", intent: "draft" };
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
let passed = 0;

function check(condition, name) {
  assert(condition, name);
  passed++;
  console.log("PASS", name);
}

async function query(work) {
  const { data, error } = await work;
  if (error)
    throw new Error(`Supabase operation failed (${error.code ?? error.status ?? "network"})`);
  return data;
}

async function api(path, { user, json, form, status = 200 } = {}) {
  const headers = {};
  if (user) headers.cookie = user.cookie;
  if (json) headers["Content-Type"] = "application/json";
  const res = await fetch(new URL(path, base), {
    headers,
    redirect: "manual",
    method: json || form ? "POST" : "GET",
    body: json ? JSON.stringify(json) : form,
    signal: globalThis.AbortSignal.timeout(60000),
  });
  assert.equal(res.status, status, `${path} returned ${res.status}, expected ${status}`);
  return res;
}

function fields(data) {
  const form = new FormData();
  for (const [key, value] of Object.entries(data)) form.set(key, value);
  return form;
}

async function makeAccount(role) {
  const email = `draft-${role}-${tag}@example.com`;
  const password = randomUUID() + "Ee9!";
  const {
    user: { id },
  } = await query(
    db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { account_role: role },
    }),
  );
  const account = { id };
  users.push(account);
  await query(
    db
      .from("profiles")
      .upsert({ id, role, email, full_name: `اختبار ${tag}`, phone: "+966500000000" }),
  );
  if (role === "business") {
    const org = await query(
      db
        .from("organizations")
        .insert({ owner_user_id: id, name_ar: `منشأة ${tag}` })
        .select("id")
        .single(),
    );
    account.organization = org.id;
  }
  const response = await api("/api/auth/login", { json: { email, password } });
  account.cookie = response.headers
    .getSetCookie()
    .map((entry) => entry.split(";")[0])
    .join("; ");
  const session = await (await api("/api/auth/session", { user: account })).json();
  check(session.dashboard === `/dashboard/${role}`, `${role} login and session`);
  return account;
}

async function cleanup() {
  const failures = [];
  async function safe(name, run) {
    try {
      return await run();
    } catch {
      failures.push(name);
      return [];
    }
  }
  const ids = users.map((u) => u.id);
  const orgs = users.map((u) => u.organization).filter(Boolean);
  const remove = async (table, column, values) => {
    if (!values.length) return;
    await safe(table, async () => {
      await query(db.from(table).delete().in(column, values));
      assert.equal((await query(db.from(table).select(column).in(column, values))).length, 0);
    });
  };
  const rows = {};
  for (const table of tables) {
    rows[table] = await safe(table, () =>
      query(db.from(table).select("id").like("title_ar", `%${tag}`)),
    );
  }
  const entities = Object.values(rows)
    .flat()
    .map((row) => row.id);
  const docs = entities.length
    ? await safe("documents", () =>
        query(db.from("documents").select("id, storage_path").in("entity_id", entities)),
      )
    : [];
  if (docs.length)
    await safe("storage", async () => {
      const deleted = await query(bucket.remove(docs.map((doc) => doc.storage_path)));
      assert.equal(deleted.length, docs.length);
    });
  await remove("audit_logs", "entity_id", [...entities, ...docs.map((doc) => doc.id)]);
  await remove(
    "documents",
    "id",
    docs.map((doc) => doc.id),
  );
  await remove("notifications", "user_id", ids);
  await remove("notifications", "organization_id", orgs);
  for (const table of tables)
    await remove(
      table,
      "id",
      rows[table].map((row) => row.id),
    );
  await remove("organizations", "id", orgs);
  for (const account of users) {
    if (account.cookie)
      await safe("logout", () => api("/api/auth/logout", { user: account, json: {}, status: 303 }));
    await safe("auth user", () => query(db.auth.admin.deleteUser(account.id)));
  }
  await remove("profiles", "id", ids);
  check(!failures.length, `cleanup and logout ${failures.join(", ")}`);
}

console.log("Private draft run", tag);
try {
  const assets = await (await api("/api/assets")).json();
  const offers = await (await api("/api/contributions")).json();
  check(
    assets.source === "supabase" && assets.data.every((a) => !("deedNumber" in a)),
    "public assets omit deed numbers",
  );
  check(
    offers.source === "supabase" &&
      offers.data.every((c) => !c.isExample || (!c.publicLicenseNumber && !c.publicOfferingUrl)),
    "examples omit licence and offering link",
  );
  const individual = await makeAccount("individual");
  const business = await makeAccount("business");
  const admin = await makeAccount("admin");
  const asset = {
    ...sample,
    assetType: "أرض",
    usageType: "سكني",
    areaSqm: "١٬٢٠٠",
    kind: "asset",
    title: `أصل إدارة ${tag}`,
    images: [],
    status: "draft",
  };
  const contribution = {
    ...sample,
    kind: "contribution",
    stage: "تحت الدراسة",
    capitalSar: "٢٥٠٠٠٠",
    durationMonths: "٢٤",
    title: `مساهمة إدارة ${tag}`,
    images: [],
    status: "draft",
  };
  const listing = "/api/dashboard/listing";
  await api(listing, { json: asset, status: 401 });
  await api(listing, { user: individual, json: asset, status: 403 });
  await api(listing, {
    user: admin,
    json: { ...contribution, durationMonths: "0.1" },
    status: 400,
  });
  await api(listing, {
    user: admin,
    json: { ...contribution, offeringUrl: "http://example.com" },
    status: 400,
  });
  check(true, "listing access and numeric / link validation");
  for (const record of [asset, contribution]) {
    const isAsset = record.kind === "asset";
    const created = await (await api(listing, { user: admin, json: record })).json();
    assert(created.id && created.slug);
    const path = isAsset ? "assets" : "contributions";
    await api(`/api/${path}/${encodeURIComponent(created.slug)}`, { status: 404 });
    const form = fields({ scope: "admin", entityType: "listing_image", entityId: created.id });
    form.set("file", new Blob([png], { type: "image/png" }), "cover.png");
    const doc = await (await api("/api/dashboard/document", { user: admin, form })).json();
    assert(doc.id);
    const cover = `/api/media/${doc.id}`;
    const edited = { ...record, id: created.id, title: `تعديل ${record.title}`, images: [cover] };
    await api(listing, { user: admin, json: edited });
    const row = await query(
      db
        .from(isAsset ? tables[0] : tables[1])
        .select("*")
        .eq("id", created.id)
        .single(),
    );
    check(
      row.status === "draft" &&
        row.title_ar === edited.title &&
        row.image_url === cover &&
        (isAsset
          ? Number(row.area_sqm) === 1200
          : row.duration_months === 24 && Number(row.capital_sar) === 250000),
      `admin ${record.kind} draft create, edit, localized numbers and image persistence`,
    );
    await api(cover, { status: 404 });
    await api(cover, { user: individual, status: 404 });
    const file = await api(cover, { user: admin });
    check(
      Buffer.from(await file.arrayBuffer()).equals(png),
      `${record.kind} draft image private and readable by admin`,
    );
    await api(listing, { user: admin, json: { ...edited, images: [], status: "archived" } });
    const archived = await query(
      db
        .from(isAsset ? tables[0] : tables[1])
        .select("status, image_url")
        .eq("id", created.id)
        .single(),
    );
    check(
      archived.status === "archived" && archived.image_url !== cover,
      `${record.kind} archive and image removal`,
    );
  }

  const req = {
    kind: "asset",
    scope: "individual",
    mode: "draft",
    title: `أصل شخصي ${tag}`,
    areaSqm: 800,
    payload: { deedNumber: "112233" },
  };
  const saved = await (await api("/api/dashboard/request", { user: individual, json: req })).json();
  const own = await query(
    db.from(tables[0]).select("owner_user_id, deed_number, status").eq("id", saved.id).single(),
  );
  check(
    own.status === "draft" && own.owner_user_id === individual.id && own.deed_number === "112233",
    "individual dashboard keeps deed on own draft",
  );
  const biz = {
    kind: "contribution",
    scope: "business",
    mode: "draft",
    title: `مساهمة منشأة ${tag}`,
    amount: 1250000,
  };
  const result = await (await api("/api/dashboard/request", { user: business, json: biz })).json();
  const row = await query(
    db.from(tables[1]).select("organization_id, status").eq("id", result.id).single(),
  );
  check(
    row.status === "draft" && row.organization_id === business.organization,
    "business contribution belongs to organization",
  );
  const review = { entityType: "contribution", entityId: result.id, decision: "needs_changes" };
  await api("/api/dashboard/review", { user: individual, json: review, status: 403 });
  await api("/api/dashboard/review", { user: admin, json: review });
  const reviewed = await query(db.from(tables[1]).select("status").eq("id", result.id).single());
  check(reviewed.status === "needs_changes", "admin returns contribution privately for changes");
  const contact = {
    fullName: "اختبار مؤقت",
    mobile: "0500000000",
    email: `private-${tag}@example.com`,
  };
  const anonAsset = fields({
    ...sample,
    ...contact,
    assetName: `زائر ${tag}`,
    area: "٣٥٠",
    assetType: "سكني",
    deedNumber: "123",
    deedDate: "2025-01-01",
    ownerUserId: individual.id,
  });
  const visitor = await (await api("/api/assets", { form: anonAsset, status: 201 })).json();
  const guest = await query(
    db
      .from(tables[0])
      .select("owner_user_id, organization_id, status")
      .eq("id", visitor.id)
      .single(),
  );
  check(
    guest.status === "draft" && !guest.owner_user_id && !guest.organization_id,
    "guest asset stays ownerless",
  );
  const study = fields({
    ...sample,
    ...contact,
    area: "١٢٣",
    assetType: "أرض",
    requestTitle: `دراسة ${tag}`,
    serviceType: "دراسة جدوى",
  });
  study.append("files", new Blob([png], { type: "image/png" }), "plan.png");
  const service = await (
    await api("/api/request-study", { user: individual, form: study, status: 201 })
  ).json();
  const request = await query(
    db.from(tables[2]).select("requester_user_id, status").eq("id", service.id).single(),
  );
  const document = await query(
    db.from("documents").select("id, owner_user_id").eq("entity_id", service.id).single(),
  );
  check(
    request.status === "draft" &&
      request.requester_user_id === individual.id &&
      document.owner_user_id === individual.id,
    "study request and attachment belong to authenticated owner",
  );
  const url = `/api/dashboard/document/file?id=${document.id}`;
  await api(url, { status: 401 });
  await api(url, { user: business, status: 403 });
  const privateFile = await api(url, { user: individual, status: 302 });
  const download = await fetch(privateFile.headers.get("location"));
  check(
    download.ok && Buffer.from(await download.arrayBuffer()).equals(png),
    "signed file opens for owner only",
  );
} finally {
  await cleanup();
}
console.log(passed, "checks passed");
