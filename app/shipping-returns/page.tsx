import LayoutContentPage from "@/components/page-builder/LayoutContentPage";

export const metadata = {
  title: "Shipping & Returns Policy | SCENTORA",
  description: "Read SCENTORA shipping, delivery, returns, exchanges, damaged order, and refund policies for Kuwait.",
};

/** Content page: always its Page Builder layout "shipping_returns" (catalog default while loading or if unavailable). */
export default function ShippingReturnsPage() {
  return <LayoutContentPage pageKey="shipping_returns" breadcrumbs={[{ label: "Shipping & returns" }]} />;
}
