import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
// Signs in as throwaway individual / business / admin users and loads every
// dashboard navigation path, failing on 404s, crashes or redirects away.
//   BASE_URL=http://localhost:3100 node scripts/check-dashboard-pages.mjs
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
const BASE = process.env.BASE_URL || "http://localhost:3100";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const src = readFileSync("lib/data/dashboard.ts", "utf8");
function nav(role) {
  const start = src.indexOf(`const ${role}Nav`);
  const ends = ["individual", "business", "admin"].map((n) => src.indexOf(`const ${n}Nav`, start + 1)).filter((i) => i > start).sort((a, b) => a - b);
  const end = ends[0] ?? src.indexOf("const individualSummary", start);
  return [...new Set([...src.slice(start, end).matchAll(/path:\s*"([^"]*)"/g)].map((m) => m[1]))];
}
const password = "Mahabah-Pages-2026x";
const createdIds = [];

async function makeUser(role) {
  const email = `mahabah.e2e.${role}.${Date.now()}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { account_role: role } });
  if (error) throw error;
  const id = data.user.id;
  createdIds.push(id);
  const { error: profileError } = await admin.from("profiles").upsert({ id, role, full_name: `اختبار ${role}`, email, verification_status: "approved", profile_completion: 100 });
  if (profileError) throw profileError;
  if (role === "business") {
    const { data: org, error: orgError } = await admin.from("organizations").insert({ owner_user_id: id, name_ar: "منشأة اختبار الصفحات", status: "approved", verification_status: "approved" }).select("id").single();
    if (orgError) throw orgError;
    await admin.from("organization_members").insert({ organization_id: org.id, user_id: id, member_role: "owner" });
  }
  const login = await globalThis.fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  if (login.status !== 200) throw new Error(`login failed for ${role}: ${login.status}`);
  return login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}

// The local dev server restarts itself under memory pressure; wait and retry
// instead of reporting a dropped connection as a broken page.
async function fetchWithRetry(url, init, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      return await globalThis.fetch(url, init);
    } catch (error) {
      if (i >= attempts) throw error;
      await new Promise((resolve) => globalThis.setTimeout(resolve, 5000 * i));
    }
  }
}

let failures = 0;
let checked = 0;
try {
  for (const role of ["individual", "business", "admin"]) {
    const cookie = await makeUser(role);
    for (const p of ["", ...nav(role)]) {
      const path = `/dashboard/${role}${p ? `/${p}` : ""}`;
      const r = await fetchWithRetry(`${BASE}${path}`, { headers: { cookie }, redirect: "manual" });
      await r.text();
      // Next.js embeds its not-found boundary markup in every page payload, so
      // rely on the HTTP status (notFound() renders with 404, crashes with 500).
      const notFound = r.status === 404;
      const crashed = r.status >= 500;
      const ok = r.status === 200 && !notFound && !crashed;
      checked++;
      if (!ok) failures++;
      if (!ok || process.argv.includes("-v")) console.log(`${ok ? "OK  " : "FAIL"} ${r.status} ${path}${notFound ? " [not-found]" : ""}${crashed ? " [crash]" : ""}${r.headers.get("location") ? ` -> ${r.headers.get("location")}` : ""}`);
    }
  }
} catch (error) {
  failures++;
  console.log(`ERROR ${error instanceof Error ? error.message : error}`);
} finally {
  for (const id of createdIds) {
    await admin.from("audit_logs").delete().eq("actor_user_id", id);
    await admin.from("organizations").delete().eq("owner_user_id", id);
    await admin.auth.admin.deleteUser(id);
  }
  console.log(`${checked - failures}/${checked} dashboard pages OK`);
  process.exit(failures ? 1 : 0);
}
