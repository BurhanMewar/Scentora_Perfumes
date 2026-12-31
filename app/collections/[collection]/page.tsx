"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import ProductListing from "@/components/store/ProductListing";
import { fetchCollectionBySlug, selectCurrentCollection } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useT } from "@/i18n/I18nProvider";

export default function CollectionPage() {
  const { collection: slug } = useParams<{ collection: string }>();
  const dispatch = useAppDispatch();
  const collection = useAppSelector(selectCurrentCollection);
  const t = useT("storefront");

  useEffect(() => {
    void dispatch(fetchCollectionBySlug(slug));
  }, [dispatch, slug]);

  const current = collection?.slug === slug ? collection : null;
  return (
    <ProductListing
      key={slug}
      layoutKey="collection"
      eyebrow={t("listing.collection", "Collection")}
      title={current?.name ?? " "}
      description={current?.description}
      fixed={{ collection: slug }}
      breadcrumbs={[{ label: t("nav.collections", "Collections"), href: "/collections" }, { label: current?.name ?? "…" }]}
    />
  );
}
