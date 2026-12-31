"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { isValidElement, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/I18nProvider";

/**
 * Horizontally scrollable row with scroll-snap (RTL aware: in RTL, scrollLeft runs from 0 to negative values
 * and "previous" is on the right). The scrollbar is hidden; on desktop, arrow buttons
 * appear only when the row overflows. `itemClassName` sets each slot's width (e.g. 4 per row on lg).
 */
export default function HorizontalRail({
  children,
  label,
  itemClassName = "w-[46%] md:w-[31.5%] xl:w-[23.5%] 2xl:w-[18.8%]",
  className = "",
}: {
  children: ReactNode[];
  /** Accessible name for the scroll region. */
  label: string;
  itemClassName?: string;
  className?: string;
}) {
  const t = useT("storefront");
  const track = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const offset = Math.abs(el.scrollLeft);
    setEdges({ start: offset <= 4, end: offset + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const frame = requestAnimationFrame(measure);
    el.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [measure, children.length]);

  function page(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: rtl * direction * el.clientWidth * 0.9, behavior: "smooth" });
  }

  const overflowing = !(edges.start && edges.end);
  const arrow =
    "sf-popover absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-[#0B0B0B] transition hover:text-[#7A5A28] disabled:pointer-events-none disabled:opacity-0 lg:grid";

  return (
    <div className={`relative ${className}`}>
      <div
        ref={track}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 pb-3 pt-1 outline-none sm:-mx-6 sm:scroll-px-6 sm:gap-5 sm:px-6 [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-[#B08D57] [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, i) => (
          <div key={isValidElement(child) && child.key != null ? child.key : i} className={`shrink-0 snap-start ${itemClassName}`}>
            {child}
          </div>
        ))}
      </div>
      {overflowing ? (
        <>
          <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label={t("common.scroll_previous", "Scroll back")} className={`${arrow} -start-5`}>
            <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" strokeWidth={1.5} />
          </button>
          <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label={t("common.scroll_next", "Scroll forward")} className={`${arrow} -end-5`}>
            <ChevronRight className="h-4 w-4 rtl:-scale-x-100" strokeWidth={1.5} />
          </button>
        </>
      ) : null}
    </div>
  );
}
