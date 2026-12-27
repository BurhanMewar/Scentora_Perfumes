"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, useId, useRef, useState } from "react";
import {
  clearQuickSearch,
  searchQuickProducts,
  selectIsQuickSearching,
  selectQuickSearch,
  selectQuickSearchError,
  selectQuickSearchTerm,
  selectTopCategories,
} from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import { money } from "./format";
import { MistSparkles } from "./PerfumeSprayArt";
import { useOverlay } from "./useOverlay";

const SUGGESTIONS = ["Oud", "Rose", "Amber", "Musk", "Vanilla"];
const DEBOUNCE_MS = 220;

/**
 * Command-palette style search: live product results (products endpoint with `search=`) as you type,
 * ↑/↓ to move, Enter to open (or to see every result on /shop?search=), Esc to close.
 */
export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const t = usePageTexts("global");
  const results = useAppSelector(selectQuickSearch);
  const term = useAppSelector(selectQuickSearchTerm);
  const isSearching = useAppSelector(selectIsQuickSearching);
  const error = useAppSelector(selectQuickSearchError);
  const categories = useAppSelector(selectTopCategories);
  const [query, setQuery] = useState(term);
  const [active, setActive] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const listId = useId();
  useOverlay(panel, onClose);

  const trimmed = query.trim();
  const shown = trimmed && term === trimmed ? results : [];

  function change(value: string) {
    setQuery(value);
    setActive(-1);
    if (timer.current) clearTimeout(timer.current);
    const next = value.trim();
    if (!next) {
      dispatch(clearQuickSearch());
      return;
    }
    timer.current = setTimeout(() => void dispatch(searchQuickProducts(next)), DEBOUNCE_MS);
  }

  function go(href: string) {
    onClose();
    router.push(href);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (active >= 0 && shown[active]) return go(`/products/${shown[active].slug}`);
    if (trimmed) go(`/shop?search=${encodeURIComponent(trimmed)}`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!shown.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % shown.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i <= 0 ? shown.length - 1 : i - 1));
    }
  }

  const optionId = (i: number) => `${listId}-opt-${i}`;

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="Close search" tabIndex={-1} className="sf-anim-fade absolute inset-0 bg-[#2A2620]/35 backdrop-blur-[3px]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t("search_label", "Search")}
        className="sf-popover sf-anim-pop absolute inset-x-3 top-3 mx-auto flex max-h-[calc(100dvh-24px)] max-w-[680px] flex-col overflow-hidden rounded-3xl sm:top-[10vh] sm:max-h-[75vh]"
      >
        <form onSubmit={submit} className="flex items-center gap-2 border-b border-[#EFE5D2] px-3 sm:px-5" role="search">
          <Search size={19} strokeWidth={1.4} className="ml-1 shrink-0 text-[#7A5A28]" aria-hidden="true" />
          <label htmlFor="sf-search-input" className="sr-only">
            {t("search_label", "Search")}
          </label>
          <input
            id="sf-search-input"
            data-autofocus
            value={query}
            onChange={(e) => change(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t("search_placeholder", "Search by name or note — oud, rose, amber…")}
            autoComplete="off"
            role="combobox"
            aria-expanded={shown.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            className="h-16 min-w-0 flex-1 bg-transparent text-[16px] text-[#0B0B0B] outline-none placeholder:text-[#8F8676]"
          />
          {isSearching ? <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#EFE5D2] border-t-[#B08D57]" aria-hidden="true" /> : null}
          <button type="button" onClick={onClose} aria-label="Close search" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#5E5A52] hover:bg-white hover:text-[#0B0B0B]">
            <X size={18} strokeWidth={1.4} />
          </button>
        </form>

        <div className="min-h-0 flex-auto overflow-y-auto p-3 sm:p-4" aria-live="polite">
          {!trimmed ? (
            <div className="px-2 py-3">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">Popular notes</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => change(s)} className="sf-chip">
                    {s}
                  </button>
                ))}
              </div>
              {categories.length ? (
                <>
                  <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">Browse</p>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                    {categories.map((c) => (
                      <li key={c.id}>
                        <Link href={`/shop/${c.slug}`} onClick={onClose} className="flex min-h-11 items-center justify-between rounded-xl px-3 text-[14px] hover:bg-[#FBF5EA]">
                          {c.name}
                          <ArrowRight size={14} className="text-[#B08D57]" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : shown.length ? (
            <>
              <ul id={listId} role="listbox" aria-label="Fragrances">
                {shown.map((p, i) => (
                  <li key={p.id} id={optionId(i)} role="option" aria-selected={i === active}>
                    <Link
                      href={`/products/${p.slug}`}
                      onClick={onClose}
                      onMouseEnter={() => setActive(i)}
                      className={`flex items-center gap-4 rounded-2xl p-2 transition ${i === active ? "bg-[#F6EEDD]" : "hover:bg-[#FBF5EA]"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image_url ?? "/images/perfume-bottle.webp"} alt="" className="h-16 w-14 shrink-0 rounded-xl bg-[#FBF8F2] object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] uppercase tracking-[0.24em] text-[#7A5A28]">{p.brand?.name ?? "Scentora"}</span>
                        <span className="block truncate font-display text-[17px] text-[#0B0B0B]">{p.name}</span>
                        {p.notes.length ? <span className="block truncate text-[12px] text-[#5E5A52]">{p.notes.slice(0, 3).join(" · ")}</span> : null}
                      </span>
                      <span className="shrink-0 text-[13px] text-[#2A2620]">{money(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => go(`/shop?search=${encodeURIComponent(trimmed)}`)} className="sf-btn sf-btn-secondary mt-3 w-full">
                See all results for “{trimmed}” <ArrowRight size={14} aria-hidden="true" />
              </button>
            </>
          ) : isSearching || term !== trimmed ? (
            <p className="px-3 py-8 text-center text-[13px] text-[#5E5A52]">Searching…</p>
          ) : (
            <div className="py-8 text-center">
              <MistSparkles className="mx-auto mb-3 h-12 w-24" />
              <p className="font-display text-[20px]">{error ? "Search is unavailable" : `Nothing found for “${trimmed}”`}</p>
              <p className="mt-1 text-[13px] text-[#5E5A52]">{error ? "Please try again in a moment." : "Try a note such as oud, rose or amber."}</p>
            </div>
          )}
        </div>
        <p className="hidden border-t border-[#EFE5D2] px-5 py-2.5 text-[11px] text-[#7A7266] sm:block">
          <kbd className="rounded border border-[#E2D6BF] bg-white px-1.5">↑</kbd> <kbd className="rounded border border-[#E2D6BF] bg-white px-1.5">↓</kbd> to move ·{" "}
          <kbd className="rounded border border-[#E2D6BF] bg-white px-1.5">Enter</kbd> to open · <kbd className="rounded border border-[#E2D6BF] bg-white px-1.5">Esc</kbd> to close
        </p>
      </div>
    </div>
  );
}
