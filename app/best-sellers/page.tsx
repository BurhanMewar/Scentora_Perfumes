"use client";

import ProductListing from "@/components/store/ProductListing";
import { useT } from "@/i18n/I18nProvider";

export default function BestSellersPage() {
  const t = useT("storefront");
  return (
    <ProductListing
      layoutKey="best_sellers"
      eyebrow={t("nav.best_sellers_short", "Best sellers")}
      title={t("header.the_signatures", "The signatures")}
      description={t("listing.best_sellers_description", "The fragrances our clients return to, again and again.")}
      fixed={{ best_seller: true }}
      breadcrumbs={[{ label: t("nav.best_sellers_short", "Best sellers") }]}
    />
  );
}
