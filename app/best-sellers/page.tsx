"use client";

import ProductListing from "@/components/store/ProductListing";

export default function BestSellersPage() {
  return (
    <ProductListing
      layoutKey="best_sellers"
      eyebrow="Best sellers"
      title="The signatures"
      description="The fragrances our clients return to, again and again."
      fixed={{ best_seller: true }}
      breadcrumbs={[{ label: "Best sellers" }]}
    />
  );
}
