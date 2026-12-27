import { createSlice } from "@reduxjs/toolkit";
import { cmsReviewAPI } from "@/utils/apiService";
import type { Id, PaginationMeta } from "@/types/api";
import type { CmsReview, CmsReviewQuery } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

/** CMS › Sales › Reviews: approve, hide or delete customer reviews. */
export interface CmsReviewState {
  reviews: CmsReview[];
  meta: PaginationMeta | null;
  query: CmsReviewQuery;
  pendingReviewId: Id | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  isUpdating: boolean;
  error: string | null;
  lastMessage: string | null;
}

const initialState: CmsReviewState = {
  reviews: [],
  meta: null,
  query: { page: 1, limit: 20 },
  pendingReviewId: null,
  isLoading: false,
  isLoadingMore: false,
  isUpdating: false,
  error: null,
  lastMessage: null,
};

export const fetchCmsReviews = createApiThunk("cmsReview/fetch", (query: CmsReviewQuery) => cmsReviewAPI.list(query));
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreCmsReviews = createApiThunk("cmsReview/fetchMore", (query: CmsReviewQuery) => cmsReviewAPI.list(query));
export const moderateReview = createApiThunk("cmsReview/moderate", ({ id, isApproved }: { id: Id; isApproved: boolean }) =>
  cmsReviewAPI.moderate(id, isApproved),
);
export const deleteCmsReview = createApiThunk("cmsReview/delete", async (id: Id) => {
  const response = await cmsReviewAPI.remove(id);
  return { ...response, data: id };
});

const cmsReviewSlice = createSlice({
  name: "cmsReview",
  initialState,
  reducers: {
    clearCmsReviewError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchCmsReviews, fetchMoreCmsReviews, { rowsKey: "reviews" });
    trackAsync(builder, moderateReview, {
      flag: "isUpdating",
      onPending: (s, arg) => void (s.pendingReviewId = arg.id),
      onRejected: (s) => void (s.pendingReviewId = null),
      onFulfilled: (s, p) => {
        s.pendingReviewId = null;
        s.reviews = s.reviews.map((r) => (r.id === p.data.id ? { ...r, is_approved: p.data.is_approved } : r));
        s.lastMessage = p.message;
      },
    });
    trackAsync(builder, deleteCmsReview, {
      flag: "isUpdating",
      onPending: (s, id) => void (s.pendingReviewId = id),
      onRejected: (s) => void (s.pendingReviewId = null),
      onFulfilled: (s, p) => {
        s.pendingReviewId = null;
        s.reviews = s.reviews.filter((r) => r.id !== p.data);
        s.lastMessage = p.message;
      },
    });
  },
});

export const { clearCmsReviewError } = cmsReviewSlice.actions;

type Root = { cmsReview: CmsReviewState };
export const selectCmsReviewIsLoadingMore = (state: Root) => state.cmsReview.isLoadingMore;
export const selectCmsReviews = (state: Root) => state.cmsReview.reviews;
export const selectCmsReviewMeta = (state: Root) => state.cmsReview.meta;
export const selectCmsReviewQuery = (state: Root) => state.cmsReview.query;
export const selectCmsReviewsIsLoading = (state: Root) => state.cmsReview.isLoading;
export const selectCmsReviewPendingId = (state: Root) => state.cmsReview.pendingReviewId;
export const selectCmsReviewError = (state: Root) => state.cmsReview.error;

export default cmsReviewSlice.reducer;
