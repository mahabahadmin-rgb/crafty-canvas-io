// Admin sidebar: only real destinations. Detail, edit and "add" pages are
// reached from inside these pages, and keep their existing routes.

export type AdminNavIcon =
  | "home"
  | "review"
  | "building"
  | "handshake"
  | "clipboard"
  | "badge"
  | "users"
  | "briefcase"
  | "newspaper"
  | "layout"
  | "settings"
  | "message"
  | "headset"
  | "bell"
  | "chart"
  | "shield"
  | "history";

export type AdminBadgeKey = "review" | "assets" | "contributions" | "serviceRequests" | "verification" | "support";

export type AdminNavItem = {
  label: string;
  path: string;
  icon: AdminNavIcon;
  badge?: AdminBadgeKey;
  /** Other route prefixes that should highlight this item. */
  matches?: string[];
};

export type AdminNavGroup = { title: string; items: AdminNavItem[] };

export const adminNav: AdminNavGroup[] = [
  {
    title: "الرئيسية",
    items: [
      { label: "لوحة التحكم", path: "", icon: "home" },
      { label: "مركز المراجعة", path: "review-center", icon: "review", badge: "review", matches: ["review-center/approvals", "review-center/content", "review-center/providers", "review-center/services"] },
    ],
  },
  {
    title: "الطلبات",
    items: [
      { label: "الأصول العقارية", path: "assets", icon: "building", badge: "assets", matches: ["review-center/assets"] },
      { label: "المساهمات العقارية", path: "contributions", icon: "handshake", badge: "contributions", matches: ["review-center/contributions"] },
      { label: "طلبات الخدمات", path: "service-requests", icon: "clipboard", badge: "serviceRequests" },
      { label: "طلبات التوثيق", path: "review-center/verification", icon: "badge", badge: "verification" },
    ],
  },
  {
    title: "الحسابات",
    items: [
      { label: "الحسابات", path: "accounts", icon: "users", matches: ["users", "businesses"] },
      { label: "مزودو الخدمات", path: "providers", icon: "briefcase" },
    ],
  },
  {
    title: "المحتوى",
    items: [
      { label: "الأخبار والمقالات", path: "content/articles", icon: "newspaper", matches: ["content/article-details", "content/add-article", "content/edit-article", "content/categories", "content/media"] },
      { label: "صفحات الموقع", path: "content", icon: "layout", matches: ["content/details", "content/add-page", "content/edit-page", "content/banners", "content/faq", "content/partners"] },
      { label: "الخدمات العقارية", path: "services", icon: "settings", matches: ["services/add", "services/edit", "services/pricing"] },
    ],
  },
  {
    title: "التواصل",
    items: [
      { label: "الرسائل", path: "messages", icon: "message" },
      { label: "الدعم الفني", path: "support", icon: "headset", badge: "support" },
      { label: "الإشعارات", path: "notifications", icon: "bell" },
    ],
  },
  {
    title: "الإدارة",
    items: [
      { label: "التقارير", path: "reports", icon: "chart" },
      { label: "المدراء والصلاحيات", path: "system/admins", icon: "shield", matches: ["system/roles"] },
      { label: "سجل النشاط", path: "system/activity-log", icon: "history", matches: ["system/login-log", "system/sensitive-log"] },
      { label: "الإعدادات", path: "settings", icon: "settings" },
    ],
  },
];

/** The nav item that owns a route, preferring the longest matching prefix. */
export function adminNavItemFor(activePath: string): { group: AdminNavGroup; item: AdminNavItem } | null {
  let best: { group: AdminNavGroup; item: AdminNavItem; length: number } | null = null;
  for (const group of adminNav) {
    for (const item of group.items) {
      for (const prefix of [item.path, ...(item.matches ?? [])]) {
        const hit = prefix === "" ? activePath === "" : activePath === prefix || activePath.startsWith(`${prefix}/`);
        if (hit && (!best || prefix.length >= best.length)) best = { group, item, length: prefix.length };
      }
    }
  }
  return best ? { group: best.group, item: best.item } : null;
}
