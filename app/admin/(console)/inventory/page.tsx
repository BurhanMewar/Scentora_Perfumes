"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ListPage from "@/components/admin/ListPage";
import { Drawer, RowEditButton } from "@/components/admin/form";
import { adminLocale, useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, Button, Spinner, formatDate, humanize, type Column } from "@/components/admin/ui";
import { saveBlob } from "@/components/admin/bulk-upload/constants";
import StockSheetDrawer from "@/components/admin/inventory/StockSheetDrawer";
import Select from "@/components/ui/Select";
import {
  adjustStock,
  clearStockHistory,
  fetchInventory,
  fetchMoreInventory,
  fetchMoreStockHistory,
  fetchStockHistory,
  selectInventory,
  selectInventoryError,
  selectInventoryIsAdjusting,
  selectInventoryIsLoading,
  selectInventoryMeta,
  selectInventoryQuery,
  selectInventoryUpdateError,
  selectStockHistory,
  selectStockHistoryIsLoading,
  selectStockHistoryMeta,
  setLowStockThreshold,
} from "@/slice/InventorySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { InventoryFilters, InventoryQuery, InventoryRow, StockStatus } from "@/types/models";
import { inventoryAPI } from "@/utils/apiService";

const HISTORY_LIMIT = 25;
const STOCK_STATUSES: StockStatus[] = ["out_of_stock", "low_stock", "in_stock"];

function AdjustCell({ row }: { row: InventoryRow }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const busy = useAppSelector(selectInventoryIsAdjusting);
  const [change, setChange] = useState("");
  const value = Number(change);
  const valid = Number.isInteger(value) && value !== 0 && row.quantity + value >= 0;

  return (
    <form
      className="flex items-center justify-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        void dispatch(adjustStock({ variantId: row.variant_id, input: { change: value, type: value > 0 ? "RESTOCK" : "ADJUSTMENT", note: value > 0 ? "Restock from CMS" : "Manual correction from CMS" } })).then(() => setChange(""));
      }}
    >
      <label className="sr-only" htmlFor={`adj-${row.variant_id}`}>{t("inventory.change_stock_for", "Change stock for {sku}", { sku: row.sku })}</label>
      <input id={`adj-${row.variant_id}`} value={change} onChange={(e) => setChange(e.target.value)} placeholder="+10 / −2" dir="ltr" inputMode="numeric" className="h-9 w-24 rounded-lg border border-[#D9CFBC] px-2 text-sm" />
      <button type="submit" disabled={!valid || busy} className="h-9 rounded-lg bg-[#0B0B0B] px-3 text-xs text-white disabled:opacity-40">
        {t("inventory.apply", "Apply")}
      </button>
    </form>
  );
}

