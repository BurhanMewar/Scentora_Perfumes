import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.guide_title", "Scentub Perfumes | Guide"),
    description: t("meta.guide_description", "Learn how to choose, apply, and store your perfume with Scentub’s expert guide. Discover your signature scent today."),
  };
}

/** Content page: its Page Builder layout "guide" from the API (loader while it loads, empty state if unpublished). */
export default async function GuidePage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="guide" breadcrumbs={[{ label: t("breadcrumbs.guide", "Fragrance guide") }]} />;
}
