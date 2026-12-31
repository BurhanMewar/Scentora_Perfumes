"use client";

import Link from "next/link";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import type { PaginationMeta } from "@/types/api";
import { useAdminTrail, useSetCrumb } from "./breadcrumbs";
import { MistSparkles } from "./PerfumeSprayArt";
import ScentLoader from "@/components/ui/ScentLoader";
import { adminLocale, useAdminT } from "./i18n";

/** Scentub CMS design tokens (champagne glass: cream canvas, ivory glass cards, gold accents). */
export const cms = {
  ink: "#0B0B0B",
  gold: "#B08D57",
  goldText: "#8A6A35",
  champagne: "#E9D9B6",
  honey: "#E8B64A",
  line: "#ECE4D4",
  glassLine: "#EFE5D2",
  soft: "#FBF8F2",
  cream: "#F6EEDD",
  muted: "#5E5A52",
};

/** Floating ivory glass surface used by every card, the sidebar and the top bar. */
export const glass = "cms-glass rounded-2xl";

/** Small tinted icon tile (32px) shown next to labels. */
export const iconTile = {
  gold: "bg-[#F6EEDD] text-[#8A6A35]",
  green: "bg-[#E5F4EA] text-[#1F6B3A]",
  blue: "bg-[#E8F0FB] text-[#1D4F91]",
  amber: "bg-[#FDF1DA] text-[#8A4B0B]",
  red: "bg-[#FBE7E5] text-[#A3271B]",
  neutral: "bg-[#F3EDE1] text-[#4A443B]",
} as const;

export function IconTile({ children, tone = "gold", className = "" }: { children: ReactNode; tone?: keyof typeof iconTile; className?: string }) {
  return <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${iconTile[tone]} ${className}`} aria-hidden="true">{children}</span>;
}

export function formatMoney(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  return `KWD ${Number(value).toLocaleString("en-KW", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;
}

/** Date in the UI language (Arabic month names with Latin digits). */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(adminLocale(), { day: "2-digit", month: "short", year: "numeric" });
}

export const humanize = (value: string) => value.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

/**
 * Page title block. The breadcrumb trail lives in the shell's top bar; pass `crumb` on detail/edit pages
 * to name the record there (product name, order number…). An eyebrow equal to the menu group is dropped.
 */
export function PageHeader({ eyebrow, title, description, actions, crumb }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode; crumb?: string }) {
  useSetCrumb(crumb);
  const { group } = useAdminTrail();
  const showEyebrow = eyebrow && eyebrow.trim().toLowerCase() !== group?.trim().toLowerCase();
  return (
    <div className="mb-6 flex shrink-0 flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {showEyebrow ? <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-[#8A6A35]">{eyebrow}</p> : null}
        <h1 className="mt-1 font-[family-name:var(--font-cms-display)] text-[2.1rem] font-medium leading-tight text-[#0B0B0B]">
          {title}
          <span className="text-[#B08D57]">.</span>
        </h1>
        {description ? <p className="mt-1.5 max-w-2xl text-[13px] text-[#5E5A52]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`${glass} ${className}`}>{children}</section>;
}

export function CardHeader({ title, action, icon }: { title: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#EFE5D2] px-5 py-4">
      <h2 className="flex items-center gap-2.5 text-[14px] font-medium text-[#0B0B0B]">
        {icon ? <IconTile>{icon}</IconTile> : null}
        {title}
      </h2>
      {action}
    </div>
  );
}

/** "View all →" link for card headers. */
export function ViewAll({ href, label }: { href: string; label?: string }) {
  const t = useAdminT();
  return (
    <Link href={href} className="text-xs font-medium text-[#8A6A35] transition hover:text-[#0B0B0B]">
      {label ?? t("common.view_all", "View all")} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
    </Link>
  );
}

type ButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  href?: string;
  className?: string;
  "aria-label"?: string;
};

const buttonStyles = {
  primary: "bg-gradient-to-b from-[#A07A40] to-[#8A6A35] text-white shadow-[0_8px_20px_-10px_rgba(138,106,53,0.8)] hover:from-[#8A6A35] hover:to-[#76592B]",
  secondary: "border border-[#E2D6BF] bg-white/80 text-[#0B0B0B] hover:border-[#B08D57]",
  danger: "border border-[#F2C9C4] bg-white text-[#A3271B] hover:bg-[#FDF3F2]",
  ghost: "text-[#5E5A52] hover:text-[#0B0B0B]",
};

export function Button({ children, onClick, type = "button", variant = "primary", disabled, href, className = "", ...rest }: ButtonProps) {
  const classes = `inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`;
  if (href) {
    return (
      <Link href={href} className={classes} aria-label={rest["aria-label"]}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes} aria-label={rest["aria-label"]}>
      {children}
    </button>
  );
}

