import LayoutContentPage from "@/components/page-builder/LayoutContentPage";
import ContactForm from "@/components/store/ContactForm";

export const metadata = {
  title: "Contact SCENTORA | Perfume Store Kuwait",
  description: "Contact SCENTORA for perfume orders, fragrance guidance, support, and customer care in Kuwait.",
};

/** Content page: always its Page Builder layout "contact" (catalog default while loading or if unavailable). */
export default function ContactPage() {
  return <LayoutContentPage pageKey="contact" breadcrumbs={[{ label: "Contact" }]} append={<ContactForm />} />;
}
