import type { MetadataRoute } from "next";
import {
  getAssets,
  getContributions,
  getPublicKnowledgeResources,
  getPublicNewsArticles,
  getServices,
} from "@/lib/supabase/mahabah";

const SITE = "https://mahabah.sa";

// Built per request so newly approved listings appear without a redeploy.
export const dynamic = "force-dynamic";

const staticPages: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }> = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/contributions", priority: 0.9, changeFrequency: "daily" },
  { path: "/assets", priority: 0.9, changeFrequency: "daily" },
  { path: "/services", priority: 0.8, changeFrequency: "weekly" },
  { path: "/submit-asset", priority: 0.7, changeFrequency: "monthly" },
  { path: "/request-study", priority: 0.7, changeFrequency: "monthly" },
  { path: "/media", priority: 0.6, changeFrequency: "weekly" },
  { path: "/news", priority: 0.6, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.6, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
  { path: "/disclaimer", priority: 0.2, changeFrequency: "yearly" },
];

async function slugs(load: () => Promise<{ data: Array<{ slug: string; isExample?: boolean }> }>) {
  try {
    const result = await load();
    return result.data.filter((item) => !item.isExample).map((item) => item.slug).filter(Boolean);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [contributions, assets, services, blog, news] = await Promise.all([
    slugs(getContributions),
    slugs(getAssets),
    slugs(getServices),
    slugs(getPublicKnowledgeResources),
    slugs(getPublicNewsArticles),
  ]);
  const entry = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]) => ({
    url: `${SITE}${path.split("/").map(encodeURIComponent).join("/")}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    ...staticPages.map((page) => entry(page.path, page.priority, page.changeFrequency)),
    ...contributions.map((slug) => entry(`/contributions/${slug}`, 0.8, "weekly")),
    ...assets.map((slug) => entry(`/assets/${slug}`, 0.8, "weekly")),
    ...services.map((slug) => entry(`/services/${slug}`, 0.6, "monthly")),
    ...blog.map((slug) => entry(`/blog/${slug}`, 0.5, "monthly")),
    ...news.map((slug) => entry(`/news/${slug}`, 0.5, "monthly")),
  ];
}
