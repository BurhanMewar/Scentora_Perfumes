"use client";

import Link from "next/link";
import { useT } from "@/i18n/I18nProvider";

/**
 * Breadcrumb trail used on the storefront and in the CMS.
 * Last item is the current page (not a link, aria-current="page").
 * Storefront pages also get schema.org BreadcrumbList JSON-LD for search engines (pass `siteUrl`).
 */
export interface Crumb {
  label: string;
  /** Omit for the current page. */
  href?: string;
}

export default function Breadcrumbs({
  items,
  variant = "store",
  className = "",
  siteUrl,
}: {
  items: Crumb[];
  variant?: "store" | "admin";
  className?: string;
  /** Absolute origin (e.g. https://scentub.com) — when set, emits BreadcrumbList structured data. */
  siteUrl?: string;
}) {
  const t = useT("storefront");
  if (!items.length) return null;
  const store = variant === "store";
  const text = store ? "text-[12px] tracking-[0.04em]" : "text-xs";
  const link = store ? "text-[#6B6458] hover:text-[#0B0B0B]" : "text-[#8F8676] hover:text-[#0B0B0B]";
  const current = store ? "text-[#0B0B0B]" : "text-[#2A2620] font-medium";

  const jsonLd = siteUrl
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.label,
          ...(item.href ? { item: new URL(item.href, siteUrl).toString() } : {}),
        })),
      }
    : null;

  return (
    <nav aria-label={t("common.breadcrumb", "Breadcrumb")} className={className}>
      <ol className={`flex flex-wrap items-center gap-y-1 ${text}`}>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center">
              {item.href && !last ? (
                <Link href={item.href} className={`truncate transition ${link}`}>
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={`truncate ${last ? current : link}`}>
                  {item.label}
                </span>
              )}
              {!last ? (
                <span aria-hidden="true" className="mx-2 text-[#C9BFAE] rtl:-scale-x-100">
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /> : null}
    </nav>
  );
}
