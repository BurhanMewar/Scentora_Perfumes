import { Badge } from "@/components/admin/ui";

/** Live / Draft only / Unpublished changes, from a layout row or detail. */
export function LayoutStatusBadge({ publishedAt, hasChanges, dirty }: { publishedAt: string | null; hasChanges: boolean; dirty?: boolean }) {
  if (!publishedAt) return <Badge tone="amber">Draft · never published</Badge>;
  if (dirty) return <Badge tone="amber">Unsaved edits</Badge>;
  if (hasChanges) return <Badge tone="gold">Unpublished changes</Badge>;
  return <Badge tone="green">Live</Badge>;
}

export function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** A storefront URL for the page's route ("/brands/:slug" has no single page, so it links to the listing). */
export function liveHref(route: string) {
  const cut = route.indexOf("/:");
  if (cut < 0) return route;
  const base = route.slice(0, cut);
  return base === "/products" ? "/shop" : base || "/";
}
