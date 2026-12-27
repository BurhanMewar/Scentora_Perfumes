import { createSlice } from "@reduxjs/toolkit";
import { orderAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type { OrderDetail, OrderSummary } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** Storefront › My orders, plus guest tracking by order number + email. */
export interface OrderState {
  orders: OrderSummary[];
  meta: PaginationMeta | null;
  current: OrderDetail | null;
  tracked: OrderDetail | null;
  isLoading: boolean;
  isDetailLoading: boolean;
  isTracking: boolean;
  isUpdating: boolean;
  error: string | null;
  updateError: string | null;
  lastMessage: string | null;
}

const initialState: OrderState = {
  orders: [],
  meta: null,
  current: null,
  tracked: null,
  isLoading: false,
  isDetailLoading: false,
  isTracking: false,
  isUpdating: false,
  error: null,
  updateError: null,
  lastMessage: null,
};

export const fetchMyOrders = createApiThunk("order/fetchMine", (query: ListQuery | void) => orderAPI.list(query ?? { page: 1, limit: 10 }));
export const fetchOrderById = createApiThunk("order/fetchById", (id: Id) => orderAPI.getById(id));
export const trackOrder = createApiThunk("order/track", ({ orderNumber, email }: { orderNumber: string; email: string }) =>
  orderAPI.track(orderNumber, email),
);
export const cancelOrder = createApiThunk("order/cancel", ({ id, reason }: { id: Id; reason?: string }) => orderAPI.cancel(id, reason));
export const requestReturn = createApiThunk("order/return", ({ id, reason }: { id: Id; reason?: string }) => orderAPI.requestReturn(id, reason));

const applyUpdate = (state: OrderState, detail: OrderDetail, message: string) => {
  state.current = detail;
  state.orders = state.orders.map((o) => (o.id === detail.id ? { ...o, status: detail.status, updated_at: detail.updated_at } : o));
  state.lastMessage = message;
};

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    clearCurrentOrder: (state) => {
      state.current = null;
    },
    clearTrackedOrder: (state) => {
      state.tracked = null;
    },
    clearOrderError: (state) => {
      state.error = null;
      state.updateError = null;
    },
    resetOrders: () => initialState,
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchMyOrders, {
      flag: "isLoading",
      // Page 1 replaces the list; later pages append (infinite scroll), skipping rows already shown.
      onFulfilled: (s, p, arg) => {
        const page = (arg && arg.page) || 1;
        if (page > 1) {
          const seen = new Set(s.orders.map((o) => o.id));
          s.orders.push(...(p.data as OrderSummary[]).filter((o) => !seen.has(o.id)));
        } else {
          s.orders = p.data;
        }
        s.meta = p.meta;
      },
    });
    trackAsync(builder, fetchOrderById, { flag: "isDetailLoading", onFulfilled: (s, p) => void (s.current = p.data) });
    trackAsync(builder, trackOrder, { flag: "isTracking", onFulfilled: (s, p) => void (s.tracked = p.data) });
    trackAsync(builder, cancelOrder, { flag: "isUpdating", errorKey: "updateError", onFulfilled: (s, p) => applyUpdate(s, p.data, p.message) });
    trackAsync(builder, requestReturn, { flag: "isUpdating", errorKey: "updateError", onFulfilled: (s, p) => applyUpdate(s, p.data, p.message) });
  },
});

export const { clearCurrentOrder, clearTrackedOrder, clearOrderError, resetOrders } = orderSlice.actions;

type Root = { order: OrderState };
export const selectMyOrders = (state: Root) => state.order.orders;
export const selectMyOrdersMeta = (state: Root) => state.order.meta;
export const selectCurrentOrder = (state: Root) => state.order.current;
export const selectTrackedOrder = (state: Root) => state.order.tracked;
export const selectOrdersIsLoading = (state: Root) => state.order.isLoading;
export const selectOrderIsDetailLoading = (state: Root) => state.order.isDetailLoading;
export const selectOrderIsTracking = (state: Root) => state.order.isTracking;
export const selectOrderIsUpdating = (state: Root) => state.order.isUpdating;
export const selectOrderError = (state: Root) => state.order.error;
export const selectOrderUpdateError = (state: Root) => state.order.updateError;

export default orderSlice.reducer;
