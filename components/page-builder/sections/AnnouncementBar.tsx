"use client";

import { X } from "lucide-react";
import type { PageSettings } from "@/types/models";
import { useT } from "@/i18n/I18nProvider";
import { SmartLink, str } from "./shared";

/**
 * Slim ink strip above the floating header. `onDismiss` adds a close button (the site header passes it;
 * the page-builder preview renders the bar without one).
 */
export default function AnnouncementBar({ settings, onDismiss }: { settings: PageSettings; onDismiss?: () => void }) {
  const t = useT("storefront");
  const text = str(settings, "text");
  if (!text) return null;
  const href = str(settings, "href");
  const textClass = "block min-w-0 px-1 py-2 text-center text-[10px] uppercase leading-snug tracking-[0.18em] text-[#E9D9B6] sm:text-[11px] sm:tracking-[0.26em]";
  return (
    <div className="relative z-[41] flex min-h-10 items-center justify-center bg-[linear-gradient(90deg,#0B0B0B,#2A2620_50%,#0B0B0B)] ps-11 pe-11">
      {href ? (
        <SmartLink href={href} className={`${textClass} hover:text-white`}>
          {text}
        </SmartLink>
      ) : (
        <p className={textClass}>{text}</p>
      )}
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("common.dismiss_announcement", "Dismiss announcement")}
          className="absolute end-0 top-0 grid h-full min-h-10 w-11 place-items-center text-[#E9D9B6]/80 transition hover:text-white"
        >
          <X size={14} strokeWidth={1.6} />
        </button>
      ) : null}
    </div>
  );
}
