"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ban, Check, Clock3, Eye, Loader2, MoreHorizontal, PencilLine, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const icons = { view: Eye, edit: PencilLine, approve: Check, pending: Clock3, reject: X, suspend: Ban };
const tones = {
  default: "",
  success: "text-[#1E7A44] focus:text-[#1E7A44]",
  warning: "text-[#B4570E] focus:text-[#B4570E]",
  danger: "text-[#B42318] focus:text-[#B42318]",
};

export type AdminMenuLink = { kind: "link"; label: string; href: string; icon?: keyof typeof icons };
export type AdminMenuAction = {
  kind: "action";
  label: string;
  endpoint: string;
  body: Record<string, unknown>;
  icon?: keyof typeof icons;
  tone?: keyof typeof tones;
  confirm?: string;
};
export type AdminMenuItem = AdminMenuLink | AdminMenuAction;

/** Row menu with links and one-click POST actions; shows the outcome next to it. */
export function AdminActionMenu({ items, primary }: { items: AdminMenuItem[]; primary?: { label: string; href: string } }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const links = items.filter((item): item is AdminMenuLink => item.kind === "link");
  const actions = items.filter((item): item is AdminMenuAction => item.kind === "action");

  async function run(item: AdminMenuAction) {
    if (item.confirm && !window.confirm(item.confirm)) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch(item.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(item.body) });
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      if (!response.ok || data?.persisted === false) throw new Error(data?.error || "تعذر حفظ التغيير");
      setResult({ ok: true, text: "تم الحفظ" });
      router.refresh();
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : "تعذر حفظ التغيير" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {result ? <span className={result.ok ? "text-xs font-extrabold text-[#1E7A44]" : "max-w-[160px] truncate text-xs font-extrabold text-[#B42318]"} title={result.text}>{result.text}</span> : null}
      {primary ? (
        <Link href={primary.href} className="hidden h-8 items-center rounded-md border border-[#E5DED6] px-3 text-xs font-extrabold text-[#3B332C] transition hover:border-[#A7815E]/60 hover:text-[#1D1916] sm:inline-flex">
          {primary.label}
        </Link>
      ) : null}
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <button type="button" disabled={busy} className="grid size-8 place-items-center rounded-md text-[#6E6258] transition hover:bg-[#F6F0E9] hover:text-[#1D1916] disabled:opacity-60" aria-label="إجراءات">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 font-bold">
          {links.map((item) => {
            const Icon = icons[item.icon ?? "view"];
            return (
              <DropdownMenuItem key={item.href + item.label} asChild>
                <Link href={item.href} className="gap-2"><Icon className="size-4" />{item.label}</Link>
              </DropdownMenuItem>
            );
          })}
          {links.length && actions.length ? <DropdownMenuSeparator /> : null}
          {actions.map((item) => {
            const Icon = icons[item.icon ?? "approve"];
            return (
              <DropdownMenuItem key={item.label} className={`gap-2 ${tones[item.tone ?? "default"]}`} onSelect={() => run(item)}>
                <Icon className="size-4" />{item.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
