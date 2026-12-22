#!/usr/bin/env node
// End-to-end verification of auth, session and access rules against a running
// server and the real Supabase project. Creates throwaway users and removes
// them at the end.
//
//   BASE_URL=http://localhost:3100            server with email verification off
//   VERIFY_BASE_URL=http://localhost:3101     (optional) server started with
//                                              MAHABAH_EMAIL_VERIFICATION=required
//   NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY must be set.
//   E2E_EMAIL=you@yourdomain.com              (optional) real inbox; test users
//                                              become you+tag@yourdomain.com. Use it
//                                              when the server sends real email, so
//                                              nothing bounces off example.com.
//   BASE_URL may also point at a server that requires verification: the
//   script then confirms the account with an admin-generated code.
//
//   node scripts/verify-auth-flows.mjs

import { createClient } from "@supabase/supabase-js";

const BASE_URL = process.env.BASE_URL || "http://localhost:3100";
const VERIFY_BASE_URL = process.env.VERIFY_BASE_URL || "";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  process.exit(2);
}
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const results = [];
const createdEmails = new Set();
const stamp = Date.now();
const PASSWORD = "Mahabah-Test-2026a";
const NEW_PASSWORD = "Mahabah-Reset-2026b";

function testEmail(tag) {
  const base = process.env.E2E_EMAIL;
  if (!base) return `mahabah.e2e.${tag}.${stamp}@example.com`;
  const [local, domain] = base.split("@");
  return `${local}+mahabah-e2e-${tag}-${stamp}@${domain}`;
}

