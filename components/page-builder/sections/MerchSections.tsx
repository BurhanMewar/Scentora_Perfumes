"use client";

import { type CSSProperties, useMemo } from "react";
import { proseClass } from "@/components/store/InfoPage";
import { undot } from "@/components/store/ui";
import type { PageSettings } from "@/types/models";
import { richTextToHtml } from "../richtext";
import { container, items, link, num, sectionSpacing, SmartLink, str } from "./shared";

// ---- helpers ------------------------------------------------------------------------------------------

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** A valid #RGB / #RRGGBB colour, else null (settings are validated by the API, this guards old data). */
function hex(value: string): string | null {
  return HEX.test(value) ? value : null;
}

/** Black or white, whichever reads better on `background` (WCAG relative luminance). */
export function contrastText(background: string): string {
  let h = background.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.36 ? "#1C1A17" : "#FFFFFF";
}

/** Latin digits with grouping, isolated so the number keeps its order inside Arabic text. */
function Amount({ value }: { value: number }) {
  return (
    <bdi dir="ltr" className="tabular-nums">
      {value.toLocaleString("en-US", { maximumFractionDigits: 2 })}
    </bdi>
  );
}

/** Title + optional subtitle, in the home page's heading style. */
function Heading({ eyebrow, title, subtitle, centred }: { eyebrow?: string; title: string; subtitle?: string; centred?: boolean }) {
  if (!title && !subtitle && !eyebrow) return null;
  return (
    <div className={`mb-8 sm:mb-10 ${centred ? "text-center" : ""}`}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      {title ? <h2 className={`sf-dot font-display text-[28px] font-normal leading-tight text-[#0B0B0B] sm:text-[36px] ${eyebrow ? "mt-2.5" : ""}`}>{undot(title)}</h2> : null}
      {subtitle ? <p className={`mt-3 max-w-xl text-[14px] leading-relaxed text-[#5E5A52] sm:text-[15px] ${centred ? "mx-auto" : ""}`}>{subtitle}</p> : null}
    </div>
  );
}

const Arrow = () => (
  <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
    →
  </span>
);

// ---- shop_by_price ------------------------------------------------------------------------------------

/** Fallback link of a tile without one: the shop (there is no max-price filter on the listing yet). */
const SHOP_HREF = "/shop";

/** Columns from the small breakpoint up, by tile count (static class names so Tailwind keeps them). */
const PRICE_COLS: Record<number, string> = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5" };