const toneStyles = {
  neutral: "bg-[#F3EDE1] text-[#4A443B]",
  gold: "bg-[#F6EEDD] text-[#7A5A28]",
  green: "bg-[#E5F4EA] text-[#1F6B3A]",
  blue: "bg-[#E8F0FB] text-[#1D4F91]",
  amber: "bg-[#FDF1DA] text-[#8A4B0B]",
  red: "bg-[#FBE7E5] text-[#A3271B]",
};
export type Tone = keyof typeof toneStyles;

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${toneStyles[tone]}`}>{children}</span>;
}

const ORDER_TONES: Record<string, Tone> = {
  PENDING: "amber",
  ACCEPTED: "blue",
  PROCESSING: "blue",
  DISPATCHED: "gold",
  SHIPPED: "gold",
  IN_TRANSIT: "gold",
  OUT_FOR_DELIVERY: "gold",
  DELIVERED: "green",
  CANCELLED: "red",
  REJECTED: "red",
  RETURN_REQUESTED: "amber",
  RETURNED: "neutral",
  REFUNDED: "neutral",
  PAID: "green",
  FAILED: "red",
  NEW: "amber",
  IN_PROGRESS: "blue",
  RESOLVED: "green",
  SPAM: "neutral",
};

/** Label for a fixed API enum (order/payment/inquiry status…): `status.<value>` in the admin catalogue. */
export function useStatusLabel() {
  const t = useAdminT();
  return (status: string) => t(`status.${status.toLowerCase()}`, humanize(status));
}

export function StatusBadge({ status }: { status: string }) {
  const label = useStatusLabel();
  return <Badge tone={ORDER_TONES[status] ?? "neutral"}>{label(status)}</Badge>;
}

export function ActiveBadge({ active, on, off }: { active: boolean; on?: string; off?: string }) {
  const t = useAdminT();
  return <Badge tone={active ? "green" : "neutral"}>{active ? (on ?? t("common.active", "Active")) : (off ?? t("common.inactive", "Inactive"))}</Badge>;
}

export function Spinner({ label }: { label?: string }) {
  const t = useAdminT();
  return <ScentLoader label={label ?? t("common.loading", "Loading")} />;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <MistSparkles className="mx-auto mb-3 h-12 w-24" />
      <p className="font-[family-name:var(--font-cms-display)] text-2xl text-[#0B0B0B]">{title}</p>
      {description ? <p className="mt-2 text-sm text-[#5E5A52]">{description}</p> : null}
    </div>
  );
}

export function Alert({ children, tone = "red" }: { children: ReactNode; tone?: "red" | "green" }) {
  const styles = tone === "red" ? "border-[#F2C9C4] bg-[#FDF3F2] text-[#A3271B]" : "border-[#CDE9D6] bg-[#F1FAF4] text-[#1F6B3A]";
  return (
    <div role={tone === "red" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-[13px] ${styles}`}>
      {children}
    </div>
  );
}

export function Pagination({ meta, onPage }: { meta: PaginationMeta | null; onPage: (page: number) => void }) {
  const t = useAdminT();
  if (!meta || meta.totalPages <= 1) {
    return meta ? <p className="px-5 py-4 text-xs text-[#5E5A52]">{t("common.total_count", "{count} total", { count: meta.totalItems })}</p> : null;
  }
  return (
    <nav aria-label={t("common.pages", "Pages")} className="flex items-center justify-between gap-3 border-t border-[#EFE5D2] px-5 py-3 text-sm">
      <span className="text-xs text-[#5E5A52]">{t("common.total_count", "{count} total", { count: meta.totalItems })}</span>
      <div className="flex items-center gap-1 rounded-full border border-[#EFE5D2] bg-white/70 p-1">
        <button type="button" aria-label={t("common.previous_page", "Previous page")} disabled={!meta.hasPreviousPage} onClick={() => onPage(meta.page - 1)} className="grid h-8 w-8 place-items-center rounded-full text-[#5E5A52] hover:bg-[#F6EEDD] disabled:opacity-30"><span className="rtl:-scale-x-100" aria-hidden="true">‹</span></button>
        {pageWindow(meta.page, meta.totalPages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-[#8F8676]">…</span>
          ) : (
            <button key={n} type="button" aria-current={n === meta.page ? "page" : undefined} onClick={() => onPage(n)} className={`h-8 min-w-8 rounded-full px-2 text-xs font-medium ${n === meta.page ? "bg-[#B08D57] text-white" : "text-[#4A443B] hover:bg-[#F6EEDD]"}`}>
              {n}
            </button>
          ),
        )}
        <button type="button" aria-label={t("common.next_page", "Next page")} disabled={!meta.hasNextPage} onClick={() => onPage(meta.page + 1)} className="grid h-8 w-8 place-items-center rounded-full text-[#5E5A52] hover:bg-[#F6EEDD] disabled:opacity-30"><span className="rtl:-scale-x-100" aria-hidden="true">›</span></button>
      </div>
    </nav>
  );
}

/** 1 … 4 5 6 … 12 */
function pageWindow(page: number, total: number): (number | null)[] {
  const wanted = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...wanted].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i && n - sorted[i - 1] > 1 ? [null, n] : [n]));
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const t = useAdminT();
  return (
    <label className="relative block w-full max-w-xs">
      <span className="sr-only">{t("common.search", "Search")}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? t("common.search_placeholder", "Search…")}
        className="h-10 w-full rounded-xl border border-[#E2D6BF] bg-white/80 px-3 text-[13px] outline-none transition focus:border-[#B08D57] focus:bg-white"
      />
    </label>
  );
}

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

