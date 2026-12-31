"use client";

import { Suspense, useEffect, useState } from "react";
import CartPage from "@/app/cart/page";
import AuthForm from "@/components/store/AuthForm";
import ContactForm from "@/components/store/ContactForm";
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import ProductListing from "@/components/store/ProductListing";
import { StoreBackdrop } from "@/components/store/ui";
import ScentLoader from "@/components/ui/ScentLoader";
import type { PageContent } from "@/types/models";
import { defaultPageDefinition } from "./catalog";
import PageSections from "./PageSections";
import { PreviewLayoutsProvider, usePageLayout, usePageTexts } from "./usePageLayout";
import { useT, type TFunction } from "@/i18n/I18nProvider";

/** postMessage protocol between the editor (parent) and this frame. Same-origin only. */
export const PREVIEW_MESSAGES = {
  READY: "scentub:page-builder:ready",
  RENDER: "scentub:page-builder:render",
  SELECT: "scentub:page-builder:select",
} as const;

export interface PreviewRenderMessage {
  type: typeof PREVIEW_MESSAGES.RENDER;
  pageKey: string;
  content: PageContent;
  selectedId: string | null;
}

const LISTING_PAGES = ["shop", "brand", "collection", "best_sellers"];

/** Sample header copy for listing previews (the same built-in labels the real pages use). */
function listingSample(pageKey: string, t: TFunction): { eyebrow: string; title: string; description?: string } {
  switch (pageKey) {
    case "brand":
      return { eyebrow: t("listing.brand", "Brand"), title: t("preview.brand_name", "Brand name") };
    case "collection":
      return { eyebrow: t("listing.collection", "Collection"), title: t("preview.collection_name", "Collection name") };
    case "best_sellers":
      return {
        eyebrow: t("nav.best_sellers_short", "Best sellers"),
        title: t("header.the_signatures", "The signatures"),
        description: t("listing.best_sellers_description", "The fragrances our clients return to, again and again."),
      };
    default:
      return {
        eyebrow: t("listing.the_collection", "The collection"),
        title: t("header.all_fragrances", "All fragrances"),
        description: t("listing.shop_description", "Oud, amber, florals and woods. Every Scentub composition in one place."),
      };
  }
}

/**
 * The page-builder live preview (rendered inside the editor's iframe at /admin/page-builder-preview).
 * It draws the real storefront components with the editor's working copy, so what you see is what ships.
 */
export default function PreviewFrame() {
  const t = useT("storefront");
  const [message, setMessage] = useState<PreviewRenderMessage | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as PreviewRenderMessage | undefined;
      if (data?.type === PREVIEW_MESSAGES.RENDER) setMessage(data);
    }
    // Links and forms must not navigate the frame away from the preview.
    function onClick(event: MouseEvent) {
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (anchor) event.preventDefault();
      const section = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-section-id]");
      if (section && window.parent !== window) {
        window.parent.postMessage({ type: PREVIEW_MESSAGES.SELECT, id: section.dataset.sectionId }, window.location.origin);
      }
    }
    function onSubmit(event: SubmitEvent) {
      event.preventDefault();
    }
    window.addEventListener("message", onMessage);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    if (window.parent !== window) window.parent.postMessage({ type: PREVIEW_MESSAGES.READY }, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  const selectedId = message?.selectedId ?? null;
  useEffect(() => {
    document.querySelectorAll("[data-pb-selected]").forEach((el) => el.removeAttribute("data-pb-selected"));
    if (!selectedId) return;
    const el = document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(selectedId)}"]`);
    if (!el) return;
    el.setAttribute("data-pb-selected", "");
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedId, message]);

  if (!message) {
    return <div className="sf-root grid min-h-screen place-items-center"><ScentLoader label={t("preview.preparing", "Preparing preview")} /></div>;
  }

  return (
    <PreviewLayoutsProvider layouts={{ [message.pageKey]: message.content }}>
      <style>{`html{scrollbar-width:none}html::-webkit-scrollbar{display:none}[data-pb-selected]{outline:1.5px solid #b08d57;outline-offset:-1.5px;}[data-section-id]{cursor:pointer;}`}</style>
      <div className="sf-root relative isolate min-h-screen">
        <StoreBackdrop />
        <div className="relative z-[1]">
          <Header />
          <PagePreview pageKey={message.pageKey} content={message.content} />
          <Footer />
        </div>
      </div>
    </PreviewLayoutsProvider>
  );
}

