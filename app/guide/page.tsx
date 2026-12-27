import LayoutContentPage from "@/components/page-builder/LayoutContentPage";

export const metadata = {
  title: "Scentora Perfumes | Guide",
  description: "Learn how to choose, apply, and store your perfume with Scentora’s expert guide. Discover your signature scent today.",
};

/** Content page: always its Page Builder layout "guide" (catalog default while loading or if unavailable). */
export default function GuidePage() {
  return <LayoutContentPage pageKey="guide" breadcrumbs={[{ label: "Fragrance guide" }]} />;
}
