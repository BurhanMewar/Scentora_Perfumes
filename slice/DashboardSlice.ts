import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { cmsOrderAPI, cmsProductAPI, customerAPI, dashboardAPI } from "@/utils/apiService";
import type { ApiResponse } from "@/types/api";
import type { CmsSearchResults, Dashboard } from "@/types/models";
import { createApiThunk, localResponse } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

export type DashboardDays = 7 | 30 | 90;
export const DASHBOARD_PERIODS: DashboardDays[] = [7, 30, 90];

/** CMS › Dashboard: KPIs for the chosen period, queues needing action, trend, fulfilment… plus the top-bar search. */
export interface DashboardState {
  summary: Dashboard | null;
  days: DashboardDays;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  searchResults: CmsSearchResults | null;
  isSearching: boolean;
  searchError: string | null;
}

const initialState: DashboardState = {
  summary: null,
  days: 30,
  isLoading: false,
  error: null,
  searchQuery: "",
  searchResults: null,
  isSearching: false,
  searchError: null,
};

/** `fetchDashboard()` uses the selected period; `fetchDashboard(7)` switches to it. */
export const fetchDashboard = createApiThunk("dashboard/fetch", (days: DashboardDays | void, { getState }) =>
  dashboardAPI.summary(days ?? (getState() as { dashboard: DashboardState }).dashboard.days),
);

const SEARCH_LIMIT = 5;

/**
 * Global search across orders, products and customers. Uses GET /cms/search when the API has it;
 * otherwise (404 / not deployed yet) falls back to each list endpoint's `search=` filter.
 * Groups the staff member can't view come back empty rather than failing the whole search.
 */
export const searchCms = createApiThunk("dashboard/search", async (q: string): Promise<ApiResponse<CmsSearchResults>> => {
  const response = await dashboardAPI.search(q);
  if (response.success) return response;
  // Only fall back when the search route isn't deployed; validation/permission errors are real answers.
  if (response.statusCode !== 404) return response;
  const query = { page: 1, limit: SEARCH_LIMIT, search: q };
  const [orders, products, customers] = await Promise.all([cmsOrderAPI.list(query), cmsProductAPI.list(query), customerAPI.list(query)]);
  return localResponse<CmsSearchResults>({
    orders: orders.success ? orders.data.map((o) => ({ id: o.id, order_number: o.order_number, customer_name: o.customer_name, customer_email: o.customer_email, status: o.status, total_amount: o.total_amount })) : [],
    products: products.success ? products.data.map((p) => ({ id: p.id, name: p.name, model_no: p.model_no, image_url: p.image_url ?? null, is_active: p.is_active })) : [],
    customers: customers.success ? customers.data.map((c) => ({ id: c.id, name: c.name, email: c.email })) : [],
  });
});

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setDashboardDays: (state, action: PayloadAction<DashboardDays>) => {
      state.days = action.payload;
    },
    clearSearch: (state) => {
      state.searchQuery = "";
      state.searchResults = null;
      state.searchError = null;
    },
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchDashboard, {
      flag: "isLoading",
      onPending: (s, days) => void (days && (s.days = days)),
      onFulfilled: (s, p) => void (s.summary = p.data),
    });
    trackAsync(builder, searchCms, {
      flag: "isSearching",
      errorKey: "searchError",
      onPending: (s, q) => void (s.searchQuery = q),
      // Ignore answers to an older query the user has already typed past.
      onFulfilled: (s, p, q) => void (q === s.searchQuery && (s.searchResults = p.data)),
    });
  },
});

export const { setDashboardDays, clearSearch } = dashboardSlice.actions;

type Root = { dashboard: DashboardState };
export const selectDashboard = (state: Root) => state.dashboard.summary;
export const selectDashboardDays = (state: Root) => state.dashboard.days;
export const selectDashboardIsLoading = (state: Root) => state.dashboard.isLoading;
export const selectDashboardError = (state: Root) => state.dashboard.error;
export const selectSearchResults = (state: Root) => state.dashboard.searchResults;
export const selectSearchQuery = (state: Root) => state.dashboard.searchQuery;
export const selectIsSearching = (state: Root) => state.dashboard.isSearching;

export default dashboardSlice.reducer;
