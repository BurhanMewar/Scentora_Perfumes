import { type Msg, msg } from "@/components/admin/i18n";
import type { BulkImportMode, BulkRowAction, BulkSheetKey } from "@/types/models";

export const SHEET_KEYS: BulkSheetKey[] = ["categories", "brands", "collections", "products", "variants"];

/** Sheet names in the UI language (the workbook's own sheet names stay English). */
export const SHEET_TITLES: Record<BulkSheetKey, Msg> = {
  categories: msg("bulk_upload.sheet.categories", "Categories"),
  brands: msg("bulk_upload.sheet.brands", "Brands"),
  collections: msg("bulk_upload.sheet.collections", "Collections"),
  products: msg("bulk_upload.sheet.products", "Products"),
  variants: msg("bulk_upload.sheet.variants", "Variants"),
};

/** Column names are the workbook's real headers, so they are not translated. */
export const SHEET_GUIDE: { key: BulkSheetKey; keyColumn: string; columns: string[]; note: Msg }[] = [
  { key: "categories", keyColumn: "slug", columns: ["name*", "slug", "parent_category", "is_active"], note: msg("bulk_upload.guide.categories", "Parents by name, in this file or existing.") },
  { key: "brands", keyColumn: "slug", columns: ["name*", "slug", "logo_url", "website_url"], note: msg("bulk_upload.guide.brands", "Matched by slug (or the same name).") },
  { key: "collections", keyColumn: "slug", columns: ["name*", "slug", "image_url", "count_label"], note: msg("bulk_upload.guide.collections", "Linked from Products by name.") },
  { key: "products", keyColumn: "model_no", columns: ["model_no*", "name*", "category*", "brand*", "collections", "image_urls"], note: msg("bulk_upload.guide.products", "Names link category, brand, collections (| separated).") },
  { key: "variants", keyColumn: "sku", columns: ["model_no*", "sku*", "variant_name*", "price*", "stock_quantity"], note: msg("bulk_upload.guide.variants", "Every product needs one; price and stock live here.") },
];

export const MODE_OPTIONS: { value: BulkImportMode; label: Msg; description: Msg }[] = [
  { value: "upsert", label: msg("bulk_upload.mode.upsert", "Create & update"), description: msg("bulk_upload.mode.upsert_desc", "New rows are created, matching records are updated") },
  { value: "create_only", label: msg("bulk_upload.mode.create_only", "Create only"), description: msg("bulk_upload.mode.create_only_desc", "Rows matching an existing record are skipped") },
];

/** Row action labels in the validation preview. */
export const ACTION_LABELS: Record<BulkRowAction, Msg> = {
  create: msg("bulk_upload.action.create", "Create"),
  update: msg("bulk_upload.action.update", "Update"),
  skip: msg("bulk_upload.action.skip", "Skip"),
  error: msg("bulk_upload.action.error", "Error"),
};

export const XLSX_ACCEPT = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const PERMISSION_CODE = "BULK_UPLOAD";

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/** Saves a blob through a temporary link. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (value: string | number | null) => {
  const text = value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toCsv(header: string[], rows: (string | number | null)[][]) {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}
