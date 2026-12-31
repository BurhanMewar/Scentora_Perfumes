"use client";

import { use, useEffect } from "react";
import ProductForm from "@/components/admin/ProductForm";
import { useAdminT } from "@/components/admin/i18n";
import { Alert, Spinner } from "@/components/admin/ui";
import { fetchCmsProductById, selectCmsProductError, selectCurrentCmsProduct } from "@/slice/CmsProductSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const product = useAppSelector(selectCurrentCmsProduct);
  const error = useAppSelector(selectCmsProductError);

  useEffect(() => {
    void dispatch(fetchCmsProductById(id));
  }, [dispatch, id]);

  if (error && product?.id !== id) return <Alert>{error}</Alert>;
  if (!product || product.id !== id) return <Spinner label={t("products.loading_product", "Loading product")} />;
  // Keyed by id so the form re-initialises when navigating between products.
  return <ProductForm key={product.id} product={product} />;
}
