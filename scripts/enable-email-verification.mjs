#!/usr/bin/env node
// Turns on real email delivery for Supabase Auth through Resend SMTP and
// installs the Arabic templates from supabase/templates.
//
//   SUPABASE_ACCESS_TOKEN=...            personal access token (Management API)
//   RESEND_API_KEY=re_...                Resend API key with sending access
//   MAHABAH_EMAIL_FROM=no-reply@mahabah.sa  address on a domain verified in Resend
//   SUPABASE_PROJECT_REF=mncursetwcsywqxknvyl  (optional, this is the default)
//
//   node scripts/enable-email-verification.mjs            apply
//   node scripts/enable-email-verification.mjs --dry-run  show what would change
//
// Afterwards set MAHABAH_EMAIL_VERIFICATION=required on the Worker and
// redeploy, so new accounts must confirm their email with a code.

import { readFileSync } from "node:fs";
import path from "node:path";

const token = process.env.SUPABASE_ACCESS_TOKEN;
const resendKey = process.env.RESEND_API_KEY;
const from = process.env.MAHABAH_EMAIL_FROM;
const ref = process.env.SUPABASE_PROJECT_REF || "mncursetwcsywqxknvyl";
const dryRun = process.argv.includes("--dry-run");

const missing = [
  ["SUPABASE_ACCESS_TOKEN", token],
  ["RESEND_API_KEY", resendKey],
  ["MAHABAH_EMAIL_FROM", from],
].filter(([, value]) => !value).map(([name]) => name);
if (missing.length) {
  console.error(`Missing: ${missing.join(", ")}`);
  process.exit(2);
}
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from)) {
  console.error("MAHABAH_EMAIL_FROM must be a plain email address, e.g. no-reply@mahabah.sa");
  process.exit(2);
}

const template = (name) => readFileSync(path.resolve("supabase/templates", `${name}.html`), "utf8");

const patch = {
  smtp_host: "smtp.resend.com",
  smtp_port: "465",
  smtp_user: "resend",
  smtp_pass: resendKey,
  smtp_admin_email: from,
  smtp_sender_name: "مهابة",
  smtp_max_frequency: 60,
  rate_limit_email_sent: 60,
  mailer_autoconfirm: false,
  mailer_otp_length: 6,
  mailer_otp_exp: 3600,
  mailer_subjects_confirmation: "رمز تأكيد بريدك في مهابة",
  mailer_templates_confirmation_content: template("confirmation"),
  mailer_subjects_recovery: "رمز إعادة تعيين كلمة المرور - مهابة",
  mailer_templates_recovery_content: template("recovery"),
  mailer_subjects_invite: "دعوة للانضمام إلى مهابة",
  mailer_templates_invite_content: template("invite"),
  mailer_subjects_magic_link: "رمز التحقق - مهابة",
  mailer_templates_magic_link_content: template("magic_link"),
  mailer_subjects_email_change: "تأكيد تغيير البريد الإلكتروني - مهابة",
  mailer_templates_email_change_content: template("email_change"),
};

if (dryRun) {
  const shown = Object.fromEntries(Object.entries(patch).map(([key, value]) => [
    key,
    key === "smtp_pass" ? "(hidden)" : key.includes("_content") ? `${value.length} chars` : value,
  ]));
  console.log(JSON.stringify(shown, null, 2));
  process.exit(0);
}

const response = await globalThis.fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
  method: "PATCH",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify(patch),
});
const body = await response.json().catch(() => ({}));
if (!response.ok) {
  console.error(`Supabase rejected the update (${response.status}): ${body.message ?? JSON.stringify(body)}`);
  process.exit(1);
}

const problems = [];
if (body.smtp_host !== "smtp.resend.com") problems.push("SMTP host not saved");
if (body.mailer_autoconfirm !== false) problems.push("email confirmation still disabled");
if (!String(body.mailer_templates_confirmation_content ?? "").includes("{{ .Token }}")) problems.push("confirmation template not saved");
if (problems.length) {
  console.error(`Saved, but: ${problems.join("; ")}`);
  process.exit(1);
}

console.log(`Email delivery is on for ${ref}: sending as ${from} through Resend, Arabic templates installed.`);
console.log("Next: set MAHABAH_EMAIL_VERIFICATION=required on the Worker, then redeploy.");
