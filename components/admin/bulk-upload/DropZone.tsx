"use client";

import { type DragEvent, useRef, useState } from "react";
import { BULK_UPLOAD_MAX_FILE_MB } from "@/constants/apiConstants";
import { useAdminT } from "@/components/admin/i18n";
import { formatBytes, XLSX_ACCEPT } from "./constants";

const MAX_BYTES = BULK_UPLOAD_MAX_FILE_MB * 1024 * 1024;

/** Drag-and-drop (or click / keyboard) picker for one .xlsx file, with size and type checks. */
export default function DropZone({
  file,
  onFile,
  disabled,
}: {
  file: File | null;
  onFile: (file: File | null) => void;
  disabled?: boolean;
}) {
  const t = useAdminT();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const accept = (picked: File | undefined) => {
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith(".xlsx")) {
      setProblem(t("bulk_upload.drop.only_xlsx", "Only .xlsx workbooks are accepted."));
      return;
    }
    if (picked.size > MAX_BYTES) {
      setProblem(t("bulk_upload.drop.too_big", "The file is {size}; the limit is {max} MB.", { size: formatBytes(picked.size), max: BULK_UPLOAD_MAX_FILE_MB }));
      return;
    }
    setProblem(null);
    onFile(picked);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setOver(false);
    if (!disabled) accept(event.dataTransfer.files?.[0]);
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label={t("bulk_upload.drop.aria", "Choose an .xlsx workbook to upload")}
        onClick={() => !disabled && input.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
          over ? "border-[#B08D57] bg-[#F6EEDD]/70" : "border-[#E2D6BF] bg-white/50 hover:border-[#B08D57]"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#8A6A35]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="text-[14px] font-medium text-[#0B0B0B]">{file ? t("bulk_upload.drop.replace", "Drop another file to replace it") : t("bulk_upload.drop.prompt", "Drag your workbook here, or click to browse")}</p>
        <p className="text-[12px] text-[#5E5A52]">{t("bulk_upload.drop.limits", ".xlsx only · up to {max} MB", { max: BULK_UPLOAD_MAX_FILE_MB })}</p>
        <input
          ref={input}
          type="file"
          accept={XLSX_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {problem ? (
        <p role="alert" className="mt-2 text-[12.5px] text-[#A3271B]">
          {problem}
        </p>
      ) : null}
      {file ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE5D2] bg-white/70 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E5F4EA] text-[11px] font-semibold text-[#1F6B3A]" aria-hidden="true">
              XLSX
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-[#0B0B0B]" dir="auto">{file.name}</p>
              <p className="text-[12px] text-[#5E5A52]" dir="ltr">{formatBytes(file.size)}</p>
            </div>
          </div>
          <button type="button" disabled={disabled} onClick={() => onFile(null)} className="text-[12.5px] font-medium text-[#A3271B] hover:underline disabled:opacity-50">
            {t("common.remove", "Remove")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
