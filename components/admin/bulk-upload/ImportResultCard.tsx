"use client";

import { tm, useAdminT } from "@/components/admin/i18n";
import { Button } from "@/components/admin/ui";
import type { BulkImportResult } from "@/types/models";
import { SHEET_KEYS, SHEET_TITLES } from "./constants";

/** Success summary after an import: counts per sheet and links to the catalogue screens. */
export default function ImportResultCard({ result, onReset }: { result: BulkImportResult; onReset: () => void }) {
  const t = useAdminT();
  return (
    <div className="space-y-4" role="status">
      <div className="rounded-xl border border-[#CDE9D6] bg-[#F1FAF4] px-4 py-3 text-[13px] text-[#1F6B3A]">
        {result.stock_movements === 1
          ? t("bulk_upload.result.complete_one", "Import complete. 1 stock movement recorded in inventory history; the storefront shows the changes now.")
          : t("bulk_upload.result.complete_many", "Import complete. {count} stock movements recorded in inventory history; the storefront shows the changes now.", { count: result.stock_movements })}
      </div>
      {result.images && result.images.copied > 0 && (
        <p className="text-[13px] text-[#5E5A52]">
          {t("bulk_upload.result.images_copied", "{count} image(s) copied to Cloudinary.", { count: result.images.copied })}
        </p>
      )}
      {result.images && result.images.failed.length > 0 && (
        <details className="rounded-xl border border-[#F1D9B5] bg-[#FFF8EC] px-4 py-3 text-[13px] text-[#8A5A14]">
          <summary className="cursor-pointer font-medium">
            {t("bulk_upload.result.images_failed", "{count} image(s) couldn't be copied to Cloudinary and were left out", { count: result.images.failed.length })}
          </summary>
          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
            {result.images.failed.map((f, i) => (
              <li key={`${f.sheet}-${f.row}-${i}`} className="break-all">
                <span className="font-medium">
                  {t("bulk_upload.result.image_failed_row", "{sheet} row {row}", { sheet: tm(t, SHEET_TITLES[f.sheet]), row: f.row })}
                </span>
                {": "}
                <span dir="ltr">{f.url}</span> <span className="text-[#5E5A52]">({f.error})</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="overflow-x-auto rounded-xl border border-[#EFE5D2] bg-white/70">
        <table className="w-full min-w-[420px] text-start text-[13px]">
          <thead className="bg-[#FBF8F2] text-[11px] uppercase tracking-[0.12em] text-[#5E5A52]">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">{t("bulk_upload.col.sheet", "Sheet")}</th>
              <th scope="col" className="px-3 py-2 font-medium">{t("bulk_upload.col.created", "Created")}</th>
              <th scope="col" className="px-3 py-2 font-medium">{t("bulk_upload.col.updated", "Updated")}</th>
              <th scope="col" className="px-3 py-2 font-medium">{t("bulk_upload.col.skipped", "Skipped")}</th>
            </tr>
          </thead>
          <tbody>
            {SHEET_KEYS.map((key) => (
              <tr key={key} className="border-t border-[#F3EDE1]">
                <td className="px-3 py-2 font-medium">{tm(t, SHEET_TITLES[key])}</td>
                <td className="px-3 py-2 tabular-nums text-[#1F6B3A]">{result.sheets[key].create}</td>
                <td className="px-3 py-2 tabular-nums text-[#1D4F91]">{result.sheets[key].update}</td>
                <td className="px-3 py-2 tabular-nums text-[#5E5A52]">{result.sheets[key].skip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button href="/admin/products" variant="secondary">{t("bulk_upload.result.view_products", "View products")}</Button>
        <Button href="/admin/categories" variant="secondary">{t("bulk_upload.result.view_categories", "View categories")}</Button>
        <Button href="/admin/brands" variant="secondary">{t("bulk_upload.result.view_brands", "View brands")}</Button>
        <Button variant="ghost" onClick={onReset}>{t("bulk_upload.result.upload_another", "Upload another file")}</Button>
      </div>
    </div>
  );
}
