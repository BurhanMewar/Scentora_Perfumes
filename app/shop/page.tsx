"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ProductListing from "@/components/store/ProductListing";
import { useMoney } from "@/components/store/useMoney";
import { useT } from "@/i18n/I18nProvider";
import type { ProductQuery } from "@/types/models";

/** A non-negative price from the query string (e.g. "Shop by price" tiles link to /shop?max_price=10), else undefined. */
function priceParam(value: string | null): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

function Shop() {
  const params = useSearchParams();
  const search = params.get("search") ?? undefined;
  const minPrice = priceParam(params.get("min_price"));
  const maxPrice = priceParam(params.get("max_price"));
  const t = useT("storefront");
  const money = useMoney();

  const priceFilter: ProductQuery = {
    ...(minPrice !== undefined ? { min_price: minPrice } : {}),
    ...(maxPrice !== undefined ? { max_price: maxPrice } : {}),
  };
  const priceLabel =
    minPrice !== undefined && maxPrice !== undefined
      ? t("listing.price_between", "{min} – {max}", { min: money(minPrice), max: money(maxPrice) })
      : maxPrice !== undefined
        ? t("listing.price_under", "Under {price}", { price: money(maxPrice) })
        : minPrice !== undefined
          ? t("listing.price_from", "From {price}", { price: money(minPrice) })
          : null;

  const shopCrumb = { label: t("nav.shop", "Shop"), href: "/shop" };
  const eyebrow = search ? t("listing.search_eyebrow", "Search") : priceLabel ? t("listing.price_eyebrow", "Shop by price") : t("listing.the_collection", "The collection");
  const title = search ? t("listing.search_title", "“{query}”", { query: search }) : (priceLabel ?? t("header.all_fragrances", "All fragrances"));
  const breadcrumbs = search
    ? [shopCrumb, { label: t("listing.search_crumb", "Search “{query}”", { query: search }) }]
    : priceLabel
      ? [shopCrumb, { label: priceLabel }]
      : [{ label: t("nav.shop", "Shop") }];

  return (
    <ProductListing
      key={`${search ?? "all"}|${minPrice ?? ""}|${maxPrice ?? ""}`}
      layoutKey="shop"
      lockTitle={Boolean(search || priceLabel)}
      eyebrow={eyebrow}
      title={title}
      description={search || priceLabel ? undefined : t("listing.shop_description", "Oud, amber, florals and woods. Every Scentub composition in one place.")}
      initialSearch={search}
      fixed={priceLabel ? priceFilter : undefined}
      breadcrumbs={breadcrumbs}
    />
  );
}

export default function ShopPage() {
  return (
    <Suspense>
      <Shop />
    </Suspense>
  );
}
