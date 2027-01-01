import { createSlice } from "@reduxjs/toolkit";
import { cmsOrderAPI } from "@/utils/apiService";
import type { Id, PaginationMeta } from "@/types/api";
import type { CmsOrderDetail, CmsOrderQuery, OrderStatus, OrderSummary } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

/** CMS › Sales › Orders: filtered list, detail with history, status changes and tracking. */
export interface CmsOrderState {
  orders: OrderSummary[];
  meta: PaginationMeta | null;
  query: CmsOrderQuery;
  current: CmsOrderDetail | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  isDetailLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  updateError: string | null;
  lastMessage: string | null;
}

const initialState: CmsOrderState = {
  orders: [],
  meta: null,
  query: { page: 1, limit: 20 },
  current: null,
  isLoading: false,
  isLoadingMore: false,
  isDetailLoading: false,
  isUpdating: false,
  error: null,
  updateError: null,
  lastMessage: null,
};

export const fetchCmsOrders = createApiThunk("cmsOrder/fetch", (query: CmsOrderQuery) => cmsOrderAPI.list(query));
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreCmsOrders = createApiThunk("cmsOrder/fetchMore", (query: CmsOrderQuery) => cmsOrderAPI.list(query));
export const fetchCmsOrderById = createApiThunk("cmsOrder/fetchById", (id: Id) => cmsOrderAPI.getById(id));
/** Only statuses in `current.allowed_statuses` are accepted by the API. */
export const updateOrderStatus = createApiThunk(
  "cmsOrder/updateStatus",
  ({ id, status, note }: { id: Id; status: OrderStatus; note?: string }) => cmsOrderAPI.updateStatus(id, status, note),
);
export const updateOrderTracking = createApiThunk(
  "cmsOrder/updateTracking",
  ({ id, input }: { id: Id; input: { courier_name?: string; tracking_number?: string; tracking_url?: string } }) =>
    cmsOrderAPI.updateTracking(id, input),
);

const applyDetail = (state: CmsOrderState, detail: CmsOrderDetail, message: string) => {
  state.current = detail;
  state.orders = state.orders.map((o) =>
    o.id === detail.id
      ? { ...o, status: detail.status, payment_status: detail.payment_status, updated_at: detail.updated_at, allowed_statuses: detail.allowed_statuses }
      : o,
  );
  state.lastMessage = message;
};

const cmsOrderSlice = createSlice({
  name: "cmsOrder",
  initialState,
  reducers: {
    clearCurrentCmsOrder: (state) => {
      state.current = null;
    },
    clearCmsOrderError: (state) => {
      state.error = null;
      state.updateError = null;
    },
  },
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchCmsOrders, fetchMoreCmsOrders, { rowsKey: "orders" });
    trackAsync(builder, fetchCmsOrderById, { flag: "isDetailLoading", onFulfilled: (s, p) => void (s.current = p.data) });
    trackAsync(builder, updateOrderStatus, { flag: "isUpdating", errorKey: "updateError", onFulfilled: (s, p) => applyDetail(s, p.data, p.message) });
    trackAsync(builder, updateOrderTracking, { flag: "isUpdating", errorKey: "updateError", onFulfilled: (s, p) => applyDetail(s, p.data, p.message) });
  },
});

export const { clearCurrentCmsOrder, clearCmsOrderError } = cmsOrderSlice.actions;

type Root = { cmsOrder: CmsOrderState };
export const selectCmsOrderIsLoadingMore = (state: Root) => state.cmsOrder.isLoadingMore;
export const selectCmsOrders = (state: Root) => state.cmsOrder.orders;
export const selectCmsOrderMeta = (state: Root) => state.cmsOrder.meta;
export const selectCmsOrderQuery = (state: Root) => state.cmsOrder.query;
export const selectCurrentCmsOrder = (state: Root) => state.cmsOrder.current;
export const selectCmsOrdersIsLoading = (state: Root) => state.cmsOrder.isLoading;
export const selectCmsOrderIsDetailLoading = (state: Root) => state.cmsOrder.isDetailLoading;
export const selectCmsOrderIsUpdating = (state: Root) => state.cmsOrder.isUpdating;
export const selectCmsOrderError = (state: Root) => state.cmsOrder.error;
export const selectCmsOrderUpdateError = (state: Root) => state.cmsOrder.updateError;

export default cmsOrderSlice.reducer;
