import { createSlice } from "@reduxjs/toolkit";
import { customerAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type { Customer, CustomerDetail } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

type CustomerQuery = ListQuery & { search?: string };

/** CMS › Sales › Customers (read-only: order stats, addresses, recent orders). */
export interface CustomerState {
  customers: Customer[];
  meta: PaginationMeta | null;
  query: CustomerQuery;
  current: CustomerDetail | null;
  /** Search results for customer pickers (e.g. assigning a private coupon). */
  lookup: Customer[];
  isLoading: boolean;
  isLoadingMore: boolean;
  isDetailLoading: boolean;
  error: string | null;
}

const initialState: CustomerState = {
  customers: [],
  meta: null,
  query: { page: 1, limit: 20 },
  current: null,
  lookup: [],
  isLoading: false,
  isLoadingMore: false,
  isDetailLoading: false,
  error: null,
};

export const fetchCustomers = createApiThunk("customer/fetch", (query: CustomerQuery) => customerAPI.list(query));
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreCustomers = createApiThunk("customer/fetchMore", (query: CustomerQuery) => customerAPI.list(query));
export const fetchCustomerById = createApiThunk("customer/fetchById", (id: Id) => customerAPI.getById(id));

export const fetchCustomerLookup = createApiThunk("customer/fetchLookup", (search: string | void) =>
  customerAPI.list({ page: 1, limit: 50, ...(search ? { search } : {}) }),
);

const customerSlice = createSlice({
  name: "customer",
  initialState,
  reducers: {
    clearCurrentCustomer: (state) => {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchCustomers, fetchMoreCustomers, { rowsKey: "customers" });
    builder.addCase(fetchCustomerLookup.fulfilled, (state, action) => {
      state.lookup = action.payload.data;
    });
    trackAsync(builder, fetchCustomerById, { flag: "isDetailLoading", onFulfilled: (s, p) => void (s.current = p.data) });
  },
});

export const { clearCurrentCustomer } = customerSlice.actions;

type Root = { customer: CustomerState };
export const selectCustomerIsLoadingMore = (state: Root) => state.customer.isLoadingMore;
export const selectCustomers = (state: Root) => state.customer.customers;
export const selectCustomerMeta = (state: Root) => state.customer.meta;
export const selectCurrentCustomer = (state: Root) => state.customer.current;
export const selectCustomersIsLoading = (state: Root) => state.customer.isLoading;
export const selectCustomerIsDetailLoading = (state: Root) => state.customer.isDetailLoading;
export const selectCustomerLookup = (state: Root) => state.customer.lookup;
export const selectCustomerError = (state: Root) => state.customer.error;

export default customerSlice.reducer;
