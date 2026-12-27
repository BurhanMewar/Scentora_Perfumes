import { createSlice } from "@reduxjs/toolkit";
import { cmsBestSellerAPI } from "@/utils/apiService";
import type { Id, PaginationMeta } from "@/types/api";
import type { CmsProduct, CmsProductQuery } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

/** CMS › Catalog › Best Sellers: curate which products carry the best-seller flag. */
export interface BestSellerState {
  items: CmsProduct[];
  meta: PaginationMeta | null;
  query: CmsProductQuery;
  pendingProductId: Id | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  isUpdating: boolean;
  error: string | null;
  lastMessage: string | null;
}

const initialState: BestSellerState = {
  items: [],
  meta: null,
  query: { page: 1, limit: 20 },
  pendingProductId: null,
  isLoading: false,
  isLoadingMore: false,
  isUpdating: false,
  error: null,
  lastMessage: null,
};

export const fetchBestSellerProducts = createApiThunk("bestSeller/fetch", (query: CmsProductQuery | void) =>
  cmsBestSellerAPI.list(query ?? undefined),
);
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreBestSellerProducts = createApiThunk("bestSeller/fetchMore", (query: CmsProductQuery) => cmsBestSellerAPI.list(query));
export const addBestSeller = createApiThunk("bestSeller/add", (productId: Id) => cmsBestSellerAPI.add(productId));
export const removeBestSeller = createApiThunk("bestSeller/remove", (productId: Id) => cmsBestSellerAPI.remove(productId));

const bestSellerSlice = createSlice({
  name: "bestSeller",
  initialState,
  reducers: {
    clearBestSellerError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchBestSellerProducts, fetchMoreBestSellerProducts, { rowsKey: "items" });
    trackAsync(builder, addBestSeller, {
      flag: "isUpdating",
      onPending: (s, id) => void (s.pendingProductId = id),
      onRejected: (s) => void (s.pendingProductId = null),
      onFulfilled: (s, p) => {
        s.pendingProductId = null;
        if (!s.items.some((i) => i.id === p.data.id)) s.items = [p.data, ...s.items];
        s.lastMessage = p.message;
      },
    });
    trackAsync(builder, removeBestSeller, {
      flag: "isUpdating",
      onPending: (s, id) => void (s.pendingProductId = id),
      onRejected: (s) => void (s.pendingProductId = null),
      onFulfilled: (s, p) => {
        s.pendingProductId = null;
        s.items = s.items.filter((i) => i.id !== p.data.id);
        s.lastMessage = p.message;
      },
    });
  },
});

export const { clearBestSellerError } = bestSellerSlice.actions;

type Root = { bestSeller: BestSellerState };
export const selectBestSellerIsLoadingMore = (state: Root) => state.bestSeller.isLoadingMore;
export const selectBestSellerProducts = (state: Root) => state.bestSeller.items;
export const selectBestSellerMeta = (state: Root) => state.bestSeller.meta;
export const selectBestSellerIsLoading = (state: Root) => state.bestSeller.isLoading;
export const selectBestSellerPendingId = (state: Root) => state.bestSeller.pendingProductId;
export const selectBestSellerError = (state: Root) => state.bestSeller.error;

export default bestSellerSlice.reducer;
