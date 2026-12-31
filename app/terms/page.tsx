import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.terms_title", "Terms of Service | SCENTUB"),
    description: t("meta.terms_description", "Read SCENTUB Terms of Service for website use, products, orders, payments, shipping, returns, privacy, and customer responsibilities."),
  };
}

/** Content page: its Page Builder layout "terms" from the API (loader while it loads, empty state if unpublished). */
export default async function TermsPage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="terms" breadcrumbs={[{ label: t("breadcrumbs.terms", "Terms of service") }]} />;
}
