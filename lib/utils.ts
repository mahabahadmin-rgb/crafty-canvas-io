import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatArea(areaSqm: number) {
  return new Intl.NumberFormat("ar-SA").format(areaSqm) + " م²";
}

export function formatSar(value: number) {
  return new Intl.NumberFormat("ar-SA", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: 0,
  }).format(value);
}

// Dynamic route params can arrive percent-encoded (e.g. Arabic slugs on Workers);
// decode them so they match the slugs stored in the database.
export function decodeSlug(slug: string) {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
