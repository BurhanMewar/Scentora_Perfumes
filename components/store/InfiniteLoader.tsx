"use client";

import { useEffect, useRef } from "react";
import ScentLoader from "@/components/ui/ScentLoader";
import { useT } from "@/i18n/I18nProvider";

/**
 * Infinite-scroll footer for a list: loads the next page when the sentinel comes within `rootMargin`
 * of the viewport, shows a slim loading row, an end note, and a "Load more" button as a fallback
 * (keyboard users, or browsers without IntersectionObserver).
 */
export default function InfiniteLoader({
  hasMore,
  isLoading,
  onLoadMore,
  total,
  noun,
  shown,
  rootMargin = "600px",
  paused = false,
}: {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  total?: number | null;
  /** Plural noun for the end note, e.g. "fragrances". */
  noun?: string;
  /** How many are on screen (hides the end note for empty lists). */
  shown: number;
  rootMargin?: string;
  /** Stop auto-loading (e.g. the last page failed); the "Load more" button still works. */
  paused?: boolean;
}) {
  const t = useT("storefront");
  const label = noun ?? t("common.items", "items");
  const sentinel = useRef<HTMLDivElement | null>(null);
  // Keep the latest values in refs so the observer isn't torn down on every render.
  const state = useRef({ hasMore: hasMore && !paused, isLoading, onLoadMore });
  useEffect(() => {
    state.current = { hasMore: hasMore && !paused, isLoading, onLoadMore };
  });

  useEffect(() => {
    const node = sentinel.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const { hasMore: more, isLoading: busy, onLoadMore: load } = state.current;
        if (entries.some((e) => e.isIntersecting) && more && !busy) load();
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);

  // The observer only fires on changes: if a page finished loading and the sentinel is still near
  // the viewport (short pages, tall screens), ask for the next one straight away.
  useEffect(() => {
    const node = sentinel.current;
    if (!node || isLoading || !hasMore || paused || typeof IntersectionObserver === "undefined") return;
    const margin = parseInt(rootMargin, 10) || 0;
    if (node.getBoundingClientRect().top < window.innerHeight + margin) onLoadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when a load settles, not when the callback identity changes
  }, [isLoading, hasMore, shown, paused]);

  return (
    <div className="mt-10" aria-live="polite">
      <div ref={sentinel} aria-hidden className="h-px" />
      {isLoading && shown > 0 ? (
        <ScentLoader size="sm" label={t("common.loading_more", "Loading more {noun}", { noun: label })} />
      ) : hasMore ? (
        <div className="flex justify-center py-2">
          <button
            type="button"
            onClick={onLoadMore}
            className="sf-btn sf-btn-secondary"
          >
            {t("common.load_more", "Load more")}
          </button>
        </div>
      ) : shown > 0 ? (
        <p className="flex items-center justify-center gap-3 py-4 text-center text-[11px] uppercase tracking-[0.22em] text-[#5E5A52]">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#B08D57] rtl:bg-gradient-to-l" aria-hidden="true" />
          {t("common.seen_all", "You’ve seen all {count} {noun}", { count: total ?? shown, noun: label })}
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#B08D57] rtl:bg-gradient-to-r" aria-hidden="true" />
        </p>
      ) : null}
    </div>
  );
}
