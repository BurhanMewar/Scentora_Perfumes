"use client";

import ProductForm from "@/components/admin/ProductForm";
import { useCan } from "@/components/admin/useCan";
import { Alert } from "@/components/admin/ui";
import { useAdminT } from "@/components/admin/i18n";

export default function NewProductPage() {
  const t = useAdminT();
  const can = useCan("PRODUCTS");
  if (!can.create) return <Alert>{t("products.no_create_permission", "You don’t have permission to create products.")}</Alert>;
  return <ProductForm product={null} />;
}