function PagePreview({ pageKey, content }: { pageKey: string; content: PageContent }) {
  const t = useT("storefront");
  const sections = content.sections.filter((s) => s.enabled);
  if (pageKey === "global") return <GlobalBody />;
  if (LISTING_PAGES.includes(pageKey)) {
    const sample = listingSample(pageKey, t);
    return <ProductListing layoutKey={pageKey} eyebrow={sample.eyebrow} title={sample.title} description={sample.description} breadcrumbs={[{ label: sample.title }]} />;
  }
  if (pageKey === "product") return <ProductPreview sections={sections} />;
  if (pageKey === "cart") return <CartPage />;
  if (pageKey === "auth") {
    return (
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    );
  }
  if (pageKey === "checkout" || pageKey === "account") return <LabelSheet pageKey={pageKey} />;
  return (
    <main className="pb-14">
      <PageSections sections={sections} pageKey={pageKey} context={{ breadcrumbs: [{ label: defaultPageDefinition(pageKey)?.name ?? pageKey }] }} />
      {pageKey === "contact" ? (
        <div className="mx-auto max-w-[1100px] px-5 pt-12">
          <ContactForm />
        </div>
      ) : null}
    </main>
  );
}

/** Header & footer page: show them around the published home page for context. */
function GlobalBody() {
  const { sections } = usePageLayout("home");
  return (
    <main>
      <PageSections sections={sections} pageKey="home" />
    </main>
  );
}

/** Product page: a stand-in product panel using the page labels, then the page's own sections. */
function ProductPreview({ sections }: { sections: PageContent["sections"] }) {
  const t = usePageTexts("product");
  const ts = useT("storefront");
  return (
    <main>
      <section className="mx-auto grid max-w-[1320px] gap-10 px-5 pt-10 md:grid-cols-2">
        <div className="aspect-[4/5] bg-ivory">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/Perfume/36.webp" alt="" className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-[10px] uppercase tracking-[0.28em] text-gold-text">Scentub</p>
          <h1 className="mt-2 font-display text-[36px] font-normal">{ts("preview.sample_fragrance", "Sample fragrance")}</h1>
          <p className="mt-6 text-[11px] uppercase tracking-[0.24em] text-muted">{t("size_label", "Size")}</p>
          <div className="mt-2 flex gap-2">
            {["50 ml", "100 ml"].map((size, i) => (
              <span key={size} className={`h-10 border px-4 text-[12px] leading-10 ${i ? "border-line" : "border-ink"}`}>
                {size}
              </span>
            ))}
          </div>
          <span className="mt-8 flex h-12 items-center justify-center bg-ink text-[11px] uppercase tracking-[0.3em] text-white">{t("add_to_bag", "Add to bag")}</span>
          <ul className="mt-8 space-y-2 border-t border-line pt-6 text-[13px] text-muted">
            <li>{t("delivery_note", "Complimentary delivery across Kuwait")}</li>
            <li>{t("payment_note", "Pay cash on delivery")}</li>
            <li>{t("returns_note", "Returns within 15 days of delivery")}</li>
          </ul>
        </div>
      </section>
      <PageSections sections={sections} pageKey="product" />
    </main>
  );
}

/** Pages whose layout is labels only (and that need a signed-in shopper): every label with its current value. */
function LabelSheet({ pageKey }: { pageKey: string }) {
  const definition = defaultPageDefinition(pageKey);
  const t = usePageTexts(pageKey);
  return (
    <main className="mx-auto max-w-[820px] px-5 py-14">
      <p className="eyebrow">{definition?.name}</p>
      <h1 className="mt-3 font-display text-[34px] font-normal">{t("title", definition?.name)}</h1>
      <p className="mt-3 text-[13px] text-muted">The labels used on this page. Untouched labels keep the storefront&apos;s built-in wording.</p>
      <dl className="mt-10 divide-y divide-line border-y border-line">
        {Object.entries(definition?.text_keys ?? {}).map(([key, def]) => (
          <div key={key} className="grid gap-1 py-4 sm:grid-cols-[220px_1fr]">
            <dt className="text-[10px] uppercase tracking-[0.24em] text-gold-text">{def.label}</dt>
            <dd className="text-[14px] text-ink">{t(key)}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
