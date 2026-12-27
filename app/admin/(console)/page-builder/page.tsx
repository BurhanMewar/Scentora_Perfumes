"use client";

import { ArrowUpRight, LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { formatWhen, LayoutStatusBadge, liveHref } from "@/components/admin/page-builder/status";
import { Alert, Card, EmptyState, PageHeader, Spinner } from "@/components/admin/ui";
import { DEFAULT_CATALOG } from "@/components/page-builder/catalog";
import { fetchPageLayoutList, selectPageBuilder } from "@/slice/PageBuilderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageLayoutSummary } from "@/types/models";

/** How the pages are grouped on this screen (any key not listed falls into "More pages"). */
const GROUPS: { title: string; description: string; keys: string[] }[] = [
  { title: "Everywhere", description: "Shared by every storefront page.", keys: ["global"] },
  { title: "Shopping", description: "The landing page, listings and the product page.", keys: ["home", "shop", "brand", "collection", "best_sellers", "product"] },
  { title: "Bag & account", description: "Labels on the purchase and customer pages.", keys: ["cart", "checkout", "auth", "account"] },
  { title: "Content", description: "Editorial, help and legal pages.", keys: ["about", "guide", "faqs", "contact", "shipping_returns", "privacy", "terms"] },
];

const routeOf = (key: string) => DEFAULT_CATALOG.pages.find((p) => p.key === key)?.route ?? "/";

function PageCard({ page }: { page: PageLayoutSummary }) {
  const route = routeOf(page.key);
  return (
    <Card className="group relative flex flex-col p-5 transition hover:border-[#d9cfbc] hover:shadow-[0_10px_30px_rgba(11,11,11,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fbf8f2] text-[#b08d57]">
          <LayoutTemplate size={17} strokeWidth={1.5} />
        </span>
        <LayoutStatusBadge publishedAt={page.published_at} hasChanges={page.has_unpublished_changes} />
      </div>
      <h3 className="mt-4 font-[family-name:var(--font-cms-display)] text-[22px] leading-tight text-[#0b0b0b]">
        <Link href={`/admin/page-builder/${page.key}`} className="after:absolute after:inset-0 after:rounded-xl focus:outline-none">
          {page.name}
        </Link>
      </h3>
      {page.description ? <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6b6458]">{page.description}</p> : null}
      <p className="mt-3 font-mono text-xs text-[#8a6a35]">{route}</p>
      <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#ece4d4] pt-4 text-xs text-[#8F8676]" style={{ marginTop: "1.25rem" }}>
        <span>
          {page.published_at ? (
            <>
              Published {formatWhen(page.published_at)}
              <br />
              {page.published_by_name ? `by ${page.published_by_name}` : "by the system"}
            </>
          ) : (
            "Not published yet"
          )}
        </span>
        <span className="flex items-center gap-3">
          <span>{page.section_count ? `${page.section_count} section${page.section_count === 1 ? "" : "s"}` : "Labels"}</span>
          <a
            href={liveHref(route)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${page.name} on the site`}
            className="relative z-10 grid h-8 w-8 place-items-center rounded-full border border-[#ece4d4] text-[#6b6458] hover:border-[#b08d57] hover:text-[#0b0b0b]"
          >
            <ArrowUpRight size={14} />
          </a>
        </span>
      </div>
    </Card>
  );
}

/** Admin › Page Builder: every storefront page the builder manages, with its publish status. */
export default function PageBuilderPage() {
  const dispatch = useAppDispatch();
  const { pages, isPagesLoading, error } = useAppSelector(selectPageBuilder);

  useEffect(() => {
    void dispatch(fetchPageLayoutList());
  }, [dispatch]);

  const known = new Set(GROUPS.flatMap((g) => g.keys));
  const groups = [...GROUPS, { title: "More pages", description: "", keys: pages.filter((p) => !known.has(p.key)).map((p) => p.key) }]
    .map((group) => ({ ...group, pages: group.keys.map((key) => pages.find((p) => p.key === key)).filter((p): p is PageLayoutSummary => Boolean(p)) }))
    .filter((group) => group.pages.length);
  const pending = pages.filter((p) => p.has_unpublished_changes).length;

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title="Page Builder"
        description="Edit storefront pages visually: sections, texts, order and visibility. Save drafts, preview them on desktop, tablet and mobile, and publish without a redeploy."
      />
      {error ? <Alert>{error}</Alert> : null}
      {isPagesLoading && !pages.length ? (
        <Spinner label="Loading pages" />
      ) : !pages.length ? (
        <EmptyState title="No pages yet" description="Run the page-layout seed on the API (npm run seed:page-layouts) to create the storefront pages." />
      ) : (
        <div className="space-y-12 pb-10">
          {pending ? (
            <p className="text-sm text-[#8a6a35]">
              {pending} page{pending === 1 ? " has" : "s have"} unpublished changes.
            </p>
          ) : null}
          {groups.map((group) => (
            <section key={group.title}>
              <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-[11px] font-medium uppercase tracking-[0.32em] text-[#8a6a35]">{group.title}</h2>
                {group.description ? <p className="text-sm text-[#8F8676]">{group.description}</p> : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {group.pages.map((page) => (
                  <PageCard key={page.key} page={page} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
