import { createSlice } from "@reduxjs/toolkit";
import { newsletterAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type { NewsletterSubscriber } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { addPagedListCases } from "./utils/createCrudSlice";
import { trackAsync } from "./utils/trackAsync";

type SubscriberQuery = ListQuery & { search?: string; is_active?: boolean };

/** CMS › Engagement › Newsletter subscribers. */
export interface NewsletterState {
  subscribers: NewsletterSubscriber[];
  meta: PaginationMeta | null;
  query: SubscriberQuery;
  isLoading: boolean;
  isLoadingMore: boolean;
  isDeleting: boolean;
  error: string | null;
}

const initialState: NewsletterState = { subscribers: [], meta: null, query: { page: 1, limit: 25 }, isLoading: false, isLoadingMore: false, isDeleting: false, error: null };

export const fetchSubscribers = createApiThunk("newsletter/fetch", (query: SubscriberQuery) => newsletterAPI.list(query));
/** Appends the next page (infinite scroll); stale pages are ignored. */
export const fetchMoreSubscribers = createApiThunk("newsletter/fetchMore", (query: SubscriberQuery) => newsletterAPI.list(query));
export const deleteSubscriber = createApiThunk("newsletter/delete", async (id: Id) => {
  const response = await newsletterAPI.remove(id);
  return { ...response, data: id };
});

const newsletterSlice = createSlice({
  name: "newsletter",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    addPagedListCases(builder, fetchSubscribers, fetchMoreSubscribers, { rowsKey: "subscribers" });
    trackAsync(builder, deleteSubscriber, {
      flag: "isDeleting",
      onFulfilled: (s, p) => void (s.subscribers = s.subscribers.filter((sub) => sub.id !== p.data)),
    });
  },
});

type Root = { newsletter: NewsletterState };
export const selectNewsletterIsLoadingMore = (state: Root) => state.newsletter.isLoadingMore;
export const selectSubscribers = (state: Root) => state.newsletter.subscribers;
export const selectSubscriberMeta = (state: Root) => state.newsletter.meta;
export const selectSubscribersIsLoading = (state: Root) => state.newsletter.isLoading;
export const selectNewsletterError = (state: Root) => state.newsletter.error;

export default newsletterSlice.reducer;
