"use client";

import { useState } from "react";
import DropZone from "@/components/admin/bulk-upload/DropZone";
import { Drawer } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import { Alert, Badge, Button, Spinner } from "@/components/admin/ui";
import type { StockSheetReport, StockSheetResult } from "@/types/models";
import { inventoryAPI } from "@/utils/apiService";

/**
 * Inventory › Import stock sheet: upload the edited export, check it (dry run), then apply.
 * Every filled `new_available` becomes that size's available stock; blank rows are left alone.
 */
export default function StockSheetDrawer({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const t = useAdminT();
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<StockSheetReport | null>(null);
  const [result, setResult] = useState<StockSheetResult | null>(null);
  const [busy, setBusy] = useState<"check" | "import" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = (picked: File | null) => {
    setFile(picked);
    setReport(null);
    setResult(null);
    setError(null);
  };

  async function check() {
    if (!file) return;
    setBusy("check");
    setError(null);
    const res = await inventoryAPI.checkSheet(file).catch(() => null);
    setBusy(null);
    if (!res) return setError(t("inventory.sheet.network_error", "Network error. Please try again."));
    if (!res.success) return setError(res.errors?.join("\n") || res.message);
    setReport(res.data);
  }

  async function apply() {
    if (!file || !report?.valid || !report.changes) return;
    setBusy("import");
    setError(null);
    const res = await inventoryAPI.importSheet(file).catch(() => null);
    setBusy(null);
    if (!res) return setError(t("inventory.sheet.network_error", "Network error. Please try again."));
    if (!res.success) return setError(res.errors?.join("\n") || res.message);
    setResult(res.data);
    setReport(null);
    setFile(null);
    onImported();
  }

  const canApply = !!report?.valid && report.changes > 0 && !result;

  return (
    <Drawer
      open
      wide
      eyebrow={t("inventory.title", "Inventory")}
      title={t("inventory.sheet.title", "Import stock sheet")}
      onClose={onClose}
      error={error}
      onSubmit={canApply ? apply : undefined}
      submitLabel={report ? t("inventory.sheet.apply", "Update {count} sizes", { count: report.changes }) : undefined}
      isSubmitting={busy === "import"}
      submitDisabled={!canApply || busy !== null}
    >
      <ol className="list-decimal space-y-1 ps-5 text-[13px] text-[#4A443B]">
        <li>{t("inventory.sheet.step_filter", "Filter the list (for example Out of stock), then click Export.")}</li>
        <li>{t("inventory.sheet.step_fill", "In Excel, type the units available for sale in the new_available column. Leave a row blank to keep its stock.")}</li>
        <li>{t("inventory.sheet.step_upload", "Upload the file here and check it. Nothing is saved until you click Update.")}</li>
      </ol>

      {result ? (
        <Alert tone="green">
          {t("inventory.sheet.done", "Stock updated for {updated} sizes ({unchanged} already matched, {blank} left blank).", {
            updated: result.updated,
            unchanged: result.unchanged,
            blank: result.blank,
          })}
        </Alert>
      ) : null}

      <DropZone file={file} onFile={pick} disabled={busy !== null} />
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={check} disabled={!file || busy !== null}>
          {busy === "check" ? t("inventory.sheet.checking", "Checking…") : report ? t("inventory.sheet.check_again", "Check again") : t("inventory.sheet.check", "Check file")}
        </Button>
        {busy === "check" ? <Spinner /> : null}
      </div>

      {report ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-[13px]">
            <Badge tone="green">{t("inventory.sheet.count_changes", "{count} to update", { count: report.changes })}</Badge>
            <Badge tone="neutral">{t("inventory.sheet.count_unchanged", "{count} already match", { count: report.unchanged })}</Badge>
            <Badge tone="neutral">{t("inventory.sheet.count_blank", "{count} left blank", { count: report.blank })}</Badge>
            {report.total_errors ? <Badge tone="red">{t("inventory.sheet.count_errors", "{count} errors", { count: report.total_errors })}</Badge> : null}
          </div>

          {report.errors.length ? (
            <SheetTable
              caption={t("inventory.sheet.errors_title", "Fix these rows, then upload the file again")}
              head={[t("inventory.sheet.col.row", "Row"), "SKU", t("inventory.sheet.col.problem", "Problem")]}
              rows={report.errors.map((e) => [e.row, e.sku ?? "—", <span key="m" className="text-[#A3271B]">{e.message}</span>])}
            />
          ) : null}

          {report.valid && !report.changes ? (
            <p className="text-[13px] text-[#5E5A52]">{t("inventory.sheet.nothing", "Nothing to update: fill the new_available column for the sizes you want to change.")}</p>
          ) : null}

          {report.preview.length ? (
            <SheetTable
              caption={
                report.changes > report.preview.length
                  ? t("inventory.sheet.preview_partial", "First {shown} of {count} changes", { shown: report.preview.length, count: report.changes })
                  : t("inventory.sheet.preview", "Changes")
              }
              head={[t("inventory.product", "Product"), "SKU", t("inventory.available", "Available"), t("inventory.col.change", "Change")]}
              rows={report.preview.map((c) => [
                <span key="p">{c.product} · {c.size}</span>,
                <code key="s" className="text-xs">{c.sku}</code>,
                <span key="a" dir="ltr">{c.available} → <b>{c.new_available}</b></span>,
                <span key="c" dir="ltr" className={c.change > 0 ? "text-[#1F6B3A]" : "text-[#A3271B]"}>{c.change > 0 ? `+${c.change}` : c.change}</span>,
              ])}
            />
          ) : null}
        </div>
      ) : null}
    </Drawer>
  );
}

function SheetTable({ caption, head, rows }: { caption: string; head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6A35]">{caption}</h3>
      <div className="max-h-80 overflow-auto rounded-lg border border-[#ECE4D4]">
        <table className="w-full text-[13px]">
          <thead className="sticky top-0 bg-[#FBF8F2]">
            <tr className="text-start text-[10px] uppercase tracking-[0.14em] text-[#5E5A52]">
              {head.map((h) => (
                <th key={h} scope="col" className="px-3 py-2 text-start font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, i) => (
              <tr key={i} className="border-t border-[#F1EBDF] align-top">
                {cells.map((cell, j) => (
                  <td key={j} className="px-3 py-2">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
