"use client";

import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchBrands,
  fetchCategories,
  fetchMoreProducts,
  fetchProducts,
  selectBrands,
  selectCategories,
  selectProducts,
  selectProductsIsLoading,
  selectProductsIsLoadingMore,
  selectProductsMeta,
} from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useMounted } from "@/components/ui/useMounted";
import type { ProductQuery, ProductSort } from "@/types/models";
import Select from "@/components/ui/Select";
import InfiniteLoader from "./InfiniteLoader";
import StoreBreadcrumbs, { type Crumb } from "./StoreBreadcrumbs";
import ProductCard from "./ProductCard";
import { EmptyState, PageTitle, Skeleton, sf } from "./ui";
import { useOverlay } from "./useOverlay";
import PageSections from "@/components/page-builder/PageSections";
import { PageHeaderSection } from "@/components/page-builder/sections/ContentSections";
import { PageSectionsContext } from "@/components/page-builder/sections/shared";
import { usePageLayout, usePageTexts } from "@/components/page-builder/usePageLayout";
import { defaultPageContent } from "@/components/page-builder/catalog";
import { useT } from "@/i18n/I18nProvider";

const SORTS: ProductSort[] = ["newest", "price_asc", "price_desc", "name"];
const PAGE_SIZE = 12;

/**
 * The product grid used by Shop, category, brand, collection and best-seller pages.
 * `fixed` filters (e.g. { brand: "scentub" }) are locked; the rest are chosen by the shopper.
 */
