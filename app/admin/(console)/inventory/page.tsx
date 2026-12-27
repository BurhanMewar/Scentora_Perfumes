"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ListPage from "@/components/admin/ListPage";
import { Drawer, RowEditButton } from "@/components/admin/form";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, Button, Spinner, formatDate, humanize, type Column } from "@/components/admin/ui";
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
  selectInventoryUpdateError,
  selectStockHistory,
  selectStockHistoryIsLoading,
  selectStockHistoryMeta,
  setLowStockThreshold,
} from "@/slice/InventorySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { InventoryRow } from "@/types/models";

const HISTORY_LIMIT = 25;

function AdjustCell({ row }: { row: InventoryRow }) {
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
      <label className="sr-only" htmlFor={`adj-${row.variant_id}`}>Change stock for {row.sku}</label>
      <input id={`adj-${row.variant_id}`} value={change} onChange={(e) => setChange(e.target.value)} placeholder="+10 / −2" inputMode="numeric" className="h-9 w-24 rounded-lg border border-[#D9CFBC] px-2 text-sm" />
      <button type="submit" disabled={!valid || busy} className="h-9 rounded-lg bg-[#0B0B0B] px-3 text-xs text-white disabled:opacity-40">
        Apply
      </button>
    </form>
  );
}

/** Movement log for one size (restocks, sales, corrections) plus its low-stock alert level. */
function HistoryDrawer({ row, onClose }: { row: InventoryRow; onClose: () => void }) {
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
    <Drawer open wide eyebrow={`Inventory · ${row.sku}`} title={`${row.product?.name ?? "Product"} · ${row.variant_name}`} onClose={onClose} error={error ?? updateError}>
      <dl className="grid grid-cols-3 gap-3 text-center">
        {[
          ["On hand", row.quantity],
          ["Reserved", row.reserved_quantity],
          ["Available", row.available],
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
            <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Low-stock alert at</span>
            <input value={threshold} onChange={(e) => (setThreshold(e.target.value), setSaved(false))} inputMode="numeric" className="h-10 w-28 rounded-lg border border-[#D9CFBC] px-3" />
          </label>
          <Button type="submit" variant="secondary" disabled={!thresholdValid || busy}>Save alert level</Button>
          {saved ? <span className="text-xs text-[#1F6B3A]">Saved.</span> : null}
        </form>
      ) : null}

      <div>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6A35]">Stock history {meta ? `(${meta.totalItems})` : ""}</h3>
        {isLoading && !history.length ? (
          <Spinner />
        ) : history.length ? (
          <div className="overflow-hidden rounded-lg border border-[#ECE4D4]">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[#FBF8F2] text-left text-[10px] uppercase tracking-[0.14em] text-[#5E5A52]">
                  <th scope="col" className="px-3 py-2 font-medium">When</th>
                  <th scope="col" className="px-3 py-2 font-medium">Type</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Change</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Stock</th>
                  <th scope="col" className="px-3 py-2 font-medium">Note / by</th>
                </tr>
              </thead>
              <tbody>
                {history.map((m) => {
                  const delta = m.new_quantity - m.previous_quantity;
                  return (
                    <tr key={m.id} className="border-t border-[#F1EBDF] align-top">
                      <td className="whitespace-nowrap px-3 py-2">
                        {formatDate(m.created_at)}
                        <span className="block text-xs text-[#8F8676]">{new Date(m.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
                      </td>
                      <td className="px-3 py-2"><Badge tone={m.type === "RESTOCK" ? "green" : m.type === "SALE" ? "blue" : "neutral"}>{humanize(m.type)}</Badge></td>
                      <td className={`px-3 py-2 text-right font-medium ${delta > 0 ? "text-[#1F6B3A]" : delta < 0 ? "text-[#A3271B]" : ""}`}>{delta > 0 ? `+${delta}` : delta}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-[#5E5A52]">{m.previous_quantity} → {m.new_quantity}</td>
                      <td className="px-3 py-2 text-[#4A443B]">
                        {m.note ?? "—"}
                        <span className="block text-xs text-[#8F8676]">
                          {m.created_by ?? "System"}
                          {m.reference_type ? ` · ${humanize(m.reference_type)}` : ""}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {meta?.hasNextPage ? (
              <div className="border-t border-[#F1EBDF] px-3 py-3 text-center">
                <Button variant="secondary" onClick={more} disabled={moreBusy}>{moreBusy ? "Loading…" : "Load older movements"}</Button>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-[#8F8676]">No stock movements recorded yet.</p>
        )}
      </div>
    </Drawer>
  );
}

function InventoryScreen() {
  const rows = useAppSelector(selectInventory);
  const meta = useAppSelector(selectInventoryMeta);
  const isLoading = useAppSelector(selectInventoryIsLoading);
  const error = useAppSelector(selectInventoryError);
  const updateError = useAppSelector(selectInventoryUpdateError);
  const can = useCan("INVENTORY");
  const params = useSearchParams();
  const [lowOnly, setLowOnly] = useState(params.get("low_stock") === "1");
  const [historyFor, setHistoryFor] = useState<InventoryRow | null>(null);
  const { search, setSearch, scroll } = useListPage<ListQuery & { search?: string; low_stock?: boolean }>((q) => fetchInventory(q), {
    filters: lowOnly ? { low_stock: true } : {},
    limit: 25,
    more: fetchMoreInventory,
    meta,
  });
  // Keep the drawer's numbers in step with the list after an adjustment.
  const historyRow = historyFor ? (rows.find((r) => r.variant_id === historyFor.variant_id) ?? historyFor) : null;

  const columns: Column<InventoryRow>[] = [
    { key: "p", header: "Product", render: (r) => <span className="font-medium">{r.product?.name}</span> },
    { key: "v", header: "Size / SKU", render: (r) => <span className="text-[#4A443B]">{r.variant_name} · <code className="text-xs">{r.sku}</code></span> },
    { key: "q", header: "On hand", render: (r) => r.quantity },
    { key: "r", header: "Reserved", render: (r) => r.reserved_quantity },
    { key: "a", header: "Available", render: (r) => <Badge tone={r.available <= 0 ? "red" : r.is_low_stock ? "amber" : "green"}>{r.available}</Badge> },
    { key: "t", header: "Alert at", render: (r) => r.low_stock_threshold },
    { key: "h", header: "History", render: (r) => <RowEditButton label="History" onClick={() => setHistoryFor(r)} /> },
    { key: "x", header: "Adjust", className: "text-right", render: (r) => (can.update ? <AdjustCell row={r} /> : null) },
  ];

  return (
    <ListPage
      eyebrow="Catalog"
      title="Inventory"
      description="Stock per size. Every change is recorded with who made it — open History to see it."
      rows={rows}
      columns={columns}
      rowKey={(r) => r.variant_id}
      meta={meta}
      isLoading={isLoading}
      error={historyRow ? null : (error ?? updateError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      toolbar={
        <label className="flex items-center gap-2 text-sm text-[#4A443B]">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="accent-[#0B0B0B]" />
          Low stock only
        </label>
      }
    >
      {historyRow ? <HistoryDrawer key={historyRow.variant_id} row={historyRow} onClose={() => setHistoryFor(null)} /> : null}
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
