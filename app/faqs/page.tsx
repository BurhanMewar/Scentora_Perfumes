import LayoutContentPage from "@/components/page-builder/LayoutContentPage";

export const metadata = {
  title: "FAQs | SCENTORA",
  description: "Frequently asked questions about SCENTORA perfumes, delivery, payments, returns, and customer support.",
};

/** FAQs: Page Builder layout "faqs" (title/intro from the layout; its faq_list section lists the API FAQs, static copy if none). */
export default function FaqsPage() {
  return <LayoutContentPage pageKey="faqs" breadcrumbs={[{ label: "FAQs" }]} />;
}
