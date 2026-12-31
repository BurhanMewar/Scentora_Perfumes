"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ProductListing from "@/components/store/ProductListing";
import { useT } from "@/i18n/I18nProvider";

function Shop() {
  const search = useSearchParams().get("search") ?? undefined;
  const t = useT("storefront");
  return (
    <ProductListing
      key={search ?? "all"}
      layoutKey="shop"
      lockTitle={Boolean(search)}
      eyebrow={search ? t("listing.search_eyebrow", "Search") : t("listing.the_collection", "The collection")}
      title={search ? t("listing.search_title", "“{query}”", { query: search }) : t("header.all_fragrances", "All fragrances")}
      description={search ? undefined : t("listing.shop_description", "Oud, amber, florals and woods. Every Scentub composition in one place.")}
      initialSearch={search}
      breadcrumbs={
        search
          ? [{ label: t("nav.shop", "Shop"), href: "/shop" }, { label: t("listing.search_crumb", "Search “{query}”", { query: search }) }]
          : [{ label: t("nav.shop", "Shop") }]
      }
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
