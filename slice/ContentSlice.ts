import { createSlice } from "@reduxjs/toolkit";
import { contentAPI } from "@/utils/apiService";
import type { Banner, Faq, Page, SiteSettings } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** Public CMS content for the storefront: banners, FAQs, pages (by slug) and site settings. */
export interface ContentState {
  banners: Banner[];
  faqs: Faq[];
  pages: Record<string, Page>;
  settings: SiteSettings;
  isBannersLoading: boolean;
  isFaqsLoading: boolean;
  isPageLoading: boolean;
  isSettingsLoading: boolean;
  settingsLoaded: boolean;
  error: string | null;
}

const initialState: ContentState = {
  banners: [],
  faqs: [],
  pages: {},
  settings: {},
  isBannersLoading: false,
  isFaqsLoading: false,
  isPageLoading: false,
  isSettingsLoading: false,
  settingsLoaded: false,
  error: null,
};

export const fetchBanners = createApiThunk("content/banners", () => contentAPI.banners());
export const fetchFaqs = createApiThunk("content/faqs", () => contentAPI.faqs());
export const fetchPage = createApiThunk("content/page", (slug: string) => contentAPI.page(slug));
export const fetchSiteSettings = createApiThunk("content/siteSettings", () => contentAPI.siteSettings());

const contentSlice = createSlice({
  name: "content",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    trackAsync(builder, fetchBanners, { flag: "isBannersLoading", onFulfilled: (s, p) => void (s.banners = p.data) });
    trackAsync(builder, fetchFaqs, { flag: "isFaqsLoading", onFulfilled: (s, p) => void (s.faqs = p.data) });
    trackAsync(builder, fetchPage, { flag: "isPageLoading", onFulfilled: (s, p) => void (s.pages[p.data.slug] = p.data) });
    trackAsync(builder, fetchSiteSettings, {
      flag: "isSettingsLoading",
      onFulfilled: (s, p) => {
        s.settings = p.data;
        s.settingsLoaded = true;
      },
    });
  },
});

type Root = { content: ContentState };
export const selectBanners = (state: Root) => state.content.banners;
export const selectBannersIsLoading = (state: Root) => state.content.isBannersLoading;
export const selectFaqs = (state: Root) => state.content.faqs;
/** FAQs grouped by category, in display order. */
export const selectFaqsByCategory = (state: Root) =>
  state.content.faqs.reduce<Record<string, Faq[]>>((groups, faq) => {
    const key = faq.category ?? "General";
    (groups[key] ??= []).push(faq);
    return groups;
  }, {});
export const selectPageBySlug = (state: Root, slug: string) => state.content.pages[slug] ?? null;
export const selectSiteSettings = (state: Root) => state.content.settings;
export const selectSiteSettingsLoaded = (state: Root) => state.content.settingsLoaded;
export const selectContentError = (state: Root) => state.content.error;

export default contentSlice.reducer;
