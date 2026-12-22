"use client";

import Link from "next/link";
import { ChevronDown, Eye, ExternalLink, FilePenLine, MoreHorizontal, RotateCcw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type AdminRowMenuItem = {
  label: string;
  href: string;
  icon?: "view" | "external" | "edit" | "reopen";
  newTab?: boolean;
};

const icons = { view: Eye, external: ExternalLink, edit: FilePenLine, reopen: RotateCcw };

/** "⋯" menu that only holds links (decisions use ReviewRowActions). */
export function AdminRowMenuClient({ items, label }: { items: AdminRowMenuItem[]; label?: string }) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        {label ? (
          <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DED6] bg-white px-3 text-sm font-extrabold text-[#3B332C] transition hover:border-[#A7815E]/60">
            {label}
            <ChevronDown className="size-4 text-[#8A7D70]" />
          </button>
        ) : (
          <button type="button" className="grid size-8 place-items-center rounded-md text-[#6E6258] transition hover:bg-[#F6F0E9] hover:text-[#1D1916]" aria-label="إجراءات">
            <MoreHorizontal className="size-4" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 font-bold">
        {items.map((item) => {
          const Icon = icons[item.icon ?? "view"];
          return (
            <DropdownMenuItem key={item.href + item.label} asChild>
              <Link href={item.href} target={item.newTab ? "_blank" : undefined} className="gap-2">
                <Icon className="size-4" />
                {item.label}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
