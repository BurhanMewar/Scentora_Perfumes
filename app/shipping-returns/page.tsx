import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.shipping_returns_title", "Shipping & Returns Policy | SCENTUB"),
    description: t("meta.shipping_returns_description", "Read SCENTUB shipping, delivery, returns, exchanges, damaged order, and refund policies for Kuwait."),
  };
}

/** Content page: its Page Builder layout "shipping_returns" from the API (loader while it loads, empty state if unpublished). */
export default async function ShippingReturnsPage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="shipping_returns" breadcrumbs={[{ label: t("breadcrumbs.shipping_returns", "Shipping & returns") }]} />;
}
