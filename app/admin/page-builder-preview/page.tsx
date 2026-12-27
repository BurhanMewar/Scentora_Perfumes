import PreviewFrame from "@/components/page-builder/PreviewFrame";

export const metadata = { title: "Page preview | Scentora", robots: { index: false, follow: false } };

/**
 * Live preview frame for Admin › Page Builder (loaded in an iframe by the editor).
 * It renders only what the editor posts to it (same-origin postMessage), with the storefront components.
 */
export default function PageBuilderPreviewPage() {
  return <PreviewFrame />;
}
