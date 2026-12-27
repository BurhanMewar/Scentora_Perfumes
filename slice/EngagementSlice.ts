import { createSlice } from "@reduxjs/toolkit";
import { engagementAPI } from "@/utils/apiService";
import type { ContactInput } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** Newsletter sign-up and the contact form. */
export interface EngagementState {
  isSubscribing: boolean;
  isSendingContact: boolean;
  newsletterMessage: string | null;
  contactMessage: string | null;
  error: string | null;
}

const initialState: EngagementState = {
  isSubscribing: false,
  isSendingContact: false,
  newsletterMessage: null,
  contactMessage: null,
  error: null,
};

export const subscribeNewsletter = createApiThunk("engagement/subscribe", (email: string) => engagementAPI.subscribe(email));
export const unsubscribeNewsletter = createApiThunk("engagement/unsubscribe", (email: string) => engagementAPI.unsubscribe(email));
export const sendContactMessage = createApiThunk("engagement/contact", (input: ContactInput) => engagementAPI.contact(input));

const engagementSlice = createSlice({
  name: "engagement",
  initialState,
  reducers: {
    resetEngagement: () => initialState,
  },
  extraReducers: (builder) => {
    trackAsync(builder, subscribeNewsletter, { flag: "isSubscribing", onFulfilled: (s, p) => void (s.newsletterMessage = p.message) });
    trackAsync(builder, unsubscribeNewsletter, { flag: "isSubscribing", onFulfilled: (s, p) => void (s.newsletterMessage = p.message) });
    trackAsync(builder, sendContactMessage, { flag: "isSendingContact", onFulfilled: (s, p) => void (s.contactMessage = p.message) });
  },
});

export const { resetEngagement } = engagementSlice.actions;

type Root = { engagement: EngagementState };
export const selectEngagement = (state: Root) => state.engagement;

export default engagementSlice.reducer;
