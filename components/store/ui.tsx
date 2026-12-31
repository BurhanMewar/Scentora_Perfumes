"use client";

import type { ReactNode } from "react";
import { useT } from "@/i18n/I18nProvider";
import { MistSparkles } from "./PerfumeSprayArt";

/**
 * Storefront design kit: the champagne-glass language of the admin console, tuned for a perfume shop.
 * Surfaces use the `sf-glass` / `sf-glass-strong` / `sf-popover` classes from app/globals.css.
 */
export const sf = {
  glass: "sf-glass rounded-3xl",
  card: "sf-glass rounded-2xl",
  /** Panels whose text must stay AA over the canvas (forms, summaries). */
  panel: "sf-glass-strong rounded-3xl",
  btnPrimary: "sf-btn sf-btn-primary",
  btnSecondary: "sf-btn sf-btn-secondary",
  btnDark: "sf-btn sf-btn-dark",
  link: "inline-flex min-h-11 items-center gap-1 text-[11px] uppercase tracking-[0.22em] text-[#7A5A28] underline-offset-4 transition hover:text-[#0B0B0B] hover:underline",
  input: "sf-input",
  label: "sf-label",
  chip: "sf-chip",
  iconButton:
    "relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#0B0B0B] transition hover:bg-white/70 hover:text-[#7A5A28]",
  container: "mx-auto w-full max-w-[1320px] px-4 sm:px-6",
} as const;

/** Titles get the gold dot from CSS (.sf-dot); drop a trailing full stop so it isn't doubled. */
export const undot = (title: ReactNode) => (typeof title === "string" ? title.replace(/\.\s*$/, "") : title);

/** Soft-tinted pills (same tones as the console). */
export const tones = {
  neutral: "bg-[#F3EDE1] text-[#4A443B]",
  gold: "bg-[#F6EEDD] text-[#7A5A28]",
  green: "bg-[#E5F4EA] text-[#1F6B3A]",
  blue: "bg-[#E8F0FB] text-[#1D4F91]",
  amber: "bg-[#FDF1DA] text-[#8A4B0B]",
  red: "bg-[#FBE7E5] text-[#A3271B]",
  rose: "bg-[#F8E6E6] text-[#8E4B57]",
} as const;
export type Tone = keyof typeof tones;

