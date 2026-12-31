"use client";

import { ArrowUpRight, LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { type Msg, msg, tm, useAdminT } from "@/components/admin/i18n";
import { formatWhen, LayoutStatusBadge, liveHref } from "@/components/admin/page-builder/status";
import { Alert, Card, EmptyState, PageHeader, Spinner } from "@/components/admin/ui";
import { DEFAULT_CATALOG } from "@/components/page-builder/catalog";
import { fetchPageLayoutList, selectPageBuilder } from "@/slice/PageBuilderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageLayoutSummary } from "@/types/models";

/** How the pages are grouped on this screen (any key not listed falls into "More pages"). */
const GROUPS: { id: string; title: Msg; description: Msg | null; keys: string[] }[] = [
  { id: "global", title: msg("page_builder.group.everywhere", "Everywhere"), description: msg("page_builder.group.everywhere_desc", "Shared by every storefront page."), keys: ["global"] },
  { id: "shopping", title: msg("page_builder.group.shopping", "Shopping"), description: msg("page_builder.group.shopping_desc", "The landing page, listings and the product page."), keys: ["home", "shop", "brand", "collection", "best_sellers", "product"] },
  { id: "account", title: msg("page_builder.group.account", "Bag & account"), description: msg("page_builder.group.account_desc", "Labels on the purchase and customer pages."), keys: ["cart", "checkout", "auth", "account"] },
  { id: "content", title: msg("page_builder.group.content", "Content"), description: msg("page_builder.group.content_desc", "Editorial, help and legal pages."), keys: ["about", "guide", "faqs", "contact", "shipping_returns", "privacy", "terms"] },
];
const MORE_PAGES = msg("page_builder.group.more", "More pages");

const routeOf = (key: string) => DEFAULT_CATALOG.pages.find((p) => p.key === key)?.route ?? "/";

function PageCard({ page }: { page: PageLayoutSummary }) {
  const t = useAdminT();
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
              {t("page_builder.published_when", "Published {when}", { when: formatWhen(page.published_at) })}
              <br />
              {page.published_by_name ? t("page_builder.by_name", "by {name}", { name: page.published_by_name }) : t("page_builder.by_system", "by the system")}
            </>
          ) : (
            t("page_builder.not_published", "Not published yet")
          )}
        </span>
        <span className="flex items-center gap-3">
          <span>{page.section_count
              ? page.section_count === 1
                ? t("page_builder.sections_one", "1 section")
                : t("page_builder.sections_many", "{count} sections", { count: page.section_count })
              : t("page_builder.labels_only", "Labels")}</span>
          <a
            href={liveHref(route)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("page_builder.view_on_site", "View {name} on the site", { name: page.name })}
            className="relative z-10 grid h-8 w-8 place-items-center rounded-full border border-[#ece4d4] text-[#6b6458] hover:border-[#b08d57] hover:text-[#0b0b0b]"
          >
            <ArrowUpRight size={14} className="rtl:-scale-x-100" />
          </a>
        </span>
      </div>
    </Card>
  );
}

/** Admin › Page Builder: every storefront page the builder manages, with its publish status. */
export default function PageBuilderPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { pages, isPagesLoading, error } = useAppSelector(selectPageBuilder);

  useEffect(() => {
    void dispatch(fetchPageLayoutList());
  }, [dispatch]);

  const known = new Set(GROUPS.flatMap((g) => g.keys));
  const groups = [...GROUPS, { id: "more", title: MORE_PAGES, description: null, keys: pages.filter((p) => !known.has(p.key)).map((p) => p.key) }]
    .map((group) => ({ ...group, pages: group.keys.map((key) => pages.find((p) => p.key === key)).filter((p): p is PageLayoutSummary => Boolean(p)) }))
    .filter((group) => group.pages.length);
  const pending = pages.filter((p) => p.has_unpublished_changes).length;

  return (
    <>
      <PageHeader
        eyebrow={t("nav.task.content", "Content")}
        title={t("nav.task.page_builder", "Page Builder")}
        description={t("page_builder.list.description", "Edit storefront pages visually: sections, texts, order and visibility. Save drafts, preview them on desktop, tablet and mobile, and publish without a redeploy.")}
      />
      {error ? <Alert>{error}</Alert> : null}
      {isPagesLoading && !pages.length ? (
        <Spinner label={t("page_builder.list.loading", "Loading pages")} />
      ) : !pages.length ? (
        <EmptyState title={t("page_builder.list.empty", "No pages yet")} description={t("page_builder.list.empty_desc", "Run the page-layout seed on the API (npm run seed:page-layouts) to create the storefront pages.")} />
      ) : (
        <div className="space-y-12 pb-10">
          {pending ? (
            <p className="text-sm text-[#8a6a35]">
              {pending === 1 ? t("page_builder.list.pending_one", "1 page has unpublished changes.") : t("page_builder.list.pending_many", "{count} pages have unpublished changes.", { count: pending })}
            </p>
          ) : null}
          {groups.map((group) => (
            <section key={group.id}>
              <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-[11px] font-medium uppercase tracking-[0.32em] text-[#8a6a35]">{tm(t, group.title)}</h2>
                {group.description ? <p className="text-sm text-[#8F8676]">{tm(t, group.description)}</p> : null}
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
