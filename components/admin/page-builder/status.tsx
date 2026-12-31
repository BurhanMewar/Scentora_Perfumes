"use client";

import { adminLocale, useAdminT } from "@/components/admin/i18n";
import { Badge } from "@/components/admin/ui";

/** Live / Draft only / Unpublished changes, from a layout row or detail. */
export function LayoutStatusBadge({ publishedAt, hasChanges, dirty }: { publishedAt: string | null; hasChanges: boolean; dirty?: boolean }) {
  const t = useAdminT();
  if (!publishedAt) return <Badge tone="amber">{t("page_builder.status.never_published", "Draft · never published")}</Badge>;
  if (dirty) return <Badge tone="amber">{t("page_builder.status.unsaved", "Unsaved edits")}</Badge>;
  if (hasChanges) return <Badge tone="gold">{t("page_builder.status.unpublished", "Unpublished changes")}</Badge>;
  return <Badge tone="green">{t("page_builder.status.live", "Live")}</Badge>;
}

/** Date and time in the UI language (Latin digits). */
export function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(adminLocale(), { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** A storefront URL for the page's route ("/brands/:slug" has no single page, so it links to the listing). */
export function liveHref(route: string) {
  const cut = route.indexOf("/:");
  if (cut < 0) return route;
  const base = route.slice(0, cut);
  return base === "/products" ? "/shop" : base || "/";
}
