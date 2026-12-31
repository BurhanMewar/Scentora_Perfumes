import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.about_title", "About SCENTUB | Timeless Scents, Kuwait"),
    description: t("meta.about_description", "Welcome to SCENTUB, founded in Kuwait in 2000. Discover premium, authentic fragrances crafted for elegance, individuality, and timeless luxury."),
  };
}

/** Content page: its Page Builder layout "about" from the API (loader while it loads, empty state if unpublished). */
export default async function AboutPage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="about" breadcrumbs={[{ label: t("breadcrumbs.about", "About") }]} />;
}
