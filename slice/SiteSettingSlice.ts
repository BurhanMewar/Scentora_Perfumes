import { createSlice } from "@reduxjs/toolkit";
import { siteSettingAPI } from "@/utils/apiService";
import type { SiteSettingKey, SiteSettingRow } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** CMS › Content › Site Settings (allow-listed keys only; an empty value clears a key). */
export interface SiteSettingState {
  rows: SiteSettingRow[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  updateError: string | null;
  lastMessage: string | null;
}

const initialState: SiteSettingState = { rows: [], isLoading: false, isSaving: false, error: null, updateError: null, lastMessage: null };

export const fetchSiteSettingRows = createApiThunk("siteSetting/fetch", () => siteSettingAPI.list());
export const saveSiteSettings = createApiThunk("siteSetting/save", (settings: { key: SiteSettingKey; value: string }[]) =>
  siteSettingAPI.save(settings),
);

const siteSettingSlice = createSlice({
  name: "siteSetting",
  initialState,
  reducers: {
    clearSiteSettingMessage: (state) => {
      state.lastMessage = null;
      state.updateError = null;
    },
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchSiteSettingRows, { flag: "isLoading", onFulfilled: (s, p) => void (s.rows = p.data) });
    trackAsync(builder, saveSiteSettings, {
      flag: "isSaving",
      errorKey: "updateError",
      onFulfilled: (s, p) => {
        s.rows = p.data;
        s.lastMessage = p.message;
      },
    });
  },
});

export const { clearSiteSettingMessage } = siteSettingSlice.actions;

type Root = { siteSetting: SiteSettingState };
export const selectSiteSettingRows = (state: Root) => state.siteSetting.rows;
/** `{ key: value }` for prefilling the settings form. */
export const selectSiteSettingValues = (state: Root) =>
  Object.fromEntries(state.siteSetting.rows.map((r) => [r.key, r.value ?? ""])) as Record<SiteSettingKey, string>;
export const selectSiteSettingIsLoading = (state: Root) => state.siteSetting.isLoading;
export const selectSiteSettingIsSaving = (state: Root) => state.siteSetting.isSaving;
export const selectSiteSettingError = (state: Root) => state.siteSetting.error ?? state.siteSetting.updateError;

export default siteSettingSlice.reducer;
