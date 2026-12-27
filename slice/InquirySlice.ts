import { createSlice } from "@reduxjs/toolkit";
import { inquiryAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type { ContactInquiry, InquiryStatus } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

type InquiryQuery = ListQuery & { search?: string; status?: InquiryStatus };

/** CMS › Engagement › Contact inquiries: read, move through statuses, keep notes. */
export interface InquiryState {
  inquiries: ContactInquiry[];
  meta: PaginationMeta | null;
  query: InquiryQuery;
  current: ContactInquiry | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  isDetailLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  updateError: string | null;
}

const initialState: InquiryState = {
  inquiries: [],
  meta: null,
  query: { page: 1, limit: 20 },
  current: null,
  isLoading: false,
  isLoadingMore: false,
  isDetailLoading: false,
  isUpdating: false,
  error: null,
  updateError: null,
};

export const fetchInquiries = createApiThunk("inquiry/fetch", (query: InquiryQuery) => inquiryAPI.list(query));
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreInquiries = createApiThunk("inquiry/fetchMore", (query: InquiryQuery) => inquiryAPI.list(query));
export const fetchInquiryById = createApiThunk("inquiry/fetchById", (id: Id) => inquiryAPI.getById(id));
export const updateInquiry = createApiThunk(
  "inquiry/update",
  ({ id, input }: { id: Id; input: { status?: InquiryStatus; admin_note?: string } }) => inquiryAPI.update(id, input),
);

const inquirySlice = createSlice({
  name: "inquiry",
  initialState,
  reducers: {
    clearCurrentInquiry: (state) => {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchInquiries, fetchMoreInquiries, { rowsKey: "inquiries" });
    trackAsync(builder, fetchInquiryById, { flag: "isDetailLoading", onFulfilled: (s, p) => void (s.current = p.data) });
    trackAsync(builder, updateInquiry, {
      flag: "isUpdating",
      errorKey: "updateError",
      onFulfilled: (s, p) => {
        s.current = p.data;
        s.inquiries = s.inquiries.map((i) => (i.id === p.data.id ? p.data : i));
      },
    });
  },
});

export const { clearCurrentInquiry } = inquirySlice.actions;

type Root = { inquiry: InquiryState };
export const selectInquiryIsLoadingMore = (state: Root) => state.inquiry.isLoadingMore;
export const selectInquiries = (state: Root) => state.inquiry.inquiries;
export const selectInquiryMeta = (state: Root) => state.inquiry.meta;
export const selectCurrentInquiry = (state: Root) => state.inquiry.current;
export const selectInquiriesIsLoading = (state: Root) => state.inquiry.isLoading;
export const selectInquiryIsUpdating = (state: Root) => state.inquiry.isUpdating;
export const selectInquiryError = (state: Root) => state.inquiry.error ?? state.inquiry.updateError;

export default inquirySlice.reducer;
