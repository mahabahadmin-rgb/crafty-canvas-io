import { z } from "zod";

/** Mirrors the Supabase Auth password policy (min 8, lower + upper + digit). */
export const PASSWORD_RULES_AR = "8 أحرف على الأقل وتتضمن حرفاً كبيراً وحرفاً صغيراً ورقماً";

export const passwordSchema = z
  .string()
  .min(8, "password_too_short")
  .max(72, "password_too_long")
  .regex(/[a-z]/, "password_needs_lowercase")
  .regex(/[A-Z]/, "password_needs_uppercase")
  .regex(/[0-9]/, "password_needs_digit");
