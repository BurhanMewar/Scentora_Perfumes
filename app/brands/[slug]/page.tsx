"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import ProductListing from "@/components/store/ProductListing";
import { fetchBrandBySlug, selectCurrentBrand } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function BrandPage() {
  const { slug } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();
  const brand = useAppSelector(selectCurrentBrand);

  useEffect(() => {
    void dispatch(fetchBrandBySlug(slug));
  }, [dispatch, slug]);

  const current = brand?.slug === slug ? brand : null;
  return (
    <ProductListing
      key={slug}
      layoutKey="brand"
      eyebrow="Brand"
      title={current?.name ?? " "}
      description={current?.description}
      fixed={{ brand: slug }}
      showBrandFilter={false}
      breadcrumbs={[{ label: "Brands", href: "/brands" }, { label: current?.name ?? "…" }]}
    />
  );
}
