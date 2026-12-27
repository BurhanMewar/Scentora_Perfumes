"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ProductListing from "@/components/store/ProductListing";

function Shop() {
  const search = useSearchParams().get("search") ?? undefined;
  return (
    <ProductListing
      key={search ?? "all"}
      layoutKey="shop"
      lockTitle={Boolean(search)}
      eyebrow={search ? "Search" : "The collection"}
      title={search ? `“${search}”` : "All fragrances"}
      description={search ? undefined : "Oud, amber, florals and woods. Every Scentora composition in one place."}
      initialSearch={search}
      breadcrumbs={search ? [{ label: "Shop", href: "/shop" }, { label: `Search “${search}”` }] : [{ label: "Shop" }]}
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
