import type { Metadata } from "next";
import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import ContactForm from "@/components/store/ContactForm";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.contact_title", "Contact SCENTUB | Perfume Store Kuwait"),
    description: t("meta.contact_description", "Contact SCENTUB for perfume orders, fragrance guidance, support, and customer care in Kuwait."),
  };
}

/** Content page: its Page Builder layout "contact" from the API (loader while it loads, empty state if unpublished). */
export default async function ContactPage() {
  const t = await getServerT("storefront");
  return <LayoutContentPage pageKey="contact" breadcrumbs={[{ label: t("breadcrumbs.contact", "Contact") }]} append={<ContactForm />} />;
}
