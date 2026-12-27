import LayoutContentPage from "@/components/page-builder/LayoutContentPage";

export const metadata = {
  title: "Terms of Service | SCENTORA",
  description: "Read SCENTORA Terms of Service for website use, products, orders, payments, shipping, returns, privacy, and customer responsibilities.",
};

/** Content page: always its Page Builder layout "terms" (catalog default while loading or if unavailable). */
export default function TermsPage() {
  return <LayoutContentPage pageKey="terms" breadcrumbs={[{ label: "Terms of service" }]} />;
}
