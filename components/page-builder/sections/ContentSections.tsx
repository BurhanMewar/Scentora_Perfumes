"use client";

import { type FormEvent, useMemo, useState } from "react";
import FaqList from "@/components/store/FaqList";
import { proseClass } from "@/components/store/InfoPage";
import { MistSparkles } from "@/components/store/PerfumeSprayArt";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { undot } from "@/components/store/ui";
import { selectEngagement, subscribeNewsletter } from "@/slice/EngagementSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useT } from "@/i18n/I18nProvider";
import type { PageSettings } from "@/types/models";
import { defaultSectionType, settingOr } from "../catalog";
import { richTextToHtml } from "../richtext";
import { container, link, sectionSpacing, SmartLink, str, usePageSectionsContext } from "./shared";

// ---- page_header --------------------------------------------------------------------------------------

/**
 * Ivory title band at the top of listing and content pages. An empty title uses the brand / collection /
 * category name. Values still at the catalog default keep the page's own built-in copy.
 */
export function PageHeaderSection({ settings, defaults }: { settings: PageSettings; defaults?: PageSettings }) {
  const { entityTitle, entityDescription, breadcrumbs, builtInHeader } = usePageSectionsContext();
  // Without built-in copy (content pages, the editor preview) the settings are used as they are.
  const keep = (key: "eyebrow" | "title" | "description", builtIn: string | null | undefined) =>
    builtInHeader ? settingOr(str(settings, key), (defaults ?? {})[key], builtIn ?? "") : str(settings, key);
  const locked = builtInHeader?.locked ?? false;
  const eyebrow = builtInHeader ? settingOr(str(settings, "eyebrow"), (defaults ?? {}).eyebrow, builtInHeader.eyebrow ?? str(settings, "eyebrow")) : str(settings, "eyebrow");
  const title = (locked ? (builtInHeader?.title ?? "") : keep("title", builtInHeader?.title)) || entityTitle || "";
  const description = (locked ? (builtInHeader?.description ?? "") : keep("description", builtInHeader?.description)) || entityDescription || "";
  const image = str(settings, "image");

  if (image) {
    return (
      <>
        {breadcrumbs ? <StoreBreadcrumbs items={breadcrumbs} contained /> : null}
        <section className={`${container} pt-4`}>
          <div className="relative isolate overflow-hidden rounded-[28px] bg-[#0B0B0B] shadow-[0_40px_80px_-44px_rgba(122,90,40,0.6)] sm:rounded-[32px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-65" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0B0B0B]/75 to-[#0B0B0B]/15" />
            <div className="flex min-h-[240px] flex-col items-center justify-center px-6 py-12 text-center text-white md:min-h-[320px]">
              {eyebrow ? <p className="rounded-full border border-[#E9D9B6]/40 bg-white/10 px-4 py-1.5 text-[10px] uppercase tracking-[0.32em] text-[#E9D9B6] backdrop-blur">{eyebrow}</p> : null}
              <h1 className="sf-dot mt-4 font-display text-[34px] font-normal leading-tight sm:text-[46px]">{undot(title) || " "}</h1>
              {description ? <p className="mx-auto mt-3 max-w-xl text-[14px] text-white/90 sm:text-[15px]">{description}</p> : null}
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <section className={container}>
      {breadcrumbs ? <StoreBreadcrumbs items={breadcrumbs} className="pt-5" /> : null}
      <div className={`relative text-center ${breadcrumbs ? "pb-8 pt-6 sm:pb-10 sm:pt-8" : "py-10 sm:py-14"}`}>
        <MistSparkles className="mx-auto mb-2 h-8 w-16 opacity-80" />
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="sf-dot mt-2.5 font-display text-[34px] font-normal leading-[1.1] text-[#0B0B0B] sm:text-[46px]">{undot(title) || " "}</h1>
        {description ? <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-[#5E5A52] sm:text-[15px]">{description}</p> : null}
      </div>
    </section>
  );
}

// ---- rich_text ----------------------------------------------------------------------------------------

export function RichTextSection({ settings }: { settings: PageSettings }) {
  const body = str(settings, "body");
  const html = useMemo(() => (body ? richTextToHtml(body) : ""), [body]);
  const title = str(settings, "title");
  if (!html && !title) return null;
  const centred = str(settings, "align") === "center";
  return (
    <section className={`mx-auto max-w-[880px] px-4 pt-8 sm:px-6 sm:pt-10 ${centred ? "text-center" : ""}`}>
      <div className="sf-glass-strong rounded-[26px] px-5 py-8 sm:px-10 sm:py-10">
      {title ? <h2 className="sf-dot font-display text-[26px] font-normal leading-tight md:text-[32px]">{undot(title)}</h2> : null}
      {html ? (
        <div
          className={`${title ? "mt-5" : ""} ${proseClass} [&_blockquote]:border-s [&_blockquote]:border-gold [&_blockquote]:ps-6 [&_blockquote]:font-display [&_blockquote]:text-[20px] ${centred ? "[&_ol]:inline-block [&_ol]:text-start [&_ul]:inline-block [&_ul]:text-start" : ""}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : null}
      </div>
    </section>
  );
}

// ---- image_with_text ----------------------------------------------------------------------------------

export function ImageWithTextSection({ settings }: { settings: PageSettings }) {
  const image = str(settings, "image");
  const imageRight = str(settings, "image_side") === "right";
  const button = link(settings, "link");
  const body = str(settings, "body");
  return (
    <section className={`${container} ${sectionSpacing}`}>
      <div className={`sf-glass-strong grid gap-2 overflow-hidden rounded-[28px] p-2 sm:p-3 ${image ? "md:grid-cols-2" : ""}`}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={str(settings, "image_alt")}
            className={`h-[260px] w-full rounded-[22px] bg-[#FBF8F2] object-cover sm:h-[360px] md:h-full md:max-h-[460px] md:min-h-[340px] ${imageRight ? "md:order-2" : ""}`}
          />
        ) : null}
        <div className="flex flex-col justify-center gap-5 p-5 sm:p-8 lg:p-12">
          {str(settings, "eyebrow") ? <p className="eyebrow">{str(settings, "eyebrow")}</p> : null}
          {str(settings, "title") ? <h2 className="sf-dot font-display text-[30px] font-normal leading-tight sm:text-[36px]">{undot(str(settings, "title"))}</h2> : null}
          {body ? (
            <div className="max-w-md space-y-3 text-[14px] leading-relaxed text-[#5E5A52] sm:text-[15px]">
              {body.split(/\n{2,}/).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          ) : null}
          {button ? (
            <SmartLink href={button.href} className="sf-btn sf-btn-primary w-fit">
              {button.label}
            </SmartLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

// ---- newsletter ---------------------------------------------------------------------------------------

export function NewsletterSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const { isSubscribing, newsletterMessage, error } = useAppSelector(selectEngagement);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function subscribe(event: FormEvent) {
    event.preventDefault();
    if (!email) return;
    void dispatch(subscribeNewsletter(email)).then((result) => {
      setSent(true);
      if (result.meta.requestStatus === "fulfilled") setEmail("");
    });
  }

  const body = str(settings, "body");
  return (
    <section className={`${container} ${sectionSpacing}`}>
      <div className="sf-glass-strong relative overflow-hidden rounded-[28px] px-5 py-12 text-center sm:px-10 sm:py-14">
        <span aria-hidden="true" className="pointer-events-none absolute -start-16 -top-16 h-56 w-56 rounded-full bg-[#E8B64A]/20 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 -end-10 h-60 w-60 rounded-full bg-[#E9C7BE]/35 blur-3xl" />
        <MistSparkles className="relative mx-auto mb-3 h-10 w-20" />
        {str(settings, "title") ? <h2 className="sf-dot relative font-display text-[30px] font-normal leading-tight sm:text-[36px]">{undot(str(settings, "title"))}</h2> : null}
        {body ? <p className="relative mx-auto mt-3 max-w-lg text-[14px] leading-relaxed text-[#5E5A52] sm:text-[15px]">{body}</p> : null}
        <form onSubmit={subscribe} className="relative mx-auto mt-8 flex h-14 max-w-md items-center gap-1 rounded-full border border-[#E2D6BF] bg-white/90 p-1.5 ps-5 focus-within:border-[#B08D57]">
          <label className="sr-only" htmlFor="pb-newsletter-email">
            {t("common.email", "Email")}
          </label>
          <input
            id="pb-newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={str(settings, "placeholder") || t("footer.newsletter_placeholder", "Your email")}
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#8F8676]"
          />
          <button type="submit" disabled={isSubscribing} className="sf-btn sf-btn-primary h-11 min-h-11 px-6">
            {str(settings, "button_label") || t("footer.newsletter_button", "Join")}
          </button>
        </form>
        {sent && newsletterMessage ? <p className="mt-3 text-[12px] text-gold-text">{newsletterMessage}</p> : null}
        {sent && error ? <p className="mt-3 text-[12px] text-[#A3271B]">{error}</p> : null}
      </div>
    </section>
  );
}

// ---- faq_list -----------------------------------------------------------------------------------------

export function FaqListSection({ settings }: { settings: PageSettings }) {
  const title = str(settings, "title");
  const intro = str(settings, "intro");
  return (
    <section className="mx-auto max-w-[880px] px-4 pt-6 sm:px-6 sm:pt-8">
      {title ? <h2 className="sf-dot font-display text-[28px] font-normal leading-tight">{undot(title)}</h2> : null}
      {intro ? <p className="mt-3 text-[14px] leading-7 text-[#5E5A52] sm:text-[15px]">{intro}</p> : null}
      <FaqList />
    </section>
  );
}

/** Catalog defaults of a section type (used to tell "left at default" from "changed by staff"). */
export const sectionDefaults = (type: string) => defaultSectionType(type)?.defaults ?? {};
