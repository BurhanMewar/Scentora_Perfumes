import type { BulkImportMode, BulkSheetKey } from "@/types/models";

export const SHEET_KEYS: BulkSheetKey[] = ["categories", "brands", "collections", "products", "variants"];

export const SHEET_GUIDE: { key: BulkSheetKey; title: string; keyColumn: string; columns: string[]; note: string }[] = [
  { key: "categories", title: "Categories", keyColumn: "slug", columns: ["name*", "slug", "parent_category", "is_active"], note: "Parents by name, in this file or existing." },
  { key: "brands", title: "Brands", keyColumn: "slug", columns: ["name*", "slug", "logo_url", "website_url"], note: "Matched by slug (or the same name)." },
  { key: "collections", title: "Collections", keyColumn: "slug", columns: ["name*", "slug", "image_url", "count_label"], note: "Linked from Products by name." },
  { key: "products", title: "Products", keyColumn: "model_no", columns: ["model_no*", "name*", "category*", "brand*", "collections", "image_urls"], note: "Names link category, brand, collections (| separated)." },
  { key: "variants", title: "Variants", keyColumn: "sku", columns: ["model_no*", "sku*", "variant_name*", "price*", "stock_quantity"], note: "Every product needs one; price and stock live here." },
];

export const MODE_OPTIONS: { value: BulkImportMode; label: string; description: string }[] = [
  { value: "upsert", label: "Create & update", description: "New rows are created, matching records are updated" },
  { value: "create_only", label: "Create only", description: "Rows matching an existing record are skipped" },
];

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
