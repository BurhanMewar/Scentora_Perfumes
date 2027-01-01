import { createSlice } from "@reduxjs/toolkit";
import { inventoryAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type * as M from "@/types/models";
import type { AdjustStockInput, InventoryRow, StockMovement } from "@/types/models";
import { andThen, createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases, appendRows } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

type InventoryQuery = M.InventoryQuery;

/** CMS › Catalog › Inventory: stock per size, manual adjustments and the movement history. */
export interface InventoryState {
  rows: InventoryRow[];
  meta: PaginationMeta | null;
  query: InventoryQuery;
  history: StockMovement[];
  historyMeta: PaginationMeta | null;
  historyVariantId: Id | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  isHistoryLoading: boolean;
  isAdjusting: boolean;
  error: string | null;
  updateError: string | null;
  lastMessage: string | null;
}

const initialState: InventoryState = {
  rows: [],
  meta: null,
  query: { page: 1, limit: 25 },
  history: [],
  historyMeta: null,
  historyVariantId: null,
  isLoading: false,
  isLoadingMore: false,
  isHistoryLoading: false,
  isAdjusting: false,
  error: null,
  updateError: null,
  lastMessage: null,
};

export const fetchInventory = createApiThunk("inventory/fetch", (query: InventoryQuery) => inventoryAPI.list(query));
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreInventory = createApiThunk("inventory/fetchMore", (query: InventoryQuery) => inventoryAPI.list(query));
export const fetchStockHistory = createApiThunk("inventory/history", ({ variantId, query }: { variantId: Id; query?: ListQuery }) =>
  inventoryAPI.history(variantId, query),
);
/** Next page of a variant's stock history (appended). */
export const fetchMoreStockHistory = createApiThunk("inventory/historyMore", ({ variantId, query }: { variantId: Id; query: ListQuery }) =>
  inventoryAPI.history(variantId, query),
);
/** Records a restock/adjustment, then reloads the current inventory page so totals stay accurate. */
export const adjustStock = createApiThunk(
  "inventory/adjust",
  ({ variantId, input }: { variantId: Id; input: AdjustStockInput }, { getState }) =>
    andThen(inventoryAPI.adjust(variantId, input), () => inventoryAPI.list((getState() as { inventory: InventoryState }).inventory.query)),
);
export const setLowStockThreshold = createApiThunk(
  "inventory/threshold",
  ({ variantId, threshold }: { variantId: Id; threshold: number }, { getState }) =>
    andThen(inventoryAPI.setThreshold(variantId, threshold), () =>
      inventoryAPI.list((getState() as { inventory: InventoryState }).inventory.query),
    ),
);

const inventorySlice = createSlice({
  name: "inventory",
  initialState,
  reducers: {
    clearInventoryError: (state) => {
      state.error = null;
      state.updateError = null;
    },
    clearStockHistory: (state) => {
      state.history = [];
      state.historyMeta = null;
      state.historyVariantId = null;
    },
  },
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchInventory, fetchMoreInventory, { rowsKey: "rows", rowKey: (r: InventoryRow) => r.variant_id });
    trackAsync(builder, fetchStockHistory, {
      flag: "isHistoryLoading",
      onFulfilled: (s, p, arg) => {
        s.history = p.data;
        s.historyMeta = p.meta;
        s.historyVariantId = arg.variantId;
      },
    });
    builder.addCase(fetchMoreStockHistory.fulfilled, (state, action) => {
      if (state.historyVariantId !== action.meta.arg.variantId) return;
      state.history = appendRows(state.history, action.payload.data, (m) => m.id);
      state.historyMeta = action.payload.meta;
    });
    const reload = { flag: "isAdjusting", errorKey: "updateError" } as const;
    trackAsync(builder, adjustStock, {
      ...reload,
      onFulfilled: (s, p) => {
        s.rows = p.data;
        s.meta = p.meta;
        s.lastMessage = p.message;
      },
    });
    trackAsync(builder, setLowStockThreshold, {
      ...reload,
      onFulfilled: (s, p) => {
        s.rows = p.data;
        s.meta = p.meta;
        s.lastMessage = p.message;
      },
    });
  },
});

export const { clearInventoryError, clearStockHistory } = inventorySlice.actions;

type Root = { inventory: InventoryState };
export const selectInventoryIsLoadingMore = (state: Root) => state.inventory.isLoadingMore;
export const selectInventory = (state: Root) => state.inventory.rows;
export const selectInventoryMeta = (state: Root) => state.inventory.meta;
export const selectInventoryQuery = (state: Root) => state.inventory.query;
export const selectStockHistory = (state: Root) => state.inventory.history;
export const selectInventoryIsLoading = (state: Root) => state.inventory.isLoading;
export const selectStockHistoryMeta = (state: Root) => state.inventory.historyMeta;
export const selectStockHistoryVariantId = (state: Root) => state.inventory.historyVariantId;
export const selectStockHistoryIsLoading = (state: Root) => state.inventory.isHistoryLoading;
export const selectInventoryLastMessage = (state: Root) => state.inventory.lastMessage;
export const selectInventoryIsAdjusting = (state: Root) => state.inventory.isAdjusting;
export const selectInventoryError = (state: Root) => state.inventory.error;
export const selectInventoryUpdateError = (state: Root) => state.inventory.updateError;

export default inventorySlice.reducer;
