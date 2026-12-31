"use client";

import type { ReactNode } from "react";
import { useAdminT } from "@/components/admin/i18n";
import { glass } from "@/components/admin/ui";

/** One numbered step of the bulk upload flow (glass card with a step badge). */
export default function StepCard({
  step,
  title,
  description,
  state,
  action,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  /** done = gold check, active = gold number, idle = muted number. */
  state: "done" | "active" | "idle";
  action?: ReactNode;
  children?: ReactNode;
}) {
  const t = useAdminT();
  const badge =
    state === "done"
      ? "bg-gradient-to-b from-[#A07A40] to-[#8A6A35] text-white"
      : state === "active"
        ? "border border-[#B08D57] bg-[#F6EEDD] text-[#8A6A35]"
        : "border border-[#E2D6BF] bg-white/70 text-[#5E5A52]";
  return (
    <section className={`${glass} relative ${state === "idle" ? "opacity-80" : ""}`} aria-labelledby={`bulk-step-${step}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFE5D2] px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${badge}`} aria-hidden="true">
            {state === "done" ? "✓" : step}
          </span>
          <div className="min-w-0">
            <h2 id={`bulk-step-${step}`} className="text-[15px] font-medium text-[#0B0B0B]">
              <span className="sr-only">{t("bulk_upload.step_sr", "Step {step}:", { step })} </span>
              {title}
            </h2>
            {description ? <p className="mt-0.5 text-[12.5px] text-[#5E5A52]">{description}</p> : null}
          </div>
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
      {children ? <div className="px-4 py-4 sm:px-5">{children}</div> : null}
    </section>
  );
}
