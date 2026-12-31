"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import ProductListing from "@/components/store/ProductListing";
import { fetchBrandBySlug, selectCurrentBrand } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useT } from "@/i18n/I18nProvider";

export default function BrandPage() {
  const { slug } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();
  const brand = useAppSelector(selectCurrentBrand);
  const t = useT("storefront");

  useEffect(() => {
    void dispatch(fetchBrandBySlug(slug));
  }, [dispatch, slug]);

  const current = brand?.slug === slug ? brand : null;
  return (
    <ProductListing
      key={slug}
      layoutKey="brand"
      eyebrow={t("listing.brand", "Brand")}
      title={current?.name ?? " "}
      description={current?.description}
      fixed={{ brand: slug }}
      showBrandFilter={false}
      breadcrumbs={[{ label: t("nav.brands", "Brands"), href: "/brands" }, { label: current?.name ?? "…" }]}
    />
  );
}
