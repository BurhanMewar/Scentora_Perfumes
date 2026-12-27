"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import ProductListing from "@/components/store/ProductListing";
import { fetchCategoryBySlug, selectCurrentCategory } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function CategoryPage() {
  const { category: slug } = useParams<{ category: string }>();
  const dispatch = useAppDispatch();
  const category = useAppSelector(selectCurrentCategory);

  useEffect(() => {
    if (slug && slug !== "all") void dispatch(fetchCategoryBySlug(slug));
  }, [dispatch, slug]);

  if (slug === "all") return <ProductListing layoutKey="shop" eyebrow="The collection" title="All fragrances" breadcrumbs={[{ label: "Shop" }]} />;

  const current = category?.slug === slug ? category : null;
  return (
    <ProductListing
      key={slug}
      layoutKey="shop"
      lockTitle
      eyebrow="Category"
      title={current?.name ?? " "}
      description={current?.description}
      fixed={{ category: slug }}
      showCategoryFilter={false}
      breadcrumbs={[{ label: "Shop", href: "/shop" }, { label: current?.name ?? "…" }]}
    />
  );
}