function check(label, ok, detail = "") {
  results.push({ label, ok: Boolean(ok), detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
}

class Jar {
  constructor() { this.cookies = new Map(); }
  header() { return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "); }
  absorb(response) {
    for (const line of response.headers.getSetCookie?.() ?? []) {
      const [pair, ...attrs] = line.split(";");
      const index = pair.indexOf("=");
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      const expired = attrs.some((a) => /max-age=0/i.test(a) || /expires=thu, 01 jan 1970/i.test(a)) || value === "";
      if (expired) this.cookies.delete(name); else this.cookies.set(name, value);
    }
  }
}

async function call(base, jar, path, { method = "GET", body, headers = {} } = {}) {
  const response = await globalThis.fetch(`${base}${path}`, {
    method,
    redirect: "manual",
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(jar?.header() ? { cookie: jar.header() } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  jar?.absorb(response);
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* html */ }
  return { status: response.status, json, text, location: response.headers.get("location") };
}

// For an unconfirmed account use type "signup" with its password: a magiclink
// code would confirm it but leave the password unusable, unlike the real email.
async function otpFor(email, type, password) {
  const { data, error } = await admin.auth.admin.generateLink(password ? { type, email, password } : { type, email });
  if (error) throw error;
  return data.properties.email_otp;
}

async function main() {
  // ------------------------------------------------------------- public data
  const { data: approvedContribs } = await admin.from("real_estate_contributions").select("slug").eq("status", "approved");
  const { data: hiddenContribs } = await admin.from("real_estate_contributions").select("slug").neq("status", "approved");
  const contributions = await call(BASE_URL, null, "/api/contributions");
  check("public contributions list shows only approved", contributions.status === 200 && contributions.json?.data?.length === approvedContribs.length,
    `got ${contributions.json?.data?.length}, approved ${approvedContribs.length}`);
  if (hiddenContribs?.[0]) {
    const hidden = await call(BASE_URL, null, `/api/contributions/${hiddenContribs[0].slug}`);
    check("unapproved contribution is not public", hidden.status === 404, `status ${hidden.status}`);
  }
  const { count: approvedAssets } = await admin.from("real_estate_assets").select("id", { count: "exact", head: true }).eq("status", "approved");
  const assets = await call(BASE_URL, null, "/api/assets");
  check("public assets list shows only approved", assets.json?.data?.length === approvedAssets, `got ${assets.json?.data?.length}, approved ${approvedAssets}`);

  // --------------------------------------------------- registration (no OTP)
  const jar = new Jar();
  const email = testEmail("main");
  createdEmails.add(email);
  const weak = await call(BASE_URL, jar, "/api/auth/register", { method: "POST", body: { role: "individual", fullName: "اختبار آلي", email, password: "weakpass", phone: "0500000000", acceptedTerms: true } });
  check("register rejects weak password", weak.status === 400 && /كلمة المرور/.test(weak.json?.error ?? ""), weak.json?.error);

  let register = await call(BASE_URL, jar, "/api/auth/register", { method: "POST", body: { role: "individual", fullName: "اختبار آلي", email, password: PASSWORD, phone: "0500000000", acceptedTerms: true } });
  const userId = register.json?.userId;
  if (register.status === 201 && register.json?.verificationRequired) {
    check("register asks for the emailed code", !jar.cookies.has("mahabah_access_token"));
    register = await call(BASE_URL, jar, "/api/auth/verify", { method: "POST", body: { email, code: await otpFor(email, "signup", PASSWORD) } });
  }
  check("register creates account and session", register.status === 200 && jar.cookies.has("mahabah_access_token"), `status ${register.status} ${register.json?.error ?? ""}`);
  check("register sends user to onboarding", register.json?.redirect === "/auth/onboarding/individual", register.json?.redirect);

  const duplicate = await call(BASE_URL, new Jar(), "/api/auth/register", { method: "POST", body: { role: "individual", fullName: "اختبار آلي", email, password: PASSWORD, phone: "0500000000", acceptedTerms: true } });
  check("duplicate email is rejected clearly", duplicate.status === 409 && duplicate.json?.errorCode === "email_exists", `status ${duplicate.status} ${duplicate.json?.errorCode}`);
  check("error responses hide internal detail in production", duplicate.json?.detail === undefined);

  const { data: profile } = await admin.from("profiles").select("role, verification_status").eq("email", email).single();
  check("profile created as individual/draft", profile?.role === "individual" && profile?.verification_status === "draft", JSON.stringify(profile));

  const onboarding = await call(BASE_URL, jar, "/api/auth/onboarding", { method: "POST", body: { role: "individual", fullName: "اختبار آلي", city: "الرياض", phone: "0500000000" } });
  check("onboarding saves", onboarding.status === 200, `status ${onboarding.status} ${onboarding.json?.error ?? ""}`);

  const dashboard = await call(BASE_URL, jar, "/dashboard/individual");
  check("individual dashboard opens", dashboard.status === 200, `status ${dashboard.status} -> ${dashboard.location ?? ""}`);
  const adminDash = await call(BASE_URL, jar, "/dashboard/admin");
  const redirectedAway = [302, 303, 307, 308].includes(adminDash.status) && !String(adminDash.location ?? "").includes("/dashboard/admin");
  check("individual cannot open admin dashboard", redirectedAway || adminDash.status === 403 || adminDash.status === 404, `status ${adminDash.status} -> ${adminDash.location ?? ""}`);
  const adminApi = await call(BASE_URL, jar, "/api/dashboard/accounts");
  check("individual blocked from admin API", adminApi.status === 401 || adminApi.status === 403, `status ${adminApi.status}`);

  // ------------------------------------------------------------- payments
  const pay = await call(BASE_URL, jar, "/api/dashboard/financial/pay", { method: "POST", body: { scope: "individual", invoiceNumber: "INV-DOES-NOT-MATTER", method: "mada" } });
  check("online payment is disabled for users", pay.status === 409, `status ${pay.status} ${pay.json?.error ?? ""}`);

  const sub = await call(BASE_URL, jar, "/api/dashboard/financial/subscription", { method: "POST", body: { scope: "individual", planName: "الباقة احترافية", amount: 1 } });
  const { data: subRow } = await admin.from("subscriptions").select("amount_sar, status").eq("user_id", userId ?? register.json?.userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  check("plan price comes from server, not client", sub.status === 200 && Number(subRow?.amount_sar) === 500, `status ${sub.status}, amount ${subRow?.amount_sar}`);
  check("paid plan waits for payment (pending)", subRow?.status === "pending", subRow?.status);
  const fakePlan = await call(BASE_URL, jar, "/api/dashboard/financial/subscription", { method: "POST", body: { scope: "individual", planName: "باقة مجانية مزيفة", amount: 0 } });
  check("unknown plan rejected", fakePlan.status === 400, `status ${fakePlan.status}`);

  // ------------------------------------------------------------- sessions
  const realAccess = jar.cookies.get("mahabah_access_token");
  jar.cookies.set("mahabah_access_token", "expired.eyJleHAiOjF9.x");
  const refreshed = await call(BASE_URL, jar, "/dashboard/individual");
  check("middleware refreshes an expired session", refreshed.status === 200 && jar.cookies.get("mahabah_access_token") !== "expired.eyJleHAiOjF9.x", `status ${refreshed.status}`);
  check("refreshed token differs from old one", jar.cookies.get("mahabah_access_token") !== realAccess);

  const prefetch = await call(BASE_URL, jar, "/api/auth/logout", { headers: { "next-router-prefetch": "1", rsc: "1" } });
  const stillIn = await call(BASE_URL, jar, "/dashboard/individual");
  check("link prefetch does not log the user out", prefetch.status === 204 && stillIn.status === 200, `prefetch ${prefetch.status}, dashboard ${stillIn.status}`);

  const stolenCookies = jar.header();
  const logout = await call(BASE_URL, jar, "/api/auth/logout");
  check("logout clears cookies", logout.status === 303 && !jar.cookies.has("mahabah_access_token"), `status ${logout.status}`);
  const replay = await globalThis.fetch(`${BASE_URL}/api/dashboard/notifications?scope=individual`, { headers: { cookie: stolenCookies }, redirect: "manual" });
  check("old session cookies stop working after logout", replay.status === 401 || replay.status === 403, `status ${replay.status}`);

  const badLogin = await call(BASE_URL, new Jar(), "/api/auth/login", { method: "POST", body: { email, password: "Wrong-Password-1" } });
  check("wrong password gives Arabic error", badLogin.status === 401 && badLogin.json?.errorCode === "invalid_credentials" && /غير صحيحة/.test(badLogin.json?.error ?? ""), badLogin.json?.error);
  const jar2 = new Jar();
  const goodLogin = await call(BASE_URL, jar2, "/api/auth/login", { method: "POST", body: { email, password: PASSWORD } });
  check("login works", goodLogin.status === 200 && jar2.cookies.has("mahabah_access_token"), `status ${goodLogin.status} ${goodLogin.json?.errorCode ?? ""} ${goodLogin.text.slice(0, 120)}`);

  // ---------------------------------------------------- password reset (OTP)
  const recoveryCode = await otpFor(email, "recovery");
  const reset = await call(BASE_URL, new Jar(), "/api/auth/password/reset", { method: "POST", body: { email, code: recoveryCode, password: NEW_PASSWORD, type: "recovery" } });
  check("password reset with emailed code", reset.status === 200, `status ${reset.status} ${reset.json?.error ?? ""}`);
  const oldPw = await call(BASE_URL, new Jar(), "/api/auth/login", { method: "POST", body: { email, password: PASSWORD } });
  check("old password no longer works", oldPw.status === 401);
  const newPw = await call(BASE_URL, new Jar(), "/api/auth/login", { method: "POST", body: { email, password: NEW_PASSWORD } });
  check("new password works", newPw.status === 200);
  const otherDevice = await call(BASE_URL, jar2, "/api/dashboard/notifications?scope=individual");
  check("password reset signs out other devices", otherDevice.status === 401 || otherDevice.status === 403, `status ${otherDevice.status}`);
  const badCode = await call(BASE_URL, new Jar(), "/api/auth/password/reset", { method: "POST", body: { email, code: "000000", password: NEW_PASSWORD, type: "recovery" } });
  check("wrong reset code rejected", badCode.status === 400, `status ${badCode.status}`);

  // ------------------------------------------------- email verification (OTP)
  if (VERIFY_BASE_URL) {
    const vjar = new Jar();
    const vemail = testEmail("verify");
    createdEmails.add(vemail);
    const vreg = await call(VERIFY_BASE_URL, vjar, "/api/auth/register", { method: "POST", body: { role: "business", fullName: "منشأة اختبار", organizationName: "منشأة اختبار", email: vemail, password: PASSWORD, phone: "0500000001", acceptedTerms: true } });
    check("verification mode: register asks for code", vreg.status === 201 && vreg.json?.verificationRequired === true && !vjar.cookies.has("mahabah_access_token"), `status ${vreg.status} ${vreg.json?.error ?? ""}`);
    const { data: vuser } = await admin.auth.admin.getUserById(vreg.json?.userId);
    check("verification mode: account starts unconfirmed", vuser?.user && !vuser.user.email_confirmed_at);

    const early = await call(VERIFY_BASE_URL, new Jar(), "/api/auth/login", { method: "POST", body: { email: vemail, password: PASSWORD } });
    check("login before confirming is sent to verify", early.status === 403 && early.json?.errorCode === "email_not_confirmed" && early.json?.redirect === "/auth/verify", `status ${early.status} ${early.json?.errorCode}`);

    const wrong = await call(VERIFY_BASE_URL, vjar, "/api/auth/verify", { method: "POST", body: { email: vemail, code: "000000" } });
    check("wrong verification code rejected", wrong.status === 400, `status ${wrong.status}`);

    const code = await otpFor(vemail, "signup", PASSWORD);
    const verified = await call(VERIFY_BASE_URL, vjar, "/api/auth/verify", { method: "POST", body: { code } });
    check("correct code (email from pending cookie) signs in", verified.status === 200 && vjar.cookies.has("mahabah_access_token"), `status ${verified.status} ${verified.json?.error ?? ""}`);
    check("verified business goes to onboarding", verified.json?.redirect === "/auth/onboarding/business", verified.json?.redirect);
    const vdash = await call(VERIFY_BASE_URL, vjar, "/dashboard/business");
    check("verified business dashboard opens", vdash.status === 200, `status ${vdash.status} -> ${vdash.location ?? ""}`);
  } else {
    console.log("SKIP  email verification flow (set VERIFY_BASE_URL)");
  }
}

async function cleanup() {
  for (const email of createdEmails) {
    const { data } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
    let id = data?.id;
    if (!id) {
      const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
      id = list?.users?.find((u) => u.email === email)?.id;
    }
    if (!id) continue;
    // Financial rows and audit entries are kept (owner set null) when a user is
    // deleted, so remove the test user's ones first.
    const { data: orgs } = await admin.from("organizations").select("id").eq("owner_user_id", id);
    const orgIds = (orgs ?? []).map((org) => org.id);
    await admin.from("invoices").delete().eq("user_id", id);
    if (orgIds.length) await admin.from("invoices").delete().in("organization_id", orgIds);
    await admin.from("audit_logs").delete().eq("actor_user_id", id);
    await admin.from("organizations").delete().eq("owner_user_id", id);
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) console.log(`cleanup failed for ${email}: ${error.message}`);
  }
}

try {
  await main();
} catch (error) {
  check("test run crashed", false, error instanceof Error ? error.stack : String(error));
} finally {
  await cleanup();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
}