export function Pill({ children, tone = "gold", className = "" }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Page title block: eyebrow, Bodoni title with the gold dot, optional intro. */
export function PageTitle({
  eyebrow,
  title,
  description,
  center = false,
  actions,
  as: Tag = "h1",
  className = "",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  center?: boolean;
  actions?: ReactNode;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-end gap-4 ${center ? "justify-center text-center" : "justify-between"} ${className}`}>
      <div className={`min-w-0 ${center ? "mx-auto" : ""}`}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <Tag className="sf-dot mt-2 font-display text-[32px] font-normal leading-[1.1] text-[#0B0B0B] sm:text-[40px]">{undot(title)}</Tag>
        {description ? <div className={`mt-3 max-w-xl text-[14px] leading-relaxed text-[#5E5A52] ${center ? "mx-auto" : ""}`}>{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

/** Empty / not-found state with the gold mist sparkles. */
export function EmptyState({ title, body, action, className = "" }: { title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`px-6 py-14 text-center sm:py-20 ${className}`}>
      <MistSparkles className="mx-auto mb-4 h-14 w-28" />
      <p className="sf-dot font-display text-[26px] leading-tight text-[#0B0B0B] sm:text-[30px]">{undot(title)}</p>
      {body ? <div className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-[#5E5A52]">{body}</div> : null}
      {action ? <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Notice({ tone = "red", children, className = "" }: { tone?: "red" | "green" | "gold"; children: ReactNode; className?: string }) {
  const styles = {
    red: "border-[#F2C9C4] bg-[#FDF3F2] text-[#A3271B]",
    green: "border-[#CDE9D6] bg-[#F1FAF4] text-[#1F6B3A]",
    gold: "border-[#E9D9B6] bg-[#FBF5EA] text-[#2A2620]",
  }[tone];
  return (
    <p role={tone === "red" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${styles} ${className}`}>
      {children}
    </p>
  );
}

/** Soft shimmer block for skeletons. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-white/55 ${className}`} aria-hidden="true" />;
}

/**
 * Depth behind the glass: fixed soft gold / champagne / rose glows and faint perfume-mist swirls,
 * so the cards' backdrop blur has something to blur.
 */
export function StoreBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(246,238,221,0.95)_0%,rgba(251,247,239,0.75)_45%,rgba(240,226,200,0.85)_100%)]" />
      <span className="absolute -left-32 -top-32 h-[460px] w-[460px] rounded-full bg-[#E8B64A]/25 blur-[100px]" />
      <span className="absolute right-[-160px] top-[16%] h-[480px] w-[480px] rounded-full bg-[#E9C7BE]/40 blur-[110px]" />
      <span className="absolute bottom-[-180px] left-[25%] h-[480px] w-[620px] rounded-full bg-[#E9D9B6]/60 blur-[120px]" />
      <span className="absolute bottom-[12%] right-[10%] h-[260px] w-[260px] rounded-full bg-[#B08D57]/15 blur-[90px]" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.22]" preserveAspectRatio="none" viewBox="0 0 1200 800">
        <path d="M-40 620 C 180 520, 320 700, 560 600 S 940 420, 1240 520" fill="none" stroke="#C9A86A" strokeWidth="1.2" />
        <path d="M-40 680 C 220 600, 360 760, 620 660 S 980 500, 1240 600" fill="none" stroke="#E9D9B6" strokeWidth="1" />
        <path d="M200 -20 C 260 140, 120 240, 240 380" fill="none" stroke="#E9D9B6" strokeWidth="1" />
        <path d="M1000 -20 C 940 160, 1080 260, 960 420" fill="none" stroke="#E9D9B6" strokeWidth="1" />
      </svg>
    </div>
  );
}

/**
 * Page-level loader in the console's BrandLoader style: a bottle filling with gold, mist from the atomizer,
 * the wordmark and a shimmer bar. Pure CSS; still under prefers-reduced-motion.
 */
export function PageLoader({ label, className = "" }: { label?: string; className?: string }) {
  const t = useT("storefront");
  return (
    <div role="status" aria-live="polite" className={`sf-loader flex min-h-[55vh] flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
      <style>{LOADER_CSS}</style>
      <div className="relative h-[140px] w-[124px]">
        <span className="sf-l-halo absolute left-1/2 top-[58%] h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(232,182,74,0.35),rgba(176,141,87,0.08)_60%,transparent_72%)] blur-md" aria-hidden="true" />
        <span aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sf-l-mist absolute left-[28px] top-[31px] h-2.5 w-2.5 rounded-full bg-[#E9D9B6]" style={{ animationDelay: `${i * 0.38}s` }} />
          ))}
        </span>
        <svg viewBox="0 0 150 170" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="sf-l-glass" x1="0" x2="1">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="0.5" stopColor="#FBF7EF" stopOpacity="0.55" />
              <stop offset="1" stopColor="#EFE5D2" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="sf-l-liquid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F2C96B" />
              <stop offset="1" stopColor="#B08D57" />
            </linearGradient>
            <linearGradient id="sf-l-cap" x1="0" x2="1">
              <stop offset="0" stopColor="#8A6A35" />
              <stop offset="0.45" stopColor="#E9D9B6" />
              <stop offset="1" stopColor="#8A6A35" />
            </linearGradient>
            <clipPath id="sf-l-body">
              <rect x="42" y="66" width="76" height="92" rx="16" />
            </clipPath>
          </defs>
          <path d="M66 46 C 52 46, 46 40, 40 40" fill="none" stroke="#B08D57" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="40" r="4" fill="#B08D57" />
          <rect x="64" y="30" width="32" height="22" rx="5" fill="url(#sf-l-cap)" />
          <rect x="70" y="52" width="20" height="14" rx="3" fill="#D8C49A" />
          <g clipPath="url(#sf-l-body)">
            <g className="sf-l-fill">
              <path className="sf-l-wave" d="M0 0 Q 18 -6 37 0 T 75 0 T 112 0 T 150 0 T 187 0 T 225 0 V 120 H 0 Z" fill="url(#sf-l-liquid)" opacity="0.92" />
            </g>
          </g>
          <rect x="42" y="66" width="76" height="92" rx="16" fill="url(#sf-l-glass)" fillOpacity="0.35" stroke="#B08D57" strokeOpacity="0.55" strokeWidth="1.5" />
          <rect x="50" y="74" width="7" height="62" rx="3.5" fill="#FFFFFF" opacity="0.55" />
          <rect x="62" y="102" width="36" height="22" rx="2" fill="#FBF7EF" fillOpacity="0.85" stroke="#B08D57" strokeOpacity="0.5" />
          <text x="80" y="117" textAnchor="middle" fontFamily="Georgia, serif" fontSize="12" fill="#8A6A35">
            S
          </text>
        </svg>
      </div>
      <p className="mt-3 font-display text-[22px] tracking-[0.42em] ps-[0.42em] text-[#0B0B0B]" dir="ltr">{t("brand.wordmark", "SCENTUB")}</p>
      <span className="relative mt-5 block h-[2px] w-40 overflow-hidden rounded-full bg-[#EFE5D2]" aria-hidden="true">
        <span className="sf-l-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#B08D57] to-transparent" />
      </span>
      <p className="mt-4 text-[13px] tracking-[0.04em] text-[#5E5A52]">{label ?? t("common.preparing", "Preparing your fragrances")}…</p>
    </div>
  );
}

const LOADER_CSS = `
.sf-loader .sf-l-fill { animation: sf-l-fill 2.8s cubic-bezier(.45,.05,.35,1) infinite; transform: translateY(158px); }
.sf-loader .sf-l-wave { animation: sf-l-wave 1.6s linear infinite; }
.sf-loader .sf-l-mist { opacity: 0; filter: blur(3px); animation: sf-l-mist 1.9s ease-out infinite; }
.sf-loader .sf-l-halo { transform: translate(-50%, -50%); animation: sf-l-halo 2.8s ease-in-out infinite; }
.sf-loader .sf-l-bar { animation: sf-l-bar 1.4s ease-in-out infinite; }
@keyframes sf-l-fill { 0% { transform: translateY(158px); } 70%, 82% { transform: translateY(84px); } 100% { transform: translateY(158px); } }
@keyframes sf-l-wave { from { transform: translateX(0); } to { transform: translateX(-75px); } }
@keyframes sf-l-mist { 0% { opacity: 0; transform: translate(0, 0) scale(.4); } 20% { opacity: .9; } 100% { opacity: 0; transform: translate(-30px, -26px) scale(2.6); } }
@keyframes sf-l-halo { 0%, 100% { opacity: .55; transform: translate(-50%, -50%) scale(.92); } 50% { opacity: 1; transform: translate(-50%, -50%) scale(1.06); } }
@keyframes sf-l-bar { 0% { transform: translateX(-110%); } 100% { transform: translateX(330%); } }
@media (prefers-reduced-motion: reduce) {
  .sf-loader .sf-l-fill { animation: none; transform: translateY(96px); }
  .sf-loader .sf-l-wave, .sf-loader .sf-l-mist, .sf-loader .sf-l-halo, .sf-loader .sf-l-bar { animation: none; }
}
`;
