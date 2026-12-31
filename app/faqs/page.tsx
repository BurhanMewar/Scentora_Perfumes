import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.faqs_title", "FAQs | SCENTUB"),
    description: t("meta.faqs_description", "Frequently asked questions about SCENTUB perfumes, delivery, payments, returns, and customer support."),
  };
}

/** Content page: its Page Builder layout "faqs" from the API (loader while it loads, empty state if unpublished). */
export default async function FaqsPage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="faqs" breadcrumbs={[{ label: t("breadcrumbs.faqs", "FAQs") }]} />;
}
