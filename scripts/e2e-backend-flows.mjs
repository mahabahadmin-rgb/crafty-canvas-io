import { createClient } from "@supabase/supabase-js";
// End-to-end check of the request, upload and admin review flows against a
// running site. Creates throwaway users and records tagged with a unique stamp,
// then deletes everything it created and compares table row counts.
//   BASE_URL=https://mahabah.sa node --env-file=.env.local scripts/e2e-backend-flows.mjs
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
const BASE = process.env.BASE_URL || "http://localhost:3107";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const STAMP = `E2E${Date.now()}`;
const PASSWORD = "Mahabah-Flows-2026x";
const BUCKET = "mahabah-documents";

let passed = 0;
const failed = [];
function check(name, ok, detail = "") {
  if (ok) { passed += 1; console.log(`PASS  ${name}`); }
  else { failed.push(name); console.log(`FAIL  ${name}  ${detail}`); }
}

const created = { users: [], orgs: [], assets: [], contributions: [], serviceRequests: [], verifications: [], documents: [], storage: [], tickets: [], conversations: [], content: [], newsletter: [] };
const TABLES = ["profiles", "organizations", "real_estate_assets", "real_estate_contributions", "service_requests", "verification_requests", "documents", "support_tickets", "support_ticket_messages", "conversations", "messages", "content_items", "newsletter_subscribers", "notifications", "audit_logs", "invoices", "payments", "asset_interests", "contribution_interests"];

async function counts() {
  const out = {};
  for (const t of TABLES) {
    const { count } = await db.from(t).select("*", { count: "exact", head: true });
    out[t] = count;
  }
  return out;
}

const pdf = () => new Blob([`%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n% ${STAMP}\n%%EOF\n`], { type: "application/pdf" });
const png = () => new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64")], { type: "image/png" });

async function call(path, { method = "GET", cookie, json, form } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  let body;
  if (json) { headers["content-type"] = "application/json"; body = JSON.stringify(json); }
  if (form) body = form;
  let res;
  // A local dev server can restart itself mid-run; retry page loads (GET only,
  // so nothing is submitted twice) when the connection drops.
  for (let attempt = 1; ; attempt++) {
    try {
      res = await fetch(`${BASE}${path}`, { method, headers, body, redirect: "manual" });
      break;
    } catch (error) {
      if (method !== "GET" || attempt >= 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 5000 * attempt));
    }
  }
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* html */ }
  return { status: res.status, data, text };
}

function formOf(fields, files = []) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, String(v));
  for (const [blob, name] of files) f.append("files", blob, name);
  return f;
}

async function makeUser(role) {
  const email = `mahabah.e2e.${role}.${STAMP.toLowerCase()}@example.com`;
  const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { account_role: role } });
  if (error) throw error;
  const id = data.user.id;
  created.users.push(id);
  const { error: profileError } = await db.from("profiles").upsert({ id, role, full_name: `اختبار ${role} ${STAMP}`, email, phone: "+966500000000", verification_status: role === "individual" ? "draft" : "approved", profile_completion: 100 });
  if (profileError) throw profileError;
  if (role === "business") {
    const { data: org } = await db.from("organizations").insert({ owner_user_id: id, name_ar: `منشأة ${STAMP}`, status: "approved", verification_status: "approved" }).select("id").single();
    created.orgs.push(org.id);
    await db.from("organization_members").insert({ organization_id: org.id, user_id: id, member_role: "owner" });
  }
  const login = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: PASSWORD }) });
  if (login.status !== 200) throw new Error(`login failed for ${role}: ${login.status}`);
  return { id, email, cookie: login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}

async function docsFor(entityId) {
  const { data } = await db.from("documents").select("id, bucket, storage_path, entity_type, file_name").eq("entity_id", entityId);
  for (const d of data ?? []) { created.documents.push(d.id); created.storage.push(d.storage_path); }
  return data ?? [];
}
async function storageHas(path) {
  const { data, error } = await db.storage.from(BUCKET).download(path);
  return !error && data && data.size > 0;
}
async function publicStatus(path) {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  return res.status;
}

