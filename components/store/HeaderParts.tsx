"use client";

import Link from "next/link";
import { useT } from "@/i18n/I18nProvider";

export const isShopLink = (href: string) => href === "/shop" || href.startsWith("/shop?");

/** Count badge on the header / tab bar icons. */
export function CountBadge({ count, className = "" }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span
      aria-hidden="true"
      className={`absolute grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gradient-to-b from-[#9A7741] to-[#76582A] px-1 text-[10px] font-medium leading-none text-white shadow-[0_4px_10px_-4px_rgba(122,90,40,0.9)] ring-2 ring-[#FFFDF8] ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Wordmark from the global layout (brand name + optional tagline). */
export function Logo({ brandName, tagline, compact = false }: { brandName: string; tagline?: string; compact?: boolean }) {
  const t = useT("storefront");
  return (
    <Link href="/" className="flex min-h-11 flex-col items-center justify-center text-center lg:items-start lg:text-start" aria-label={t("header.home_label", "{brand} home", { brand: brandName })}>
      <span className={`block font-display leading-none tracking-[0.3em] text-[#0B0B0B] ${compact ? "text-[19px]" : "text-[20px] sm:text-[23px]"}`}>{brandName}</span>
      {tagline ? <span className="mt-1 block text-[8px] uppercase leading-none tracking-[0.5em] text-[#7A5A28] sm:text-[9px]">{tagline}</span> : null}
    </Link>
  );
}

