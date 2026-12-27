"use client";

import ProductForm from "@/components/admin/ProductForm";
import { useCan } from "@/components/admin/useCan";
import { Alert } from "@/components/admin/ui";

export default function NewProductPage() {
  const can = useCan("PRODUCTS");
  if (!can.create) return <Alert>You don&apos;t have permission to create products.</Alert>;
  return <ProductForm product={null} />;
}
