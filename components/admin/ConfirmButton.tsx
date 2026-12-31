"use client";

import { useEffect, useState } from "react";
import { useAdminT } from "./i18n";

const CONFIRM_WINDOW_MS = 4000;

/** Two-step destructive action: first click arms it ("Confirm?"), second click runs it. No browser dialog. */
export default function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  disabled,
}: {
  label?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const t = useAdminT();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      className={`min-h-9 rounded-lg px-3 text-xs font-medium transition disabled:opacity-40 ${
        armed ? "bg-[#A3271B] text-white" : "text-[#A3271B] hover:bg-[#FDF3F2]"
      }`}
    >
      {armed ? (confirmLabel ?? t("common.confirm_delete", "Confirm delete")) : (label ?? t("common.delete", "Delete"))}
    </button>
  );
}