const before = await counts();
console.log(`stamp ${STAMP}  base ${BASE}\n`);

try {
  const individual = await makeUser("individual");
  const business = await makeUser("business");
  const admin = await makeUser("admin");

  // ---------- 1. Public forms (no account) ----------
  console.log("-- public forms");
  let r = await call("/api/contributions", { method: "POST", form: formOf({ fullName: "زائر اختبار", mobile: "0500000000", email: "visitor@example.com", title: `مساهمة عامة ${STAMP}`, city: "الرياض", contributionType: "سكني", capitalSar: "١٠٠٠٠٠٠", durationMonths: "24", description: "وصف مساهمة اختبارية كافٍ للتحقق" }, [[pdf(), "license.pdf"], [png(), "photo.png"]]) });
  check("public contribution request with 2 files saved", r.status === 201 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const pubContribution = r.data?.id; if (pubContribution) created.contributions.push(pubContribution);
  if (pubContribution) {
    const docs = await docsFor(pubContribution);
    check("public contribution files stored (2 docs)", docs.length === 2, `got ${docs.length}`);
    check("public contribution file exists in storage", docs[0] ? await storageHas(docs[0].storage_path) : false);
    const { data: row } = await db.from("real_estate_contributions").select("status, capital_sar, slug").eq("id", pubContribution).single();
    check("public contribution status = submitted, Arabic digits parsed", row?.status === "submitted" && Number(row?.capital_sar) === 1000000, JSON.stringify(row));
  }

  r = await call("/api/submit-asset", { method: "POST", form: formOf({ fullName: "زائر اختبار", mobile: "0500000000", email: "visitor@example.com", assetName: `أصل عام ${STAMP}`, city: "جدة", assetType: "أرض تجارية", area: "1200", deedNumber: "123456", deedDate: "2025-01-01", description: "أصل اختباري" }, [[pdf(), "deed.pdf"]]) });
  check("public asset submission with deed saved", r.status === 201 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const pubAsset = r.data?.id; if (pubAsset) created.assets.push(pubAsset);
  if (pubAsset) check("public asset deed stored", (await docsFor(pubAsset)).length === 1);

  r = await call("/api/submit-asset", { method: "POST", form: formOf({ assetType: "أرض", area: "100", deedNumber: "1", deedDate: "2025-01-01" }) });
  check("anonymous asset without contact rejected (400)", r.status === 400, `${r.status}`);

  r = await call("/api/request-study", { method: "POST", form: formOf({ fullName: `طالب دراسة ${STAMP}`, mobile: "0500000000", email: "visitor@example.com", city: "الدمام", assetType: "أرض", area: "900", serviceType: "دراسة جدوى", description: "نحتاج دراسة جدوى لأرض اختبارية" }, [[pdf(), "plan.pdf"]]) });
  check("public study request with file saved", r.status === 201 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  if (r.data?.id) { created.serviceRequests.push(r.data.id); await docsFor(r.data.id); }

  r = await call("/api/contributions", { method: "POST", form: formOf({ title: "x" }) });
  check("incomplete contribution rejected (400)", r.status === 400);
  r = await call("/api/contributions", { method: "POST", form: formOf({ title: `ملف خطر ${STAMP}`, city: "الرياض", contributionType: "سكني", capitalSar: "1000", durationMonths: "12", description: "وصف كافٍ للاختبار هنا" }, [[new Blob(["MZ"], { type: "application/x-msdownload" }), "virus.exe"]]) });
  check(".exe upload rejected (400)", r.status === 400, `${r.status}`);
  r = await call("/api/contributions", { method: "POST", form: formOf({ title: `ملف كبير ${STAMP}`, city: "الرياض", contributionType: "سكني", capitalSar: "1000", durationMonths: "12", description: "وصف كافٍ للاختبار هنا" }, [[new Blob([Buffer.alloc(11 * 1024 * 1024)], { type: "application/pdf" }), "big.pdf"]]) });
  check("11MB upload rejected", r.status === 400 || r.status === 413, `${r.status}`);

  r = await call("/api/contact", { method: "POST", form: formOf({ fullName: "زائر اختبار", mobile: "0500000000", email: `contact.${STAMP.toLowerCase()}@example.com`, description: `رسالة تواصل ${STAMP}` }) });
  check("contact form saved", r.status === 201 || r.status === 200, `${r.status} ${r.text.slice(0, 150)}`);
  if (r.data?.id) created.tickets.push(r.data.id);
  const nlEmail = `news.${STAMP.toLowerCase()}@example.com`;
  r = await call("/api/newsletter", { method: "POST", form: formOf({ email: nlEmail }), json: undefined });
  if (r.status === 400) r = await call("/api/newsletter", { method: "POST", json: { email: nlEmail } });
  check("newsletter signup saved", r.status === 201 || r.status === 200, `${r.status} ${r.text.slice(0, 150)}`);
  created.newsletter.push(nlEmail);

  const pubSlug = pubContribution ? (await db.from("real_estate_contributions").select("slug").eq("id", pubContribution).single()).data?.slug : null;
  if (pubSlug) check("unapproved contribution hidden from public page", (await publicStatus(`/contributions/${encodeURIComponent(pubSlug)}`)) === 404);

  // ---------- 2. Dashboard requests ----------
  console.log("-- dashboard requests");
  r = await call("/api/dashboard/request", { method: "POST", json: { kind: "contribution", scope: "business", title: `مساهمة منشأة ${STAMP}`, description: "مساهمة من لوحة الأعمال للاختبار", city: "الرياض", amount: 5000000, payload: { licenseNumber: "LIC-1", offeringUrl: "https://example.com/offer" } } });
  check("anonymous dashboard request blocked (401)", r.status === 401, `${r.status}`);

  r = await call("/api/dashboard/request", { method: "POST", cookie: business.cookie, json: { kind: "contribution", scope: "business", title: `مساهمة منشأة ${STAMP}`, description: "مساهمة من لوحة الأعمال للاختبار", city: "الرياض", amount: 5000000, payload: { licenseNumber: "LIC-1", offeringUrl: "https://example.com/offer" } } });
  check("business submits contribution", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const bizContribution = r.data?.id; if (bizContribution) created.contributions.push(bizContribution);

  const upload = (cookie, scope, entityType, entityId, blob, name) => {
    const f = new FormData();
    f.append("file", blob, name); f.append("scope", scope); f.append("entityType", entityType);
    if (entityId) f.append("entityId", entityId);
    f.append("label", `مستند ${STAMP}`);
    return call("/api/dashboard/document", { method: "POST", cookie, form: f });
  };
  r = await upload(business.cookie, "business", "contribution_license", bizContribution, pdf(), "license.pdf");
  check("business uploads license to its contribution", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  if (r.data?.id) { created.documents.push(r.data.id); created.storage.push(r.data.storagePath); check("uploaded license exists in storage", await storageHas(r.data.storagePath)); }

  r = await upload(individual.cookie, "individual", "contribution_license", bizContribution, pdf(), "hack.pdf");
  check("individual cannot attach file to business contribution (403)", r.status === 403, `${r.status}`);
  r = await upload(individual.cookie, "business", "contribution_license", bizContribution, pdf(), "hack.pdf");
  check("individual cannot use business scope (403)", r.status === 403, `${r.status}`);

  r = await call("/api/dashboard/request", { method: "POST", cookie: individual.cookie, json: { kind: "contribution", scope: "individual", title: `مساهمة فرد ${STAMP}`, description: "محاولة فرد", city: "الرياض", amount: 1000, payload: { licenseNumber: "L", offeringUrl: "https://example.com" } } });
  check("individual cannot list a contribution (403)", r.status === 403, `${r.status}`);

  r = await call("/api/dashboard/request", { method: "POST", cookie: individual.cookie, json: { kind: "asset", scope: "individual", title: `أصل فرد ${STAMP}`, description: "أصل من لوحة الأفراد", city: "الرياض", areaSqm: 750, assetType: "فيلا", payload: { deedNumber: "998877" } } });
  check("individual submits asset", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const indAsset = r.data?.id; if (indAsset) created.assets.push(indAsset);
  r = await upload(individual.cookie, "individual", "asset_deed", indAsset, png(), "deed.png");
  check("individual uploads deed to own asset", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  if (r.data?.id) { created.documents.push(r.data.id); created.storage.push(r.data.storagePath); }

  r = await call("/api/dashboard/request", { method: "POST", cookie: individual.cookie, json: { kind: "asset", scope: "individual", mode: "draft", title: `مسودة ${STAMP}` } });
  check("individual saves asset draft", r.status === 200 && r.data?.status === "draft", `${r.status}`);
  if (r.data?.id) created.assets.push(r.data.id);

  r = await call("/api/dashboard/request", { method: "POST", cookie: individual.cookie, json: { kind: "service_request", scope: "individual", title: `طلب خدمة ${STAMP}`, description: "طلب تقييم عقاري", city: "الرياض", payload: { serviceType: "تقييم عقاري", mobile: "0500000000", email: individual.email } } });
  check("individual submits service request", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const indService = r.data?.id; if (indService) created.serviceRequests.push(indService);

  r = await call("/api/dashboard/verification", { method: "POST", cookie: individual.cookie, json: { scope: "individual", displayName: `موثق ${STAMP}`, payload: { identityType: "national_id", identityNumber: "1000000000", acceptedTerms: true, formReference: `VR-${STAMP}` } } });
  check("individual submits identity verification", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const indVerification = r.data?.id; if (indVerification) created.verifications.push(indVerification);

  // ---------- 3. Admin review ----------
  console.log("-- admin review");
  r = await call("/api/dashboard/review", { method: "POST", cookie: business.cookie, json: { entityType: "contribution", entityId: bizContribution, decision: "approved" } });
  check("non-admin cannot approve (403)", r.status === 403, `${r.status}`);

  const queue = await call("/dashboard/admin/review-center/contributions", { cookie: admin.cookie });
  check("admin review queue lists business contribution", queue.status === 200 && queue.text.includes(`مساهمة منشأة ${STAMP}`), `${queue.status}`);
  const detail = await call(`/dashboard/admin/review-center/contributions/details?id=${bizContribution}`, { cookie: admin.cookie });
  check("admin detail page shows uploaded license", detail.status === 200 && detail.text.includes("license.pdf"), `${detail.status}`);
  const pubDetail = await call(`/dashboard/admin/review-center/contributions/details?id=${pubContribution}`, { cookie: admin.cookie });
  check("admin detail page shows files from the PUBLIC form", pubDetail.status === 200 && pubDetail.text.includes("license.pdf"), "files saved with entity_type contribution_submission are not in the page's document list");
  const fileLink = detail.text.match(/href="(\/api\/dashboard\/document\/file\?id=[0-9a-f-]{36})"/);
  check("admin detail page links each file", Boolean(fileLink), "no file link on the review page");
  if (fileLink) {
    const fileUrl = fileLink[1];
    const open = await fetch(`${BASE}${fileUrl}`, { headers: { cookie: admin.cookie }, redirect: "manual" });
    const target = open.headers.get("location");
    const body = target ? await (await fetch(target)).text() : "";
    check("admin opens the uploaded file (signed link returns the PDF)", open.status === 302 && body.includes(STAMP), `${open.status}`);
    check("business owner opens own file", (await fetch(`${BASE}${fileUrl}`, { headers: { cookie: business.cookie }, redirect: "manual" })).status === 302);
    check("other user cannot open the file (403)", (await fetch(`${BASE}${fileUrl}`, { headers: { cookie: individual.cookie }, redirect: "manual" })).status === 403);
    check("anonymous cannot open the file (401)", (await fetch(`${BASE}${fileUrl}`, { redirect: "manual" })).status === 401);
  }

  r = await call("/api/dashboard/review", { method: "POST", cookie: admin.cookie, json: { entityType: "contribution", entityId: bizContribution, decision: "approved", note: "معتمد" } });
  check("admin approves business contribution", r.status === 200 && r.data?.status === "approved", `${r.status} ${r.text.slice(0, 200)}`);
  const bizSlug = (await db.from("real_estate_contributions").select("slug").eq("id", bizContribution).single()).data?.slug;
  check("approved contribution page is public (200)", (await publicStatus(`/contributions/${encodeURIComponent(bizSlug)}`)) === 200);
  const listing = await call("/api/contributions");
  check("approved contribution in public listing API", Array.isArray(listing.data?.data) && listing.data.data.some((c) => c.slug === bizSlug));
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  check("approved contribution in sitemap", sitemap.includes(encodeURIComponent(bizSlug)));
  const { data: bizNotes } = await db.from("notifications").select("title_ar").eq("organization_id", created.orgs[0]).eq("title_ar", "تم اعتماد الطلب");
  check("business notified of approval", (bizNotes ?? []).length > 0);

  r = await call("/api/dashboard/review", { method: "POST", cookie: admin.cookie, json: { entityType: "contribution", entityId: pubContribution, decision: "rejected", note: "مرفوض" } });
  check("admin rejects public contribution", r.status === 200 && r.data?.status === "rejected", `${r.status}`);
  if (pubSlug) check("rejected contribution stays hidden (404)", (await publicStatus(`/contributions/${encodeURIComponent(pubSlug)}`)) === 404);

  r = await call("/api/dashboard/review", { method: "POST", cookie: admin.cookie, json: { entityType: "asset", entityId: pubAsset, decision: "approved" } });
  check("admin approves public asset", r.status === 200, `${r.status}`);
  const assetSlug = (await db.from("real_estate_assets").select("slug").eq("id", pubAsset).single()).data?.slug;
  check("approved asset page is public (200)", (await publicStatus(`/assets/${encodeURIComponent(assetSlug)}`)) === 200);

  r = await call("/api/dashboard/review", { method: "POST", cookie: admin.cookie, json: { entityType: "asset", entityId: indAsset, decision: "needs_changes", note: "أرفق صك أوضح" } });
  check("admin requests changes on individual asset", r.status === 200 && r.data?.status === "needs_changes", `${r.status}`);
  const { data: indNotes } = await db.from("notifications").select("title_ar").eq("user_id", individual.id).eq("title_ar", "مطلوب تعديل البيانات");
  check("individual notified to fix data", (indNotes ?? []).length > 0);

  r = await call("/api/dashboard/review", { method: "POST", cookie: admin.cookie, json: { entityType: "service_request", entityId: indService, decision: "approved" } });
  const { data: svc } = await db.from("service_requests").select("status").eq("id", indService).single();
  check("admin approves service request -> in_progress", r.status === 200 && svc?.status === "in_progress", `${r.status} ${svc?.status}`);

  r = await call("/api/dashboard/review", { method: "POST", cookie: admin.cookie, json: { entityType: "verification_request", entityId: indVerification, decision: "approved" } });
  const { data: prof } = await db.from("profiles").select("verification_status").eq("id", individual.id).single();
  check("admin approves verification -> profile verified", r.status === 200 && prof?.verification_status === "approved", `${r.status} ${prof?.verification_status}`);

  r = await call("/api/dashboard/interest", { method: "POST", cookie: individual.cookie, json: { entityType: "contribution", entityId: bizContribution, interested: true } });
  check("individual marks interest in approved contribution", r.status === 200 && r.data?.interested === true, `${r.status} ${r.text.slice(0, 150)}`);

  r = await upload(admin.cookie, "admin", "contribution_review_decision", bizContribution, pdf(), "decision.pdf");
  check("admin uploads review document", r.status === 200 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  if (r.data?.id) { created.documents.push(r.data.id); created.storage.push(r.data.storagePath); }

  // ---------- 4. Admin content ----------
  console.log("-- admin content");
  const articleSlug = `e2e-article-${STAMP.toLowerCase()}`;
  r = await call("/api/dashboard/admin-management", { method: "POST", cookie: individual.cookie, json: { action: "content_save", status: "published", payload: { title: `مقال ${STAMP}`, kind: "article", slug: articleSlug, body: "نص" } } });
  check("non-admin cannot publish content (403)", r.status === 403, `${r.status}`);
  r = await call("/api/dashboard/admin-management", { method: "POST", cookie: admin.cookie, json: { action: "content_save", status: "published", payload: { title: `مقال معرفي ${STAMP}`, kind: "article", slug: articleSlug, category: "دليل المستثمر", excerpt: "ملخص اختبار", body: "نص مقال اختباري منشور من لوحة الإدارة." } } });
  check("admin publishes article", r.status === 200 && r.data?.persisted !== false, `${r.status} ${r.text.slice(0, 200)}`);
  const { data: art } = await db.from("content_items").select("id").eq("slug", articleSlug).maybeSingle();
  if (art?.id) created.content.push(art.id);
  check("published article page is public (200)", (await publicStatus(`/blog/${articleSlug}`)) === 200);
  const blogList = await call("/blog");
  check("published article listed on /blog", blogList.text.includes(`مقال معرفي ${STAMP}`));

  // ---------- 5. Support + messages ----------
  console.log("-- support & messages");
  r = await call("/api/dashboard/support", { method: "POST", cookie: individual.cookie, json: { scope: "individual", category: "technical", title: `تذكرة ${STAMP}`, description: "مشكلة اختبارية في رفع الملفات" } });
  check("individual opens support ticket", r.status === 201 && r.data?.id, `${r.status} ${r.text.slice(0, 200)}`);
  const ticket = r.data?.id; if (ticket) created.tickets.push(ticket);
  const adminTickets = await call("/api/dashboard/admin-support", { cookie: admin.cookie });
  check("admin sees the ticket", JSON.stringify(adminTickets.data ?? {}).includes(`تذكرة ${STAMP}`), `${adminTickets.status}`);
  r = await call("/api/dashboard/admin-support", { method: "PATCH", cookie: admin.cookie, json: { ticketId: ticket, status: "in_progress", message: `رد الدعم ${STAMP}` } });
  check("admin replies to ticket", r.status === 200, `${r.status} ${r.text.slice(0, 200)}`);
  const userTicket = await call(`/api/dashboard/support?scope=individual&ticketId=${ticket}`, { cookie: individual.cookie });
  check("user sees admin reply", JSON.stringify(userTicket.data ?? {}).includes(`رد الدعم ${STAMP}`), `${userTicket.status}`);
  const otherTicket = await call(`/api/dashboard/support?scope=business&ticketId=${ticket}`, { cookie: business.cookie });
  check("another user cannot read the ticket", !JSON.stringify(otherTicket.data ?? {}).includes(`تذكرة ${STAMP}`));

  r = await call("/api/dashboard/messages", { method: "POST", cookie: individual.cookie, json: { scope: "individual", createNew: true, subject: `استفسار ${STAMP}`, body: `رسالة من المستخدم ${STAMP}` } });
  check("individual sends message", r.status === 200, `${r.status} ${r.text.slice(0, 200)}`);
  const conv = r.data?.conversationId; if (conv) created.conversations.push(conv);
  const adminConvs = await call(`/api/dashboard/admin-messages?conversationId=${conv}`, { cookie: admin.cookie });
  check("admin sees the message", JSON.stringify(adminConvs.data ?? {}).includes(`رسالة من المستخدم ${STAMP}`), `${adminConvs.status}`);
  r = await call("/api/dashboard/admin-messages", { method: "POST", cookie: admin.cookie, json: { conversationId: conv, body: `رد الإدارة ${STAMP}` } });
  check("admin replies to message", r.status === 200, `${r.status} ${r.text.slice(0, 200)}`);
  const userMsgs = await call(`/api/dashboard/messages?scope=individual&conversationId=${conv}`, { cookie: individual.cookie });
  check("user sees admin reply", JSON.stringify(userMsgs.data ?? {}).includes(`رد الإدارة ${STAMP}`), `${userMsgs.status}`);
} catch (error) {
  failed.push(`crash: ${error.message}`);
  console.log("CRASH", error);
} finally {
  // ---------- cleanup ----------
  const ids = [...created.assets, ...created.contributions, ...created.serviceRequests, ...created.verifications, ...created.documents, ...created.tickets, ...created.conversations, ...created.content];
  const { data: stampDocs } = await db.from("documents").select("id, storage_path").in("entity_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  for (const d of stampDocs ?? []) { created.documents.push(d.id); created.storage.push(d.storage_path); }
  const storagePaths = [...new Set(created.storage.filter(Boolean))];
  if (storagePaths.length) await db.storage.from(BUCKET).remove(storagePaths);
  const del = async (table, col, values) => { if (values.length) { const { error } = await db.from(table).delete().in(col, values); if (error) console.log(`cleanup ${table}: ${error.message}`); } };
  const { data: invs } = await db.from("invoices").select("id").or(`user_id.in.(${created.users.join(",")}),organization_id.in.(${created.orgs.join(",") || "00000000-0000-0000-0000-000000000000"})`);
  const invIds = (invs ?? []).map((i) => i.id);
  await del("payments", "invoice_id", invIds);
  await del("invoices", "id", invIds);
  await del("documents", "id", [...new Set(created.documents)]);
  await del("asset_interests", "user_id", created.users);
  await del("contribution_interests", "user_id", created.users);
  await del("support_ticket_messages", "ticket_id", created.tickets);
  await del("support_tickets", "id", created.tickets);
  await del("messages", "conversation_id", created.conversations);
  await del("conversation_participants", "conversation_id", created.conversations);
  await del("conversations", "id", created.conversations);
  await del("verification_requests", "id", created.verifications);
  await del("service_requests", "id", created.serviceRequests);
  await del("real_estate_assets", "id", created.assets);
  await del("real_estate_contributions", "id", created.contributions);
  await del("content_items", "id", created.content);
  await del("newsletter_subscribers", "email", created.newsletter);
  // Contact form ticket (anonymous): find by its unique email in metadata.
  const { data: contactTickets } = await db.from("support_tickets").select("id, metadata").gte("created_at", new Date(Date.now() - 3600e3).toISOString());
  const contactIds = (contactTickets ?? []).filter((t) => JSON.stringify(t.metadata).includes(STAMP.toLowerCase())).map((t) => t.id);
  await del("support_ticket_messages", "ticket_id", contactIds);
  await del("support_tickets", "id", contactIds);
  // Notifications and audit rows produced by the test (incl. ones sent to real admins).
  const { data: notes } = await db.from("notifications").select("id, title_ar, body_ar, metadata, user_id").gte("created_at", new Date(Date.now() - 3600e3).toISOString());
  const allIds = new Set([...ids, ...created.users, ...created.orgs, ...contactIds, ...created.documents]);
  const noteIds = (notes ?? []).filter((n) => created.users.includes(n.user_id) || `${n.title_ar} ${n.body_ar} ${JSON.stringify(n.metadata)}`.includes(STAMP) || [...allIds].some((id) => JSON.stringify(n.metadata ?? {}).includes(id)) || `${n.body_ar}`.includes(STAMP.toLowerCase())).map((n) => n.id);
  await del("notifications", "id", noteIds);
  const { data: audits } = await db.from("audit_logs").select("id, entity_id, actor_user_id, metadata").gte("created_at", new Date(Date.now() - 3600e3).toISOString());
  const auditIds = (audits ?? []).filter((a) => allIds.has(a.entity_id) || created.users.includes(a.actor_user_id) || JSON.stringify(a.metadata ?? {}).includes(STAMP) || JSON.stringify(a.metadata ?? {}).includes(STAMP.toLowerCase())).map((a) => a.id);
  await del("audit_logs", "id", auditIds);
  await del("organization_members", "organization_id", created.orgs);
  await del("organizations", "id", created.orgs);
  for (const id of created.users) await db.auth.admin.deleteUser(id);

  const after = await counts();
  const drift = TABLES.filter((t) => before[t] !== after[t]).map((t) => `${t} ${before[t]}→${after[t]}`);
  check("cleanup left the database exactly as before", drift.length === 0, drift.join(", "));
  console.log(`\n${passed}/${passed + failed.length} passed`);
  if (failed.length) { console.log("Failed:\n - " + failed.join("\n - ")); process.exitCode = 1; }
}
