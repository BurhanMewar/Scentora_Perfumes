"use client";

import Link from "next/link";
import { useEffect } from "react";
import HorizontalRail from "@/components/store/HorizontalRail";
import ProductCard from "@/components/store/ProductCard";
import {
  fetchBrands,
  fetchCategories,
  fetchCollections,
  fetchSignatureProduct,
  selectBrands,
  selectCatalog,
  selectCollections,
  selectSignatureProduct,
  selectTopCategories,
} from "@/slice/CatalogSlice";
import { fetchSectionProducts, fetchSpotlightProduct, selectSectionProducts, selectSpotlightProduct } from "@/slice/PageLayoutSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageSettings } from "@/types/models";
import { useT } from "@/i18n/I18nProvider";
import { container, items, link, num, productSource, SectionTitle, sectionSpacing, SmartLink, str, usePageSectionsContext } from "./shared";

// ---- promise_strip ------------------------------------------------------------------------------------

export function PromiseStripSection({ settings }: { settings: PageSettings }) {
  const promises = items(settings, "items").map((item) => str(item, "text")).filter(Boolean);
  if (!promises.length) return null;
  const cols = promises.length >= 4 ? "md:grid-cols-4" : promises.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
  return (
    <section className={`${container} pt-5 sm:pt-6`}>
      <div className={`sf-glass grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl px-4 py-4 text-[11px] uppercase tracking-[0.16em] text-[#4A443B] sm:rounded-full sm:px-8 sm:text-[12px] sm:tracking-[0.2em] ${cols}`}>
        {promises.map((text, i) => (
          <span key={`${text}-${i}`} className="flex items-center justify-center gap-2 text-center">
            <svg viewBox="-6 -6 12 12" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="#B08D57" />
            </svg>
            {text}
          </span>
        ))}
      </div>
    </section>
  );
}

// ---- category_grid ------------------------------------------------------------------------------------

export function CategoryGridSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const categories = useAppSelector(selectTopCategories);
  const { isCategoriesLoading } = useAppSelector(selectCatalog);
  useEffect(() => {
    if (!categories.length) void dispatch(fetchCategories());
  }, [dispatch, categories.length]);

  // Loaded and empty: no section rather than a bare title.
  if (!categories.length && !isCategoriesLoading) return null;
  return (
    <section className={`${container} ${sectionSpacing}`}>
      <SectionTitle eyebrow={str(settings, "eyebrow")} title={str(settings, "title")} link={link(settings, "link")} />
      {categories.length ? (
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
          {categories.map((c) => (
            <Link key={c.id} href={`/shop/${c.slug}`} className="group relative block overflow-hidden rounded-[26px] bg-[#2A2620] shadow-[0_30px_60px_-34px_rgba(122,90,40,0.6)] transition duration-500 hover:-translate-y-1">
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image_url}
                  alt=""
                  className="aspect-[16/9] max-h-[320px] w-full object-cover opacity-90 sm:aspect-[4/3] transition duration-700 group-hover:scale-[1.05] group-hover:opacity-100"
                />
              ) : (
                <span aria-hidden="true" className="block aspect-[16/9] max-h-[320px] w-full bg-[radial-gradient(circle_at_30%_30%,#8A6A35,#2A2620_70%)] sm:aspect-[4/3]" />
              )}
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-[#0B0B0B]/45 px-5 py-4 text-white backdrop-blur-md">
                <span>
                  <span className="block font-display text-[24px] leading-tight">{c.name}</span>
                  <span className="mt-0.5 block text-[10px] uppercase tracking-[0.24em] text-[#E9D9B6]">
                    {t("listing.results_count", "{count} fragrances", { count: c.product_count })}
                  </span>
                </span>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 transition group-hover:bg-[#E9D9B6] group-hover:text-[#0B0B0B]" aria-hidden="true">
                  <span className="inline-block rtl:-scale-x-100">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="aspect-[4/3] max-h-[320px] animate-pulse rounded-[26px] bg-white/55" />
          ))}
        </div>
      )}
    </section>
  );
}

// ---- product_carousel ---------------------------------------------------------------------------------

