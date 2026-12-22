import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared building blocks for the admin pages.

const dateFormatter = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFormatter = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const numberFormatter = new Intl.NumberFormat("en-US");

function toDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "22 ديسمبر 2026"; falls back to the raw text when it is not a date. */
export function formatAdminDate(value?: string | null) {
  const date = toDate(value);
  return date ? dateFormatter.format(date) : value || "—";
}

export function formatAdminDateTime(value?: string | null) {
  const date = toDate(value);
  return date ? dateTimeFormatter.format(date) : value || "—";
}

export function formatAdminNumber(value: number) {
  return numberFormatter.format(value);
}

export function formatAdminSar(value: number) {
  return value > 0 ? `${numberFormatter.format(value)} ر.س` : "—";
}

/** A short, readable reference for a UUID: its last six characters ("#8F3A2C"). */
export function shortRef(id?: string | null) {
  if (!id) return "—";
  return `#${id.replace(/-/g, "").slice(-6).toUpperCase()}`;
}

export function AdminPageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-black text-[#1D1916]">{title}</h1>
        {description ? <p className="mt-1 text-sm font-bold text-[#6E6258]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminStatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  tone?: "default" | "attention";
}) {
  const body = (
    <div
      className={cn(
        "group flex h-full flex-col justify-between rounded-xl border bg-white p-4 shadow-[0_1px_2px_rgb(29_25_22/0.04)] transition",
        href ? "hover:border-[#A7815E]/50 hover:shadow-[0_8px_24px_rgb(29_25_22/0.06)]" : "",
        tone === "attention" ? "border-[#E9C9A6]" : "border-[#EDE6DE]",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-[#6E6258]">{label}</span>
        <span className={cn("grid size-8 place-items-center rounded-lg", tone === "attention" ? "bg-[#FBEBDD] text-[#B4570E]" : "bg-[#F6F0E9] text-[#8F6B4C]")}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-3">
        <p className="font-display text-3xl font-black tabular-nums text-[#1D1916]">{value}</p>
        {hint ? <p className="mt-1 text-xs font-bold text-[#8A7D70]">{hint}</p> : null}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}

export function AdminCard({ title, description, action, children, className }: { title?: string; description?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-[#EDE6DE] bg-white shadow-[0_1px_2px_rgb(29_25_22/0.04)]", className)}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-[#F1EBE4] px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-extrabold text-[#1D1916]">{title}</h2>
            {description ? <p className="mt-0.5 text-xs font-bold text-[#8A7D70]">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export type AdminTone = StatusTone;
type StatusTone = "pending" | "success" | "danger" | "warning" | "neutral" | "info";

const toneClasses: Record<StatusTone, string> = {
  pending: "bg-[#FBF1E4] text-[#9A5B12] ring-[#F0D9B8]",
  success: "bg-[#EAF5EE] text-[#1E7A44] ring-[#C9E6D4]",
  danger: "bg-[#FBECEA] text-[#B42318] ring-[#F3CFCA]",
  warning: "bg-[#FFF4E5] text-[#B4570E] ring-[#F6D6B0]",
  neutral: "bg-[#F3F0EC] text-[#5C5249] ring-[#E5DED6]",
  info: "bg-[#EEF3FA] text-[#2F5D93] ring-[#D3E0F0]",
};

export function AdminStatus({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ring-inset", toneClasses[tone])}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

/** Label and tone for a database review_status / request_status value. */
export function reviewStatusMeta(status?: string | null): { label: string; tone: StatusTone } {
  switch (status) {
    case "draft": return { label: "مسودة", tone: "neutral" };
    case "submitted": return { label: "بانتظار المراجعة", tone: "pending" };
    case "in_review": return { label: "قيد المراجعة", tone: "info" };
    case "needs_changes": return { label: "بحاجة لتعديل", tone: "warning" };
    case "approved": return { label: "معتمد", tone: "success" };
    case "rejected": return { label: "مرفوض", tone: "danger" };
    case "archived": return { label: "مؤرشف", tone: "neutral" };
    case "in_progress": return { label: "قيد التنفيذ", tone: "info" };
    case "completed": return { label: "مكتمل", tone: "success" };
    case "cancelled": return { label: "ملغي", tone: "neutral" };
    default: return { label: status || "—", tone: "neutral" };
  }
}

export function AdminEmpty({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description?: string }) {
  return (
    <div className="grid place-items-center px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-[#F6F0E9] text-[#A7815E]">
        <Icon className="size-5" />
      </span>
      <p className="mt-3 text-sm font-extrabold text-[#1D1916]">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-xs font-bold leading-6 text-[#8A7D70]">{description}</p> : null}
    </div>
  );
}
