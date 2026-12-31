"use client";

import Link from "next/link";
import { createContext, type ReactNode, useContext } from "react";
import type { Crumb } from "@/components/store/StoreBreadcrumbs";
import type { PageLink, PageProductSource, PageSettings, ProductDetail } from "@/types/models";
import { undot } from "@/components/store/ui";

/** What a page tells its sections (the product being viewed, the brand/collection name, breadcrumbs…). */
export interface PageSectionsContextValue {
  pageKey: string;
  product?: ProductDetail | null;
  /** Brand / collection / category name: used when a page_header title is left empty. */
  entityTitle?: string | null;
  entityDescription?: string | null;
  breadcrumbs?: Crumb[];
  /** The page's own built-in header copy, kept while the page_header is still at its catalog default. */
  builtInHeader?: {
    eyebrow?: string;
    title?: string;
    description?: string | null;
    /** The page's title and intro always win (search results, a category name on the shared shop layout). */
    locked?: boolean;
  };
}

export const PageSectionsContext = createContext<PageSectionsContextValue>({ pageKey: "" });
export const usePageSectionsContext = () => useContext(PageSectionsContext);

// ---- typed readers for loosely-typed settings -------------------------------------------------------

export function str(settings: PageSettings, key: string): string {
  const value = settings[key];
  return typeof value === "string" ? value : "";
}

export function num(settings: PageSettings, key: string, fallback: number): number {
  const value = settings[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function bool(settings: PageSettings, key: string): boolean {
  return settings[key] === true;
}

function isLink(value: unknown): value is PageLink {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && "href" in value && "label" in value);
}

export function link(settings: PageSettings, key: string): PageLink | null {
  const value = settings[key];
  return isLink(value) && value.href && value.label ? value : null;
}

export function links(settings: PageSettings, key: string): PageLink[] {
  const value = settings[key];
  return Array.isArray(value) ? (value as unknown[]).filter(isLink).filter((l) => l.href && l.label) : [];
}

export function items(settings: PageSettings, key: string): PageSettings[] {
  const value = settings[key];
  if (!Array.isArray(value)) return [];
  return (value as unknown[]).filter((v): v is PageSettings => Boolean(v) && typeof v === "object" && !Array.isArray(v));
}

export function productSource(settings: PageSettings, key: string): PageProductSource | null {
  const value = settings[key];
  return value && typeof value === "object" && !Array.isArray(value) && "source" in value ? (value as PageProductSource) : null;
}

// ---- small shared pieces ---------------------------------------------------------------------------

const isExternal = (href: string) => /^(https?:|mailto:|tel:)/.test(href);

/** next/link for site paths, <a> for external, mailto: and tel: links. */
export function SmartLink({ href, className, children, ariaLabel }: { href: string; className?: string; children: ReactNode; ariaLabel?: string }) {
  if (isExternal(href) || href.startsWith("#")) {
    return (
      <a href={href} className={className} aria-label={ariaLabel} {...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

/** Eyebrow + Bodoni title (with the gold dot) + optional pill link, as used across the home page. */
export function SectionTitle({ eyebrow, title, link: l }: { eyebrow?: string; title: string; link?: PageLink | null }) {
  if (!eyebrow && !title && !l) return null;
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {title ? <h2 className="sf-dot mt-2.5 font-display text-[28px] font-normal leading-tight text-[#0B0B0B] sm:text-[36px]">{undot(title)}</h2> : null}
      </div>
      {l ? (
        <SmartLink
          href={l.href}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#E2D6BF] bg-white/70 px-5 text-[11px] uppercase tracking-[0.22em] text-[#0B0B0B] backdrop-blur transition hover:border-[#B08D57] hover:text-[#7A5A28]"
        >
          {l.label}{" "}
          <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
            →
          </span>
        </SmartLink>
      ) : null}
    </div>
  );
}

export const container = "mx-auto w-full max-w-[1320px] px-4 sm:px-6";
export const sectionSpacing = "pt-16 sm:pt-24";