/** Movement log for one size (restocks, sales, corrections) plus its low-stock alert level. */
function HistoryDrawer({ row, onClose }: { row: InventoryRow; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const history = useAppSelector(selectStockHistory);
  const meta = useAppSelector(selectStockHistoryMeta);
  const isLoading = useAppSelector(selectStockHistoryIsLoading);
  const error = useAppSelector(selectInventoryError);
  const updateError = useAppSelector(selectInventoryUpdateError);
  const busy = useAppSelector(selectInventoryIsAdjusting);
  const can = useCan("INVENTORY");
  const [threshold, setThreshold] = useState(String(row.low_stock_threshold));
  const [moreBusy, setMoreBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void dispatch(fetchStockHistory({ variantId: row.variant_id, query: { page: 1, limit: HISTORY_LIMIT } }));
    return () => void dispatch(clearStockHistory());
  }, [dispatch, row.variant_id]);

  async function more() {
    if (!meta?.hasNextPage) return;
    setMoreBusy(true);
    await dispatch(fetchMoreStockHistory({ variantId: row.variant_id, query: { page: meta.page + 1, limit: HISTORY_LIMIT } }));
    setMoreBusy(false);
  }

  async function saveThreshold() {
    const result = await dispatch(setLowStockThreshold({ variantId: row.variant_id, threshold: Number(threshold) }));
    setSaved(setLowStockThreshold.fulfilled.match(result));
  }

  const thresholdValid = /^\d+$/.test(threshold) && Number(threshold) !== row.low_stock_threshold;

  return (
    <Drawer open wide eyebrow={t("inventory.history_eyebrow", "Inventory · {sku}", { sku: row.sku })} title={`${row.product?.name ?? t("inventory.product", "Product")} · ${row.variant_name}`} onClose={onClose} error={error ?? updateError}>
      <dl className="grid grid-cols-3 gap-3 text-center">
        {[
          [t("inventory.on_hand", "On hand"), row.quantity],
          [t("inventory.reserved", "Reserved"), row.reserved_quantity],
          [t("inventory.available", "Available"), row.available],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-[#ECE4D4] bg-[#FBF8F2] px-3 py-3">
            <dt className="text-[11px] uppercase tracking-[0.14em] text-[#5E5A52]">{label}</dt>
            <dd className="mt-1 font-[family-name:var(--font-cms-display)] text-2xl">{value}</dd>
          </div>
        ))}
      </dl>

      {can.update ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (thresholdValid) void saveThreshold();
          }}
        >
          <label className="text-sm">
            <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{t("inventory.alert_at_label", "Low-stock alert at")}</span>
            <input value={threshold} onChange={(e) => (setThreshold(e.target.value), setSaved(false))} inputMode="numeric" className="h-10 w-28 rounded-lg border border-[#D9CFBC] px-3" />
          </label>
          <Button type="submit" variant="secondary" disabled={!thresholdValid || busy}>{t("inventory.save_alert", "Save alert level")}</Button>
          {saved ? <span className="text-xs text-[#1F6B3A]">{t("inventory.saved", "Saved.")}</span> : null}
        </form>
      ) : null}

      <div>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6A35]">{meta ? t("inventory.history_count", "Stock history ({count})", { count: meta.totalItems }) : t("inventory.history", "Stock history")}</h3>
        {isLoading && !history.length ? (
          <Spinner />
        ) : history.length ? (
          <div className="overflow-hidden rounded-lg border border-[#ECE4D4]">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[#FBF8F2] text-start text-[10px] uppercase tracking-[0.14em] text-[#5E5A52]">
                  <th scope="col" className="px-3 py-2 font-medium">{t("inventory.col.when", "When")}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t("common.type", "Type")}</th>
                  <th scope="col" className="px-3 py-2 text-end font-medium">{t("inventory.col.change", "Change")}</th>
                  <th scope="col" className="px-3 py-2 text-end font-medium">{t("inventory.col.stock", "Stock")}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t("inventory.col.note_by", "Note / by")}</th>
                </tr>
              </thead>
              <tbody>
                {history.map((m) => {
                  const delta = m.new_quantity - m.previous_quantity;
                  return (
                    <tr key={m.id} className="border-t border-[#F1EBDF] align-top">
                      <td className="whitespace-nowrap px-3 py-2">
                        {formatDate(m.created_at)}
                        <span className="block text-xs text-[#8F8676]">{new Date(m.created_at).toLocaleTimeString(adminLocale(), { hour: "2-digit", minute: "2-digit" })}</span>
                      </td>
                      <td className="px-3 py-2"><Badge tone={m.type === "RESTOCK" ? "green" : m.type === "SALE" ? "blue" : "neutral"}>{t(`inventory.type.${m.type.toLowerCase()}`, humanize(m.type))}</Badge></td>
                      <td dir="ltr" className={`px-3 py-2 text-end font-medium ${delta > 0 ? "text-[#1F6B3A]" : delta < 0 ? "text-[#A3271B]" : ""}`}>{delta > 0 ? `+${delta}` : delta}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-end text-[#5E5A52]">{m.previous_quantity} <span className="inline-block rtl:-scale-x-100" aria-hidden="true">→</span> {m.new_quantity}</td>
                      <td className="px-3 py-2 text-[#4A443B]">
                        {m.note ?? "—"}
                        <span className="block text-xs text-[#8F8676]">
                          {m.created_by ?? t("inventory.system", "System")}
                          {m.reference_type ? ` · ${t(`inventory.reference.${m.reference_type.toLowerCase()}`, humanize(m.reference_type))}` : ""}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {meta?.hasNextPage ? (
              <div className="border-t border-[#F1EBDF] px-3 py-3 text-center">
                <Button variant="secondary" onClick={more} disabled={moreBusy}>{moreBusy ? t("inventory.loading", "Loading…") : t("inventory.load_older", "Load older movements")}</Button>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-[#8F8676]">{t("inventory.no_movements", "No stock movements recorded yet.")}</p>
        )}
      </div>
    </Drawer>
  );
}

function InventoryScreen() {
  const t = useAdminT();
  const rows = useAppSelector(selectInventory);
  const meta = useAppSelector(selectInventoryMeta);
  const isLoading = useAppSelector(selectInventoryIsLoading);
  const error = useAppSelector(selectInventoryError);
  const updateError = useAppSelector(selectInventoryUpdateError);
  const can = useCan("INVENTORY");
  const dispatch = useAppDispatch();
  const query = useAppSelector(selectInventoryQuery);
  const params = useSearchParams();
  // ?stock_status=out_of_stock, or the older ?low_stock=1 (dashboard links).
  const [status, setStatus] = useState<StockStatus | "">(
    (STOCK_STATUSES as string[]).includes(params.get("stock_status") ?? "") ? (params.get("stock_status") as StockStatus) : params.get("low_stock") === "1" ? "low_stock" : "",
  );
  const [historyFor, setHistoryFor] = useState<InventoryRow | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const { search, setSearch, scroll } = useListPage<InventoryQuery>((q) => fetchInventory(q), {
    filters: status ? { stock_status: status } : {},
    limit: 25,
    more: fetchMoreInventory,
    meta,
  });

  const statusLabel: Record<StockStatus, string> = {
    in_stock: t("inventory.status.in_stock", "In stock"),
    low_stock: t("inventory.status.low_stock", "Low stock"),
    out_of_stock: t("inventory.status.out_of_stock", "Out of stock"),
  };

  /** Downloads the list as it is filtered now (status + search) as the stock sheet. */
  async function exportSheet() {
    setExporting(true);
    setExportError(null);
    const filters: InventoryFilters = { ...(status ? { stock_status: status } : {}), ...(search.trim() ? { search: search.trim() } : {}) };
    const res = await inventoryAPI.exportSheet(filters).catch(() => null);
    setExporting(false);
    if (!res) return setExportError(t("inventory.sheet.network_error", "Network error. Please try again."));
    if ("blob" in res) saveBlob(res.blob, res.filename ?? "inventory.xlsx");
    else setExportError(res.message);
  }
  // Keep the drawer's numbers in step with the list after an adjustment.
  const historyRow = historyFor ? (rows.find((r) => r.variant_id === historyFor.variant_id) ?? historyFor) : null;

  const columns: Column<InventoryRow>[] = [
    { key: "p", header: t("inventory.product", "Product"), render: (r) => <span className="font-medium">{r.product?.name}</span> },
    { key: "v", header: t("inventory.col.size_sku", "Size / SKU"), render: (r) => <span className="text-[#4A443B]">{r.variant_name} · <code className="text-xs">{r.sku}</code></span> },
    { key: "q", header: t("inventory.on_hand", "On hand"), render: (r) => r.quantity },
    { key: "r", header: t("inventory.reserved", "Reserved"), render: (r) => r.reserved_quantity },
    { key: "a", header: t("inventory.available", "Available"), render: (r) => <Badge tone={r.available <= 0 ? "red" : r.is_low_stock ? "amber" : "green"}>{r.available}</Badge> },
    { key: "t", header: t("inventory.col.alert_at", "Alert at"), render: (r) => r.low_stock_threshold },
    { key: "h", header: t("inventory.col.history", "History"), render: (r) => <RowEditButton label={t("inventory.col.history", "History")} onClick={() => setHistoryFor(r)} /> },
    { key: "x", header: t("inventory.col.adjust", "Adjust"), className: "text-end", render: (r) => (can.update ? <AdjustCell row={r} /> : null) },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.catalog", "Catalog")}
      title={t("inventory.title", "Inventory")}
      description={t("inventory.description", "Stock per size. Every change is recorded with who made it — open History to see it.")}
      rows={rows}
      columns={columns}
      rowKey={(r) => r.variant_id}
      meta={meta}
      isLoading={isLoading}
      error={historyRow || importOpen ? null : (error ?? updateError ?? exportError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      toolbar={
        <Select
          aria-label={t("inventory.stock_status", "Stock status")}
          className="w-48"
          value={status}
          onChange={(v) => setStatus(v as StockStatus | "")}
          placeholder={t("inventory.status.all", "All stock")}
          clearable
          options={STOCK_STATUSES.map((s) => ({ value: s, label: statusLabel[s] }))}
        />
      }
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportSheet} disabled={exporting}>
            {exporting ? t("inventory.sheet.exporting", "Exporting…") : status ? t("inventory.sheet.export_status", "Export {status}", { status: statusLabel[status].toLowerCase() }) : t("inventory.sheet.export", "Export stock sheet")}
          </Button>
          {can.update ? <Button onClick={() => setImportOpen(true)}>{t("inventory.sheet.import", "Import stock sheet")}</Button> : null}
        </div>
      }
    >
      {historyRow ? <HistoryDrawer key={historyRow.variant_id} row={historyRow} onClose={() => setHistoryFor(null)} /> : null}
      {importOpen ? <StockSheetDrawer onClose={() => setImportOpen(false)} onImported={() => void dispatch(fetchInventory(query))} /> : null}
    </ListPage>
  );
}

export default function InventoryPage() {
  return (
    <Suspense>
      <InventoryScreen />
    </Suspense>
  );
}
