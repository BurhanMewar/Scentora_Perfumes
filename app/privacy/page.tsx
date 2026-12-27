import LayoutContentPage from "@/components/page-builder/LayoutContentPage";

export const metadata = {
  title: "Privacy Policy | SCENTORA",
  description: "Read SCENTORA Privacy Policy to understand how we collect, use, store, and protect customer information.",
};

/** Content page: always its Page Builder layout "privacy" (catalog default while loading or if unavailable). */
export default function PrivacyPage() {
  return <LayoutContentPage pageKey="privacy" breadcrumbs={[{ label: "Privacy policy" }]} />;
}
