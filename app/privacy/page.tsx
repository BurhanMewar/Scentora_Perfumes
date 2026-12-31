import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.privacy_title", "Privacy Policy | SCENTUB"),
    description: t("meta.privacy_description", "Read SCENTUB Privacy Policy to understand how we collect, use, store, and protect customer information."),
  };
}

/** Content page: its Page Builder layout "privacy" from the API (loader while it loads, empty state if unpublished). */
export default async function PrivacyPage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="privacy" breadcrumbs={[{ label: t("breadcrumbs.privacy", "Privacy policy") }]} />;
}