export default function ProductListing({
  eyebrow,
  title,
  description,
  fixed = {},
  showCategoryFilter = true,
  showBrandFilter = true,
  initialSearch,
  hero,
  breadcrumbs,
  layoutKey,
  lockTitle = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  fixed?: ProductQuery;
  showCategoryFilter?: boolean;
  showBrandFilter?: boolean;
  initialSearch?: string;
  hero?: ReactNode;
  /** Trail after "Home" (the last item is this page). */
  breadcrumbs?: Crumb[];
  /**
   * Page-builder layout (shop, brand, collection, best_sellers): its page_header sets the title band
   * (values left at the catalog default keep the props above), other sections render above / below the grid,
   * and its texts label the sort, count and empty state.
   */
  layoutKey?: string;
  /** Keep `title` / `description` even if the layout's page_header changes them (search, category pages). */
  lockTitle?: boolean;
}) {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectProducts);
  const meta = useAppSelector(selectProductsMeta);
  const isLoading = useAppSelector(selectProductsIsLoading);
  const isLoadingMore = useAppSelector(selectProductsIsLoadingMore);
  const categories = useAppSelector(selectCategories);
  const brands = useAppSelector(selectBrands);
  const [sort, setSort] = useState<ProductSort>("newest");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  // The query whose next page failed to load: auto-loading pauses until the shopper retries or changes filters.
  const [failedQuery, setFailedQuery] = useState<ProductQuery | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const fixedKey = JSON.stringify(fixed);
  const layout = usePageLayout(layoutKey ?? "shop");
  const tt = usePageTexts(layoutKey ?? "shop");
  const ts = useT("storefront");
  const builtInSorts: Record<ProductSort, string> = {
    newest: ts("listing.sort_newest", "Newest"),
    price_asc: ts("listing.sort_price_asc", "Price: low to high"),
    price_desc: ts("listing.sort_price_desc", "Price: high to low"),
    name: ts("listing.sort_name", "Name A–Z"),
  };
  const t = (key: string, builtIn: string, vars?: Record<string, string | number>) =>
    layoutKey ? tt(key, builtIn, vars) : builtIn.replace(/\{(\w+)\}/g, (match, name: string) => String(vars?.[name] ?? match));
  const sections = layoutKey ? layout.sections : [];
  const headerIndex = sections.findIndex((section) => section.type === "page_header");
  const headerSection = headerIndex >= 0 ? sections[headerIndex] : null;
  const sectionsAbove = headerIndex > 0 ? sections.slice(0, headerIndex) : [];
  const sectionsBelow = sections.slice(headerIndex + 1);
  const sorts = SORTS.map((value) => ({
    value,
    label: t({ newest: "sort_newest", price_asc: "sort_price_asc", price_desc: "sort_price_desc", name: "sort_name" }[value], builtInSorts[value]),
  }));

  useEffect(() => {
    if (!categories.length) void dispatch(fetchCategories());
    if (!brands.length) void dispatch(fetchBrands());
  }, [dispatch, categories.length, brands.length]);

  // Filters, sort and search define the list; changing any of them starts again from page 1.
  const query = useMemo<ProductQuery>(
    () => ({
      limit: PAGE_SIZE,
      sort,
      ...(category ? { category } : {}),
      ...(brand ? { brand } : {}),
      ...(initialSearch ? { search: initialSearch } : {}),
      ...JSON.parse(fixedKey),
    }),
    [sort, category, brand, initialSearch, fixedKey],
  );

  useEffect(() => {
    void dispatch(fetchProducts({ ...query, page: 1 }));
  }, [dispatch, query]);

  function loadMore() {
    if (!meta?.hasNextPage || isLoading || isLoadingMore) return;
    setFailedQuery(null);
    void dispatch(fetchMoreProducts({ ...query, page: meta.page + 1 })).then((r) => setFailedQuery(r.meta.requestStatus === "rejected" ? query : null));
  }

  // Categories/brands may already be in the store (fetched by the header) when this Suspense boundary
  // hydrates; render them only after mount so the first client render matches the server HTML.
  const mounted = useMounted();
  const topCategories = mounted ? categories.filter((c) => !c.parent_category_id) : [];
  const categoryLabel = (name: string) => name.replace(/(Fragrances|Scents)$/, "").replace("'s", "").trim();
  const brandOptions = mounted ? brands.map((b) => ({ value: b.slug, label: b.name })) : [];
  const showBrands = showBrandFilter && mounted && brands.length > 1;
  const activeFilters = (category ? 1 : 0) + (brand ? 1 : 0);
  const count = meta ? t("results_count", ts("listing.results_count", "{count} fragrances"), { count: meta.totalItems }) : "";
  const sortSelect = (className: string) => (
    <Select<ProductSort>
      size="sm"
      aria-label={t("sort_label", ts("listing.sort_label", "Sort by"))}
      value={sort}
      onChange={(value) => setSort(value || "newest")}
      options={sorts}
      className={className}
      triggerClassName="rounded-full bg-white/80"
    />
  );

  return (
    <main>
      {sectionsAbove.length ? <PageSections sections={sectionsAbove} pageKey={layoutKey!} /> : null}
      {headerSection && !hero ? (
        <PageSectionsContext.Provider
          value={{ pageKey: layoutKey!, breadcrumbs, builtInHeader: { eyebrow, title: title.trim(), description, locked: lockTitle } }}
        >
          <PageHeaderSection
            settings={headerSection.settings}
            defaults={layout.source === "default" ? headerSection.settings : defaultHeaderSettings(layoutKey!)}
          />
        </PageSectionsContext.Provider>
      ) : hero ? (
        <>
          {breadcrumbs ? <StoreBreadcrumbs items={breadcrumbs} contained /> : null}
          {hero}
        </>
      ) : (
        <section className={sf.container}>
          {breadcrumbs ? <StoreBreadcrumbs items={breadcrumbs} className="pt-5" /> : null}
          <PageTitle center eyebrow={eyebrow} title={title} description={description} className="py-10 sm:py-12" />
        </section>
      )}

      <div className={sf.container}>
        {/* Pinned under the floating header so only the grid moves (plain page scroll, no nested scroller). */}
        <div className="sticky top-[calc(var(--header-h,84px)+4px)] z-30 lg:top-[calc(var(--header-h,96px)+6px)]">
          {/* desktop / tablet bar */}
          <div className="sf-glass hidden items-center justify-between gap-4 rounded-full bg-[rgba(255,253,248,0.82)] py-2 ps-2 pe-3 md:flex">
            <div className="sf-scrollbar-none flex min-w-0 gap-1.5 overflow-x-auto">
              {showCategoryFilter ? (
                <>
                  <button type="button" className={sf.chip} aria-pressed={!category} onClick={() => setCategory("")}>
                    {ts("listing.filter_all", "All")}
                  </button>
                  {topCategories.map((c) => (
                    <button key={c.id} type="button" className={sf.chip} aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)}>
                      {categoryLabel(c.name)}
                    </button>
                  ))}
                </>
              ) : (
                <span className="px-3 text-[13px] text-[#5E5A52]">{count}</span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[13px]">
              {showCategoryFilter ? <span className="hidden text-[#5E5A52] lg:inline">{count}</span> : null}
              {showBrands ? (
                <Select
                  size="sm"
                  aria-label={ts("listing.filter_by_brand", "Filter by brand")}
                  clearable
                  placeholder={t("filter_brand", ts("header.all_brands", "All brands"))}
                  value={brand}
                  onChange={(value) => setBrand(value)}
                  options={brandOptions}
                  className="w-44"
                  triggerClassName="rounded-full bg-white/80"
                />
              ) : null}
              {sortSelect("w-48")}
            </div>
          </div>

          {/* mobile bar: filters open a bottom sheet, sort is a compact select */}
          <div className="sf-glass flex items-center gap-2 rounded-full bg-[rgba(255,253,248,0.88)] p-1.5 md:hidden">
            {showCategoryFilter || showBrands ? (
              <button type="button" onClick={() => setSheetOpen(true)} aria-haspopup="dialog" className="sf-chip h-11 shrink-0 border-[#D9C08A] bg-white">
                <SlidersHorizontal size={14} strokeWidth={1.6} aria-hidden="true" />
                {ts("listing.filters", "Filters")}
                {activeFilters ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#B08D57] px-1 text-[10px] tracking-normal text-white">{activeFilters}</span> : null}
              </button>
            ) : null}
            <span className="min-w-0 flex-1 truncate px-1 text-center text-[12px] text-[#5E5A52]">{count}</span>
            {sortSelect("w-[150px] shrink-0")}
          </div>
        </div>

        {isLoading && !products.length ? (
          <div className={`${GRID} py-8 sm:py-10`} aria-busy="true">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="sf-glass rounded-[22px] p-2.5">
                <Skeleton className="aspect-[4/5] w-full" />
                <Skeleton className="mx-auto mt-3 h-3 w-1/3" />
                <Skeleton className="mx-auto mt-2 h-4 w-2/3" />
                <Skeleton className="mx-auto mt-2 mb-2 h-3 w-1/4" />
              </div>
            ))}
            <span className="sr-only" role="status">
              {ts("listing.loading", "Loading fragrances")}
            </span>
          </div>
        ) : products.length ? (
          <div className={`${GRID} py-8 transition-opacity sm:py-10 ${isLoading ? "opacity-60" : ""}`}>
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="sf-glass mt-8 rounded-[28px]">
            <EmptyState
              title={t("empty_title", ts("listing.empty_title", "Nothing here yet"))}
              body={t("empty_body", ts("listing.empty_body", "Try another filter, or explore the full collection."))}
              action={
                activeFilters ? (
                  <button
                    type="button"
                    className={sf.btnSecondary}
                    onClick={() => {
                      setCategory("");
                      setBrand("");
                    }}
                  >
                    {ts("listing.clear_filters", "Clear filters")}
                  </button>
                ) : (
                  <Link href="/shop" className={sf.btnPrimary}>
                    {ts("listing.explore_collection", "Explore the collection")}
                  </Link>
                )
              }
            />
          </div>
        )}

        {products.length ? (
          <div className="pb-10">
            <InfiniteLoader
              hasMore={Boolean(meta?.hasNextPage)}
              paused={failedQuery === query}
              isLoading={isLoadingMore}
              onLoadMore={loadMore}
              total={meta?.totalItems}
              shown={products.length}
              noun={ts("listing.noun_fragrances", "fragrances")}
            />
          </div>
        ) : null}
      </div>
      {sectionsBelow.length ? (
        <div className="pb-6">
          <PageSections sections={sectionsBelow} pageKey={layoutKey!} />
        </div>
      ) : null}

      {sheetOpen ? (
        <FilterSheet
          categories={showCategoryFilter ? topCategories.map((c) => ({ value: c.slug, label: categoryLabel(c.name) })) : []}
          brands={showBrands ? brandOptions : []}
          category={category}
          brand={brand}
          allLabel={ts("listing.filter_all", "All")}
          allBrandsLabel={t("filter_brand", ts("header.all_brands", "All brands"))}
          onApply={(next) => {
            setCategory(next.category);
            setBrand(next.brand);
            setSheetOpen(false);
          }}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </main>
  );
}

