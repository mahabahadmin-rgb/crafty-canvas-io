"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Eye, Loader2, MoreHorizontal, Pencil, PencilLine, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ReviewEntity = "asset" | "contribution" | "service_request" | "verification_request";
type Decision = "approved" | "needs_changes" | "rejected";

const decisionText: Record<Decision, string> = {
  approved: "تم الاعتماد",
  needs_changes: "تم طلب التعديل",
  rejected: "تم الرفض",
};

/** One compact "⋯" menu per row: open, edit, approve, ask for changes, reject. */
export type ReviewActionLabels = { approve: string; changes: string; reject: string };
const defaultLabels: ReviewActionLabels = { approve: "اعتماد", changes: "طلب تعديل", reject: "رفض" };

export function ReviewRowActions({ entityType, entityId, href, labels = defaultLabels, openLabel = "مراجعة", editHref }: { entityType: ReviewEntity; entityId: string; href: string; labels?: ReviewActionLabels; openLabel?: string; editHref?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function decide(decision: Decision) {
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/dashboard/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType, entityId, decision }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      if (!response.ok) throw new Error(data?.error || "تعذر حفظ القرار");
      setResult({ ok: true, text: labels === defaultLabels ? decisionText[decision] : "تم حفظ القرار" });
      router.refresh();
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : "تعذر حفظ القرار" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {result ? <span className={result.ok ? "text-xs font-extrabold text-[#1E7A44]" : "max-w-[160px] truncate text-xs font-extrabold text-[#B42318]"} title={result.text}>{result.text}</span> : null}
      <Link href={href} className="hidden h-8 items-center rounded-md border border-[#E5DED6] px-3 text-xs font-extrabold text-[#3B332C] transition hover:border-[#A7815E]/60 hover:text-[#1D1916] sm:inline-flex">
        {openLabel}
      </Link>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <button type="button" disabled={busy} className="grid size-8 place-items-center rounded-md text-[#6E6258] transition hover:bg-[#F6F0E9] hover:text-[#1D1916] disabled:opacity-60" aria-label="إجراءات">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 font-bold">
          <DropdownMenuItem asChild>
            <Link href={href} className="gap-2"><Eye className="size-4" />عرض التفاصيل</Link>
          </DropdownMenuItem>
          {editHref ? (
            <DropdownMenuItem asChild>
              <Link href={editHref} className="gap-2"><Pencil className="size-4" />تعديل</Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2 text-[#1E7A44] focus:text-[#1E7A44]" onSelect={() => decide("approved")}>
            <Check className="size-4" />{labels.approve}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 text-[#B4570E] focus:text-[#B4570E]" onSelect={() => decide("needs_changes")}>
            <PencilLine className="size-4" />{labels.changes}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 text-[#B42318] focus:text-[#B42318]" onSelect={() => decide("rejected")}>
            <X className="size-4" />{labels.reject}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
