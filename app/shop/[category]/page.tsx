"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import ProductListing from "@/components/store/ProductListing";
import { fetchCategoryBySlug, selectCurrentCategory } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useT } from "@/i18n/I18nProvider";

export default function CategoryPage() {
  const { category: slug } = useParams<{ category: string }>();
  const dispatch = useAppDispatch();
  const category = useAppSelector(selectCurrentCategory);
  const t = useT("storefront");

  useEffect(() => {
    if (slug && slug !== "all") void dispatch(fetchCategoryBySlug(slug));
  }, [dispatch, slug]);

  if (slug === "all") {
    return (
      <ProductListing
        layoutKey="shop"
        eyebrow={t("listing.the_collection", "The collection")}
        title={t("header.all_fragrances", "All fragrances")}
        breadcrumbs={[{ label: t("nav.shop", "Shop") }]}
      />
    );
  }

  const current = category?.slug === slug ? category : null;
  return (
    <ProductListing
      key={slug}
      layoutKey="shop"
      lockTitle
      eyebrow={t("listing.category", "Category")}
      title={current?.name ?? " "}
      description={current?.description}
      fixed={{ category: slug }}
      showCategoryFilter={false}
      breadcrumbs={[{ label: t("nav.shop", "Shop"), href: "/shop" }, { label: current?.name ?? "…" }]}
    />
  );
}
