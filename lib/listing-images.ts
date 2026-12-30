import type { Asset } from "./types";

// Replace only the bundled illustrations. Uploaded photos retain their original URL.
export function isIllustration(src: string) {
  return !src || /^\/images\/[^/]+\.(png|webp)$/.test(src);
}

export function assetImage(asset: Asset) {
  if (!isIllustration(asset.image)) return asset.image;
  if (asset.assetTypeAr.includes("خام")) return "/images/land.webp";
  if (asset.assetTypeAr.includes("أرض")) return "/images/plots.webp";
  return asset.usageTypeAr.includes("سكن") ? "/images/district.webp" : "/images/riyadh.webp";
}

export function editorialImage(src: string, fallback = "studio") {
  return isIllustration(src) ? `/images/${fallback}.webp` : src;
}
