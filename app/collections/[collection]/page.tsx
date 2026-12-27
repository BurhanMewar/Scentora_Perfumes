"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import ProductListing from "@/components/store/ProductListing";
import { fetchCollectionBySlug, selectCurrentCollection } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function CollectionPage() {
  const { collection: slug } = useParams<{ collection: string }>();
  const dispatch = useAppDispatch();
  const collection = useAppSelector(selectCurrentCollection);

  useEffect(() => {
    void dispatch(fetchCollectionBySlug(slug));
  }, [dispatch, slug]);

  const current = collection?.slug === slug ? collection : null;
  return (
    <ProductListing
      key={slug}
      layoutKey="collection"
      eyebrow="Collection"
      title={current?.name ?? " "}
      description={current?.description}
      fixed={{ collection: slug }}
      breadcrumbs={[{ label: "Collections", href: "/collections" }, { label: current?.name ?? "…" }]}
    />
  );
}