export function ProductCarouselSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const { product } = usePageSectionsContext();
  const source = productSource(settings, "products");
  const context = source?.source === "related" ? { productId: product?.id ?? null, categorySlug: product?.category?.slug ?? null } : undefined;
  const products = useAppSelector((state) => (source ? selectSectionProducts(state, source, context) : undefined));
  const sourceKey = JSON.stringify([source, context]);

  useEffect(() => {
    const [s, c] = JSON.parse(sourceKey) as [typeof source, typeof context];
    if (s) void dispatch(fetchSectionProducts({ source: s, context: c }));
  }, [dispatch, sourceKey]);

  if (!source) return null;
  // Nothing to show (e.g. an empty category): drop the whole section rather than leave a bare title.
  if (products && !products.length) return null;
  const limit = source.limit;
  const scroll = str(settings, "layout") === "scroll";

  return (
    <section className={`${container} ${sectionSpacing}`}>
      <SectionTitle eyebrow={str(settings, "eyebrow")} title={str(settings, "title")} link={link(settings, "link")} />
      {!products ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: Math.min(limit, 4) }, (_, i) => (
            <div key={i} className="aspect-[3/5] animate-pulse rounded-[22px] bg-white/55" />
          ))}
        </div>
      ) : scroll ? (
        <HorizontalRail label={str(settings, "title") || t("catalog.products", "Products")}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </HorizontalRail>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}

// ---- brand_grid ---------------------------------------------------------------------------------------

export function BrandGridSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const brands = useAppSelector(selectBrands);
  useEffect(() => {
    if (!brands.length) void dispatch(fetchBrands());
  }, [dispatch, brands.length]);

  const shown = brands.slice(0, num(settings, "limit", 12));
  if (!shown.length) return null;
  return (
    <section className={`${container} ${sectionSpacing}`}>
      <SectionTitle eyebrow={str(settings, "eyebrow")} title={str(settings, "title")} link={link(settings, "link")} />
      <HorizontalRail label={str(settings, "title") || t("nav.brands", "Brands")} itemClassName="w-[46%] sm:w-[31%] lg:w-[15.5%]">
        {shown.map((b) => (
          <Link key={b.id} href={`/brands/${b.slug}`} className="sf-glass flex h-full min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl p-5 text-center transition hover:-translate-y-0.5 hover:bg-white/80">
            {b.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.logo_url} alt="" className="h-10 w-auto max-w-[70%] object-contain" />
            ) : null}
            <span className="font-display text-[16px] uppercase tracking-[0.14em]">{b.name}</span>
            <span className="rounded-full bg-[#F6EEDD] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-[#7A5A28]">
              {t("listing.results_count", "{count} fragrances", { count: b.product_count })}
            </span>
          </Link>
        ))}
      </HorizontalRail>
    </section>
  );
}

// ---- collection_grid ----------------------------------------------------------------------------------