export function ShopByPriceSection({ settings }: { settings: PageSettings }) {
  const currency = str(settings, "currency");
  const tiles = items(settings, "boxes")
    .map((box) => ({
      amount: num(box, "amount", 0),
      label: str(box, "label"),
      background: hex(str(box, "background")) ?? "#F3E7D3",
      color: hex(str(box, "text_color")),
      href: str(box, "href") || SHOP_HREF,
    }))
    .filter((tile) => tile.amount > 0);
  if (!tiles.length) return null;
  const cols = PRICE_COLS[tiles.length] ?? "sm:grid-cols-3 lg:grid-cols-6";

  return (
    <section className={`${container} ${sectionSpacing}`}>
      <Heading title={str(settings, "title")} subtitle={str(settings, "subtitle")} />
      <ul className={`grid grid-cols-2 gap-3 sm:gap-4 ${cols}`}>
        {tiles.map((tile, i) => {
          const color = tile.color ?? contrastText(tile.background);
          return (
            <li key={`${tile.amount}-${i}`} className="min-w-0">
              <SmartLink
                href={tile.href}
                ariaLabel={[tile.label, tile.amount.toLocaleString("en-US"), currency].filter(Boolean).join(" ")}
                className="group relative isolate flex min-h-[128px] flex-col justify-between overflow-hidden rounded-[22px] p-4 shadow-[0_18px_40px_-30px_rgba(40,28,10,0.55)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgba(40,28,10,0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08D57] sm:min-h-[150px] sm:p-5"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -end-10 -top-10 h-28 w-28 rounded-full bg-white/25 blur-2xl transition duration-500 group-hover:scale-125"
                />
                {/* the tile's own colours, set inline because they come from the editor */}
                <span aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundColor: tile.background }} />
                <span className="relative flex items-start justify-between gap-2" style={{ color }}>
                  <span className="text-[10px] font-medium uppercase tracking-[0.26em] opacity-80 sm:text-[11px]">{tile.label}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current/25 text-[13px] opacity-70 transition group-hover:opacity-100">
                    <Arrow />
                  </span>
                </span>
                <span className="relative mt-4 flex flex-wrap items-baseline gap-x-1.5 leading-none" style={{ color }}>
                  <span className="font-display text-[40px] font-normal sm:text-[48px]">
                    <Amount value={tile.amount} />
                  </span>
                  {currency ? <span className="text-[12px] font-medium uppercase tracking-[0.18em] opacity-80">{currency}</span> : null}
                </span>
              </SmartLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- card_grid ----------------------------------------------------------------------------------------

const CARD_COLS: Record<string, string> = { "2": "sm:grid-cols-2", "3": "sm:grid-cols-2 lg:grid-cols-3", "4": "sm:grid-cols-2 lg:grid-cols-4" };

export function CardGridSection({ settings }: { settings: PageSettings }) {
  const overlay = str(settings, "card_style") === "overlay";
  const cards = items(settings, "cards")
    .map((card) => ({
      title: str(card, "title"),
      image: str(card, "image"),
      alt: str(card, "image_alt"),
      text: str(card, "text"),
      button: str(card, "button_label"),
      href: str(card, "href"),
    }))
    .filter((card) => card.title || card.image);
  if (!cards.length) return null;
  const cols = CARD_COLS[str(settings, "columns")] ?? CARD_COLS["3"];

  return (
    <section className={`${container} ${sectionSpacing}`}>
      <Heading eyebrow={str(settings, "eyebrow")} title={str(settings, "title")} subtitle={str(settings, "subtitle")} />
      <ul className={`grid grid-cols-1 gap-4 sm:gap-5 ${cols}`}>
        {cards.map((card, i) => {
          const body = overlay ? (
            <div className="relative isolate flex aspect-[4/5] max-h-[460px] w-full flex-col justify-end overflow-hidden rounded-[26px] bg-[#2A2620] p-5 text-white sm:p-6">
              {card.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.image} alt={card.alt} loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-[1.05]" />
              ) : null}
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0B0B0B]/80 via-[#0B0B0B]/25 to-transparent" />
              <h3 className="font-display text-[24px] leading-tight sm:text-[26px]">{card.title}</h3>
              {card.text ? <p className="mt-2 text-[13px] leading-relaxed text-white/85 sm:text-[14px]">{card.text}</p> : null}
              {card.href && card.button ? (
                <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 py-2 text-[10px] uppercase tracking-[0.22em] backdrop-blur transition group-hover:bg-[#E9D9B6] group-hover:text-[#0B0B0B]">
                  {card.button} <Arrow />
                </span>
              ) : null}
            </div>
          ) : (
            <div className="sf-glass-strong flex h-full flex-col overflow-hidden rounded-[26px] p-2 transition duration-300 group-hover:-translate-y-1">
              {card.image ? (
                <div className="overflow-hidden rounded-[20px] bg-[#FBF8F2]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={card.image} alt={card.alt} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                </div>
              ) : null}
              <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
                <h3 className="font-display text-[22px] leading-tight text-[#0B0B0B] sm:text-[24px]">{card.title}</h3>
                {card.text ? <p className="text-[14px] leading-relaxed text-[#5E5A52]">{card.text}</p> : null}
                {card.href && card.button ? (
                  <span className="mt-auto inline-flex w-fit items-center gap-2 pt-2 text-[11px] uppercase tracking-[0.22em] text-[#7A5A28] transition group-hover:text-[#0B0B0B]">
                    {card.button} <Arrow />
                  </span>
                ) : null}
              </div>
            </div>
          );
          return (
            <li key={`${card.title}-${i}`} className="min-w-0">
              {card.href ? (
                <SmartLink href={card.href} className="group block h-full rounded-[26px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08D57]">
                  {body}
                </SmartLink>
              ) : (
                <div className="group h-full">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- rich_text_image ----------------------------------------------------------------------------------

const PADDING: Record<string, string> = { compact: "py-8 sm:py-10", normal: "py-12 sm:py-16", spacious: "py-16 sm:py-24" };
const ALIGN: Record<string, string> = { start: "items-start text-start", center: "items-center text-center", end: "items-end text-end" };

/** Prose with the colours inherited from the section's text colour (used when staff pick one). */
const proseInheritClass =
  "space-y-4 text-[15px] leading-7 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-[24px] [&_h3]:mt-6 [&_h3]:text-[11px] [&_h3]:uppercase [&_h3]:tracking-[0.22em] [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:ps-5";

export function RichTextImageSection({ settings }: { settings: PageSettings }) {
  const body = str(settings, "body");
  const html = useMemo(() => (body ? richTextToHtml(body) : ""), [body]);
  const title = str(settings, "title");
  const eyebrow = str(settings, "eyebrow");
  const button = link(settings, "link");
  const position = str(settings, "image_position") || "start";
  const image = position === "none" ? "" : str(settings, "image");
  const background = hex(str(settings, "background"));
  const textColor = hex(str(settings, "text_color"));
  const full = str(settings, "width") === "full";
  const align = str(settings, "align") || "start";
  const centred = align === "center";
  if (!html && !title && !image) return null;

  const panelStyle: CSSProperties = { ...(background ? { backgroundColor: background } : {}), ...(textColor ? { color: textColor } : {}) };
  const surface = background ? "" : "sf-glass-strong";
  const padding = PADDING[str(settings, "padding")] ?? PADDING.normal;

  const text = (
    <div className={`flex min-w-0 flex-col justify-center gap-5 ${ALIGN[align] ?? ALIGN.start}`}>
      {eyebrow ? <p className="eyebrow" style={textColor ? { color: textColor, opacity: 0.8 } : undefined}>{eyebrow}</p> : null}
      {title ? (
        <h2 className={`sf-dot font-display text-[30px] font-normal leading-tight sm:text-[36px] ${textColor ? "" : "text-[#0B0B0B]"}`}>{undot(title)}</h2>
      ) : null}
      {html ? (
        <div
          className={`max-w-2xl ${textColor ? proseInheritClass : proseClass} ${centred ? "[&_ol]:inline-block [&_ol]:text-start [&_ul]:inline-block [&_ul]:text-start" : ""}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : null}
      {button ? (
        <SmartLink href={button.href} className="sf-btn sf-btn-primary w-fit">
          {button.label}
        </SmartLink>
      ) : null}
    </div>
  );

  const grid = image ? (
    <div className="grid items-center gap-6 md:grid-cols-2 md:gap-10 lg:gap-14">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={str(settings, "image_alt")}
        loading="lazy"
        className={`h-[260px] w-full rounded-[22px] bg-[#FBF8F2] object-cover sm:h-[360px] md:h-full md:max-h-[480px] md:min-h-[340px] ${position === "end" ? "md:order-last" : ""}`}
      />
      {text}
    </div>
  ) : (
    <div className={`mx-auto max-w-3xl ${centred ? "" : "md:mx-0"}`}>{text}</div>
  );

  if (full) {
    return (
      <section className={`${sectionSpacing}`}>
        <div className={`${surface} ${padding} rounded-none border-x-0`} style={panelStyle}>
          <div className={container}>{grid}</div>
        </div>
      </section>
    );
  }
  return (
    <section className={`${container} ${sectionSpacing}`}>
      <div className={`${surface} overflow-hidden rounded-[28px] px-5 sm:px-8 lg:px-12 ${padding}`} style={panelStyle}>
        {grid}
      </div>
    </section>
  );
}