/** Product grid: 2 columns on phones, 3 on tablets, 4 from 1280px, 5 from 1536px. */
export const GRID = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

/** Mobile filters as a bottom sheet: choose, then Apply (changes nothing until applied). */
function FilterSheet({
  categories,
  brands,
  category,
  brand,
  allLabel,
  allBrandsLabel,
  onApply,
  onClose,
}: {
  categories: { value: string; label: string }[];
  brands: { value: string; label: string }[];
  category: string;
  brand: string;
  allLabel: string;
  allBrandsLabel: string;
  onApply: (next: { category: string; brand: string }) => void;
  onClose: () => void;
}) {
  const t = useT("storefront");
  const [draft, setDraft] = useState({ category, brand });
  const panel = useRef<HTMLDivElement | null>(null);
  useOverlay(panel, onClose);

  return (
    <div className="fixed inset-0 z-[55] md:hidden">
      <button type="button" tabIndex={-1} aria-label={t("listing.close_filters", "Close filters")} className="sf-anim-fade absolute inset-0 bg-[#2A2620]/35 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t("listing.filters", "Filters")}
        className="sf-glass-strong sf-anim-up absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-[28px] bg-[rgba(255,253,248,0.96)]"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-[#E2D6BF]" aria-hidden="true" />
        <div className="flex items-center justify-between px-5 pb-2 pt-3">
          <p className="sf-dot font-display text-[24px]">{t("listing.filters", "Filters")}</p>
          <button type="button" data-autofocus onClick={onClose} aria-label={t("listing.close_filters", "Close filters")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white">
            <X size={19} strokeWidth={1.4} />
          </button>
        </div>
        <div className="min-h-0 flex-auto space-y-6 overflow-y-auto overscroll-contain px-5 pb-4">
          {categories.length ? (
            <fieldset>
              <legend className="text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">{t("listing.category", "Category")}</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="sf-chip h-11" aria-pressed={!draft.category} onClick={() => setDraft((d) => ({ ...d, category: "" }))}>
                  {allLabel}
                </button>
                {categories.map((c) => (
                  <button key={c.value} type="button" className="sf-chip h-11" aria-pressed={draft.category === c.value} onClick={() => setDraft((d) => ({ ...d, category: c.value }))}>
                    {c.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
          {brands.length ? (
            <fieldset>
              <legend className="text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">{t("listing.brand", "Brand")}</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="sf-chip h-11" aria-pressed={!draft.brand} onClick={() => setDraft((d) => ({ ...d, brand: "" }))}>
                  {allBrandsLabel}
                </button>
                {brands.map((b) => (
                  <button key={b.value} type="button" className="sf-chip h-11" aria-pressed={draft.brand === b.value} onClick={() => setDraft((d) => ({ ...d, brand: b.value }))}>
                    {b.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
        </div>
        <div className="flex gap-3 border-t border-[#EFE5D2] px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
          <button type="button" className={`${sf.btnSecondary} flex-1 px-4`} onClick={() => setDraft({ category: "", brand: "" })}>
            {t("common.clear", "Clear")}
          </button>
          <button type="button" className={`${sf.btnPrimary} flex-[2] px-4`} onClick={() => onApply(draft)}>
            {t("common.apply", "Apply")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The page_header settings of a listing layout's catalog default (to tell untouched values from edits). */
function defaultHeaderSettings(key: string) {
  return defaultPageContent(key).sections.find((section) => section.type === "page_header")?.settings;
}
