"use client";

import { Eye, EyeOff } from "lucide-react";
import { type InputHTMLAttributes, type ReactNode, useId, useState } from "react";
import PerfumeSprayArt, { MistSparkles } from "./PerfumeSprayArt";
import StoreBreadcrumbs, { type Crumb } from "./StoreBreadcrumbs";
import { useT } from "@/i18n/I18nProvider";
import { undot } from "./ui";

/**
 * Sign in / create account / reset password frame. Desktop: a contained art panel (perfume-spray
 * illustration on a warm champagne gradient with soft mist and a Bodoni brand line) beside a glass form
 * card. Mobile: the art becomes a ~160px band above the form.
 */
export default function AuthFrame({
  breadcrumbs,
  line,
  children,
}: {
  breadcrumbs: Crumb[];
  line?: string;
  children: ReactNode;
}) {
  const t = useT("storefront");
  return (
    <>
      <StoreBreadcrumbs items={breadcrumbs} contained />
      <main className="mx-auto grid w-full max-w-[1160px] gap-4 px-4 pb-16 pt-5 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:gap-8 lg:pt-8">
        <ArtPanel line={line ?? t("auth.art_line", "Scents that stay with you.")} />
        <div className="flex items-center justify-center">{children}</div>
      </main>
    </>
  );
}

function ArtPanel({ line }: { line: string }) {
  const t = useT("storefront");
  return (
    <div
      aria-hidden="true"
      className="relative isolate flex h-[160px] items-center overflow-hidden rounded-[26px] border border-[#EFE5D2] bg-[linear-gradient(150deg,#FBF4E6_0%,#F3E4C6_45%,#EAD3A8_100%)] shadow-[0_30px_60px_-36px_rgba(122,90,40,0.55)] lg:h-auto lg:max-h-[640px] lg:min-h-[560px] lg:flex-col lg:justify-between lg:rounded-[32px]"
    >
      <span className="absolute -start-16 -top-20 -z-10 h-64 w-64 rounded-full bg-white/60 blur-3xl" />
      <span className="absolute -bottom-24 end-[-60px] -z-10 h-72 w-72 rounded-full bg-[#E8B64A]/25 blur-3xl" />
      <span className="absolute end-[18%] top-[20%] -z-10 h-40 w-40 rounded-full bg-[#E9C7BE]/40 blur-3xl" />
      <svg className="absolute inset-0 -z-10 h-full w-full opacity-40" preserveAspectRatio="none" viewBox="0 0 600 600">
        <path d="M-20 460 C 120 380, 240 520, 380 430 S 560 300, 640 360" fill="none" stroke="#C9A86A" strokeWidth="1" />
        <path d="M-20 510 C 140 450, 260 580, 400 490 S 580 380, 640 430" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>

      <div className="relative z-[1] min-w-0 flex-1 ps-5 sm:ps-8 lg:flex-none lg:px-12 lg:pt-12">
        <p className="hidden text-[10px] uppercase tracking-[0.42em] text-[#7A5A28] sm:block">{t("auth.art_brand", "Scentub Parfums")}</p>
        <p className="sf-dot font-display text-[20px] leading-[1.15] text-[#0B0B0B] sm:mt-2 sm:text-[28px] lg:mt-4 lg:max-w-sm lg:text-[44px]">{line.replace(/\.\s*$/, "")}</p>
        <MistSparkles className="mt-4 hidden h-10 w-20 lg:block" />
      </div>
      <PerfumeSprayArt className="relative z-[1] h-[130px] w-auto max-w-[56%] shrink-0 sm:h-[150px] sm:max-w-none lg:h-auto lg:w-full lg:max-w-[560px] lg:self-center lg:px-6 lg:pb-6" title={t("auth.art_title", "Perfume bottles releasing a soft golden mist")} />
    </div>
  );
}

/** Glass card holding an auth form. */
export function AuthCard({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="sf-glass-strong w-full max-w-[460px] rounded-[28px] p-6 sm:p-9">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1 className="sf-dot mt-2 font-display text-[32px] font-normal leading-tight sm:text-[38px]">{undot(title)}</h1>
      {subtitle ? <div className="mt-2 text-[14px] leading-relaxed text-[#5E5A52]">{subtitle}</div> : null}
      {children}
    </div>
  );
}

/** Input with a floating label (and a show / hide toggle for passwords). */
export function FloatingInput({ label, className = "", type = "text", ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [reveal, setReveal] = useState(false);
  const t = useT("storefront");
  const isPassword = type === "password";
  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        type={isPassword && reveal ? "text" : type}
        placeholder=" "
        className={`peer block h-14 w-full rounded-2xl border border-[#E2D6BF] bg-white/85 px-4 pb-2 pt-6 text-[15px] text-[#0B0B0B] outline-none transition focus:border-[#B08D57] focus:bg-white focus:shadow-[0_0_0_3px_rgba(176,141,87,0.18)] ${isPassword ? "pe-14" : ""}`}
        {...rest}
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute start-4 top-1/2 origin-left -translate-y-1/2 rtl:origin-right text-[15px] text-[#7A7266] transition-all peer-focus:top-[18px] peer-focus:text-[11px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-[#7A5A28] peer-[:not(:placeholder-shown)]:top-[18px] peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.14em]"
      >
        {label}
      </label>
      {isPassword ? (
        <button
          type="button"
          onClick={() => setReveal((r) => !r)}
          aria-label={reveal ? t("auth.hide_password", "Hide password") : t("auth.show_password", "Show password")}
          aria-pressed={reveal}
          aria-controls={id}
          className="absolute end-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-[#5E5A52] hover:bg-[#F6EEDD] hover:text-[#7A5A28]"
        >
          {reveal ? <EyeOff size={17} strokeWidth={1.5} /> : <Eye size={17} strokeWidth={1.5} />}
        </button>
      ) : null}
    </div>
  );
}
