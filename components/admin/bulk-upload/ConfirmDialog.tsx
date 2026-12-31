"use client";

import { useEffect, useRef } from "react";
import { useAdminT } from "@/components/admin/i18n";
import { Button } from "@/components/admin/ui";

/** Small modal confirm (Esc / backdrop cancel, focus on the confirm button). */
export default function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useAdminT();
  const confirmRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    confirmRef.current?.querySelector<HTMLButtonElement>("button[data-confirm]")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-confirm-title"
        ref={confirmRef}
        onClick={(e) => e.stopPropagation()}
        className="cms-glass w-full max-w-md rounded-2xl bg-[#FFFDF8] p-5 shadow-xl"
      >
        <h2 id="bulk-confirm-title" className="font-[family-name:var(--font-cms-display)] text-[1.5rem] text-[#0B0B0B]">
          {title}
        </h2>
        <div className="mt-2 text-[13px] text-[#4A443B]">{children}</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>{t("common.cancel", "Cancel")}</Button>
          <span data-confirm-wrap>
            <ConfirmAction label={confirmLabel} onClick={onConfirm} />
          </span>
        </div>
      </div>
    </div>
  );
}

function ConfirmAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      data-confirm
      onClick={onClick}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#A07A40] to-[#8A6A35] px-4 text-[13px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(138,106,53,0.8)] hover:from-[#8A6A35] hover:to-[#76592B]"
    >
      {label}
    </button>
  );
}