/** Infinite-scroll wiring for a DataTable (from `useListPage(...).scroll`). */
export interface InfiniteScroll {
  onLoadMore: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  /** Total rows on the server (meta.totalItems). */
  total?: number | null;
}

/**
 * Sizing for a scroll box inside a full-height list screen: on desktop it takes exactly the space left
 * in its flex column (the page itself never scrolls); on small screens it is capped so the page can scroll.
 */
export const SCROLL_BOX_HEIGHT = "max-h-[70vh] lg:max-h-none lg:min-h-0 lg:flex-1";

/** Root of a list screen: fills <main> on desktop so only the table box scrolls. */
export function ListScreen({ children }: { children: ReactNode }) {
  return <div className="flex flex-col lg:min-h-0 lg:flex-1">{children}</div>;
}

/** Card holding a scrolling table: takes the remaining height of a ListScreen. */
export function TableCard({ children }: { children: ReactNode }) {
  return <section className={`${glass} relative flex flex-col overflow-hidden lg:min-h-0 lg:flex-1`}>{children}</section>;
}

/** Bottom of an infinite list: sentinel watched by an IntersectionObserver rooted on the scroll box. */
function InfiniteFooter({ scroll, loaded, rootRef, colSpan }: { scroll: InfiniteScroll; loaded: number; rootRef: RefObject<HTMLDivElement | null>; colSpan: number }) {
  const t = useAdminT();
  const sentinelRef = useRef<HTMLTableRowElement>(null);
  const { hasMore, isLoadingMore, onLoadMore } = scroll;
  const loadRef = useRef(onLoadMore);
  useEffect(() => {
    loadRef.current = onLoadMore;
  });

  useEffect(() => {
    // Re-created after every page so a still-visible sentinel keeps loading until the box is full.
    if (!hasMore || isLoadingMore || !sentinelRef.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && loadRef.current(), {
      root: rootRef.current,
      rootMargin: "0px 0px 160px 0px",
    });
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, loaded, rootRef]);

  return (
    <tr ref={sentinelRef} className="border-t border-[#F1EBDF]">
      <td colSpan={colSpan} className="px-5 py-3 text-center text-xs text-[#8F8676]">
        {isLoadingMore ? (
          <span className="inline-flex items-center gap-2" role="status">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#ECE4D4] border-t-[#B08D57]" aria-hidden="true" />
            {t("common.loading_more", "Loading more…")}
          </span>
        ) : hasMore ? (
          <span className="inline-flex items-center gap-3">
            {scroll.total ? t("common.showing_of", "Showing {loaded} of {total}", { loaded, total: scroll.total }) : t("common.showing", "Showing {loaded}", { loaded })}
            <button type="button" onClick={onLoadMore} className="min-h-8 rounded-lg border border-[#D9CFBC] bg-white px-3 text-xs font-medium text-[#0B0B0B] hover:border-[#B08D57]">
              {t("common.load_more", "Load more")}
            </button>
          </span>
        ) : (
          t("common.all_loaded", "All {count} loaded", { count: scroll.total ?? loaded })
        )}
      </td>
    </tr>
  );
}

/**
 * Responsive table: scrolls horizontally on small screens. With `scroll` it becomes an infinite list:
 * a fixed-height scroll box with a sticky header that appends the next page when its bottom is reached.
 */
export function DataTable<T extends object>({
  rows,
  columns,
  rowKey,
  isLoading,
  empty,
  scroll,
  boxClassName = SCROLL_BOX_HEIGHT,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey?: (row: T) => string;
  isLoading?: boolean;
  empty?: string;
  scroll?: InfiniteScroll;
  /** Height classes for the scroll box (infinite mode). */
  boxClassName?: string;
}) {
  const t = useAdminT();
  const boxRef = useRef<HTMLDivElement>(null);
  if (isLoading && !rows.length) return <Spinner />;
  if (!rows.length) return <EmptyState title={empty ?? t("common.empty", "Nothing here yet")} />;
  const thSticky = scroll ? "sticky top-0 z-10 bg-[#FBF7EF] shadow-[inset_0_-1px_0_#EFE5D2]" : "";
  return (
    <div ref={boxRef} className={scroll ? `relative overflow-auto overscroll-contain ${boxClassName}` : "relative overflow-x-auto"}>
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="bg-[#FBF7EF]/80 text-start text-[11px] uppercase tracking-[0.14em] text-[#7A7266]">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-5 py-3 font-medium ${thSticky} ${c.className ?? ""}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={isLoading ? "opacity-60" : ""}>
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row) : ((row as { id?: string }).id ?? String(index))} className="border-t border-[#F3EBDC] transition-colors hover:bg-[#FBF5EA]/70">
              {columns.map((c) => (
                <td key={c.key} className={`px-5 py-3 align-middle text-[#2A2620] ${c.className ?? ""}`}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
          {scroll ? <InfiniteFooter scroll={scroll} loaded={rows.length} rootRef={boxRef} colSpan={columns.length} /> : null}
        </tbody>
      </table>
    </div>
  );
}
