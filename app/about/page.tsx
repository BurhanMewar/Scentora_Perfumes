import LayoutContentPage from "@/components/page-builder/LayoutContentPage";

export const metadata = {
  title: "About SCENTORA | Timeless Scents, Kuwait",
  description: "Welcome to SCENTORA, founded in Kuwait in 2000. Discover premium, authentic fragrances crafted for elegance, individuality, and timeless luxury.",
};

/** Content page: always its Page Builder layout "about" (catalog default while loading or if unavailable). */
export default function AboutPage() {
  return <LayoutContentPage pageKey="about" breadcrumbs={[{ label: "About" }]} />;
}
