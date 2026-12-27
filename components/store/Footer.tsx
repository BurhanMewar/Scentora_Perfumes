"use client";

import { type FormEvent, useState } from "react";
import { selectSiteSettings } from "@/slice/ContentSlice";
import { selectEngagement, subscribeNewsletter } from "@/slice/EngagementSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { items, links, SmartLink, str } from "@/components/page-builder/sections/shared";
import { useGlobalLayout } from "@/components/page-builder/useGlobalLayout";

const COLUMNS = [
  { title: "Shop", links: [["/shop", "All fragrances"], ["/brands", "Brands"], ["/collections", "Collections"], ["/best-sellers", "Best sellers"]] },
  { title: "Help", links: [["/track-order", "Track your order"], ["/shipping-returns", "Shipping & returns"], ["/faqs", "FAQs"], ["/contact", "Contact us"]] },
  { title: "House", links: [["/about", "Our story"], ["/guide", "Fragrance guide"], ["/privacy", "Privacy"], ["/terms", "Terms"]] },
] as const;

export default function Footer() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(selectSiteSettings);
  const { isSubscribing, newsletterMessage, error } = useAppSelector(selectEngagement);
  const [email, setEmail] = useState("");
  // About text, columns, social links and copyright come from page-builder layout "global" (footer section).
  const { footer, t } = useGlobalLayout();
  const brandName = str(footer, "brand_name");
  const about = str(footer, "about");
  const newsletterLabel = str(footer, "newsletter_label");
  const layoutColumns = items(footer, "columns").map((col) => ({ title: str(col, "title"), links: links(col, "links").map((l) => [l.href, l.label] as const) }));
  const columns = layoutColumns.length ? layoutColumns : COLUMNS;
  const social = links(footer, "social");
  const copyright = (str(footer, "copyright") || "© {year} Scentora Parfums").replace(/\{year\}/g, String(new Date().getFullYear()));

  function subscribe(event: FormEvent) {
    event.preventDefault();
    if (email) void dispatch(subscribeNewsletter(email)).then(() => setEmail(""));
  }

  return (
    <footer className="mt-20 px-3 pb-3 sm:mt-24 sm:px-4 lg:px-6">
      <div className="sf-glass-strong relative mx-auto max-w-[1320px] overflow-hidden rounded-[28px] sm:rounded-[32px]">
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#E8B64A]/15 blur-3xl" />
        <div className="relative grid gap-10 px-6 py-12 sm:px-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-12 lg:py-14">
          <div>
            {brandName ? <p className="sf-dot font-display text-[24px] tracking-[0.3em] text-[#0B0B0B]">{brandName}</p> : null}
            {about ? <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[#5E5A52]">{about}</p> : null}
            {social.length ? (
              <ul className="mt-6 flex flex-wrap gap-2">
                {social.map((l, i) => (
                  <li key={`${l.href}-${i}`}>
                    <SmartLink href={l.href} className="sf-chip">
                      {l.label}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            ) : null}
            {newsletterLabel ? (
              <form onSubmit={subscribe} className="mt-8 max-w-sm">
                <label htmlFor="footer-email" className="text-[11px] uppercase tracking-[0.28em] text-[#7A5A28]">
                  {newsletterLabel}
                </label>
                <div className="mt-3 flex h-12 items-center gap-1 rounded-full border border-[#E2D6BF] bg-white/85 p-1 pl-4 focus-within:border-[#B08D57]">
                  <input
                    id="footer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("newsletter_placeholder", "Your email")}
                    className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#0B0B0B] outline-none placeholder:text-[#8F8676]"
                  />
                  <button type="submit" disabled={isSubscribing} className="sf-btn sf-btn-primary h-10 min-h-10 px-5">
                    {t("newsletter_button", "Join")}
                  </button>
                </div>
                {newsletterMessage ? <p className="mt-2 text-xs text-[#7A5A28]">{newsletterMessage}</p> : null}
                {error ? <p className="mt-2 text-xs text-[#A3271B]">{error}</p> : null}
              </form>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-3">
            {columns.map((col, index) => (
              <div key={`${col.title}-${index}`}>
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#7A5A28]">{col.title}</p>
                <ul className="mt-4 space-y-1">
                  {col.links.map(([href, label], i) => (
                    <li key={`${href}-${i}`}>
                      <SmartLink href={href} className="inline-flex min-h-10 items-center text-[14px] text-[#2A2620] transition hover:text-[#7A5A28]">
                        {label}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="relative border-t border-[#EFE5D2]">
          <div className="flex flex-wrap justify-between gap-3 px-6 py-5 text-[12px] text-[#5E5A52] sm:px-10">
            <span>{copyright}</span>
            <span className="break-all">
              {settings.contact_email ?? "support@scentora.com"}
              {settings.contact_phone ? ` · ${settings.contact_phone}` : ""}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
