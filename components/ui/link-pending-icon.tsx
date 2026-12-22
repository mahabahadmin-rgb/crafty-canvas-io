"use client";

import type { ReactNode } from "react";
import { useLinkStatus } from "next/link";
import { LoaderCircle } from "lucide-react";

/** Swaps a nav icon for a spinner while its link is loading. Must be rendered inside a <Link>. */
export function LinkPendingIcon({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden="true" />
  ) : (
    children
  );
}
