"use client";

import Breadcrumbs, { type Crumb } from "@/components/ui/Breadcrumbs";
import { useT } from "@/i18n/I18nProvider";

export type { Crumb };

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Storefront breadcrumb trail: prepends "Home" and emits BreadcrumbList JSON-LD.
 * `contained` wraps it in the 1320px page container (for pages without their own band).
 */
export default function StoreBreadcrumbs({ items, contained = false, className = "" }: { items: Crumb[]; contained?: boolean; className?: string }) {
  const t = useT("storefront");
  const trail = <Breadcrumbs variant="store" items={[{ label: t("common.home", "Home"), href: "/" }, ...items]} siteUrl={SITE_URL} className={className} />;
  return contained ? <div className="mx-auto w-full max-w-[1320px] px-4 pt-5 sm:px-6">{trail}</div> : trail;
}
