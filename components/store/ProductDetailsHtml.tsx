"use client";

import { ChevronDown } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { htmlTextLength, sanitizeProductHtml } from "@/components/page-builder/richtext";
import { useT } from "@/i18n/I18nProvider";

/** Copy longer than this (plain-text characters) is collapsed behind "Read more" on small screens. */
const COLLAPSE_AFTER_CHARS = 700;

/**
 * The full product description (`product_detail_html`, imported rich HTML) rendered with storefront prose styles.
 * Sanitised again here with the API's allow-list. Renders nothing when there is no content.
 */
export default function ProductDetailsHtml({ html, title, className = "" }: { html: string | null | undefined; title?: string; className?: string }) {
  const t = useT("storefront");
  const clean = useMemo(() => (html ? sanitizeProductHtml(html) : ""), [html]);
  const collapsible = useMemo(() => htmlTextLength(clean) > COLLAPSE_AFTER_CHARS, [clean]);
  const [expanded, setExpanded] = useState(false);
  const bodyId = useId();

  if (!clean || htmlTextLength(clean) === 0) return null;
  const collapsed = collapsible && !expanded;

  return (
    <section id="details" aria-labelledby={`${bodyId}-title`} className={`scroll-mt-28 ${className}`}>
      <div className="sf-glass-strong rounded-[28px] p-5 sm:p-8 lg:p-10">
        <p className="eyebrow">{t("product.the_fragrance", "The fragrance")}</p>
        <h2 id={`${bodyId}-title`} className="sf-dot mt-2.5 font-display text-[28px] font-normal sm:text-[32px]">
          {title ?? t("product.details", "Details")}
        </h2>
        <div className="relative mt-6">
          <div
            id={bodyId}
            dir="auto"
            className={`sf-prose max-w-[78ch] ${collapsed ? "max-h-[22rem] overflow-hidden md:max-h-none md:overflow-visible" : ""}`}
            dangerouslySetInnerHTML={{ __html: clean }}
          />
          {collapsed ? <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#FDFAF4] to-transparent md:hidden" /> : null}
        </div>
        {collapsible ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={() => setExpanded((v) => !v)}
            className="sf-btn sf-btn-secondary mt-4 md:hidden"
          >
            {expanded ? t("common.show_less", "Show less") : t("common.read_more", "Read more")}
            <ChevronDown size={15} strokeWidth={1.6} aria-hidden="true" className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
        ) : null}
      </div>
    </section>
  );
}