export function CollectionGridSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const collections = useAppSelector(selectCollections);
  useEffect(() => {
    if (!collections.length) void dispatch(fetchCollections());
  }, [dispatch, collections.length]);

  const shown = collections.filter((c) => c.slug !== "all").slice(0, num(settings, "limit", 2));
  if (!shown.length) return null;
  const cols = shown.length === 1 ? "" : shown.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
  return (
    <section className={sectionSpacing}>
      <div className={container}>
        <SectionTitle eyebrow={str(settings, "eyebrow")} title={str(settings, "title")} link={link(settings, "link")} />
      </div>
      <div className={`${container} grid gap-4 sm:gap-5 ${cols}`}>
        {shown.map((c) => (
          <Link key={c.id} href={`/collections/${c.slug}`} className="group relative block h-[260px] overflow-hidden rounded-[28px] bg-[#2A2620] shadow-[0_30px_60px_-34px_rgba(122,90,40,0.6)] sm:h-[320px]">
            {c.image_url ?? c.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.image_url ?? c.images[0]} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-[1.03]" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-7 px-6 text-center text-white">
              <p className="text-[10px] uppercase tracking-[0.4em] text-[#E9D9B6]">{t("listing.collection", "Collection")}</p>
              <p className="mt-2 font-display text-[30px] leading-tight sm:text-[34px]">{c.name.replace(" Collection", "")}</p>
              <span className="mt-5 inline-flex h-11 items-center rounded-full border border-[#E9D9B6]/70 bg-white/10 px-6 text-[10px] uppercase tracking-[0.28em] backdrop-blur transition group-hover:bg-[#E9D9B6] group-hover:text-[#0B0B0B]">{t("common.explore", "Explore")}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ---- spotlight ----------------------------------------------------------------------------------------

export function SpotlightSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const noteLabels = [t("product.note_top", "Top"), t("product.note_heart", "Heart"), t("product.note_base", "Base")];
  const slug = str(settings, "product") || "featured";
  const featured = slug === "featured";
  // "featured" is the home page's signature product (CatalogSlice); a slug is loaded on its own.
  const signature = useAppSelector(selectSignatureProduct);
  const { isSignatureLoading } = useAppSelector(selectCatalog);
  const bySlug = useAppSelector((state) => selectSpotlightProduct(state, slug));
  const product = featured ? (signature ?? (isSignatureLoading ? undefined : null)) : bySlug;

  useEffect(() => {
    if (featured) void dispatch(fetchSignatureProduct());
    else void dispatch(fetchSpotlightProduct(slug));
  }, [dispatch, slug, featured]);

  if (product === undefined) {
    return (
      <section className={`${container} ${sectionSpacing}`}>
        <div className="min-h-[360px] animate-pulse rounded-[28px] bg-white/55" />
      </section>
    );
  }

  const primary = product ? [...product.images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)[0] : undefined;
  const image = str(settings, "image") || primary?.image_url || "";
  const alt = str(settings, "image_alt") || primary?.alt_text || product?.name || "";
  // Title: the override (+ emphasis) or the product name split into "first <em>rest</em>".
  const override = str(settings, "title");
  const [first, ...rest] = (override || product?.name || "").split(" ");
  const title = override ? override : first;
  const emphasis = override ? str(settings, "title_emphasis") : rest.join(" ");
  if (!title && !emphasis) return null;
  const body = str(settings, "body") || product?.description || "";
  const notes = product?.notes.slice(0, 3) ?? [];
  const eyebrow = str(settings, "eyebrow");
  const button = link(settings, "link") ?? (product ? { label: t("catalog.discover", "Discover"), href: `/products/${product.slug}` } : null);

  return (
    <section className={`${container} ${sectionSpacing}`}>
      <div className={`sf-glass-strong grid gap-2 overflow-hidden rounded-[28px] p-2 sm:p-3 ${image ? "md:grid-cols-2" : ""}`}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={alt} className="h-[280px] w-full rounded-[22px] bg-[#FBF8F2] object-cover sm:h-[380px] md:h-full md:max-h-[460px] md:min-h-[360px]" />
        ) : null}
        <div className="flex flex-col justify-center gap-5 p-5 sm:p-8 lg:p-12">
          {eyebrow ? (
            <p className="eyebrow">
              {eyebrow}
              {product?.brand ? ` · ${product.brand.name}` : ""}
            </p>
          ) : null}
          <h2 className="font-display text-[32px] font-normal leading-tight sm:text-[40px]">
            {title} {emphasis ? <em className="text-[#7A5A28]">{emphasis}</em> : null}
          </h2>
          {body ? <p className="line-clamp-4 max-w-md text-[14px] leading-relaxed text-muted">{body}</p> : null}
          {notes.length ? (
            <dl className="grid max-w-md gap-2 text-center" style={{ gridTemplateColumns: `repeat(${notes.length}, minmax(0, 1fr))` }}>
              {notes.map((note, i) => (
                <div key={note} className="rounded-2xl border border-[#EFE5D2] bg-[#FBF5EA]/80 px-2 py-3">
                  <dt className="text-[10px] uppercase tracking-[0.26em] text-gold-text">{noteLabels[i]}</dt>
                  <dd className="mt-1 font-display text-[16px]">{note}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {button ? (
            <SmartLink href={button.href} className="sf-btn sf-btn-primary w-fit">
              {button.label}
            </SmartLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}
