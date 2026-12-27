import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PaginationMeta } from "@/types/api";
import type { PageBuilderCatalog, PageContent, PageLayoutDetail, PageLayoutSummary, PageLayoutVersion, PageLayoutVersionSummary } from "@/types/models";
import { pageBuilderAPI } from "@/utils/apiService";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/**
 * CMS page builder: the page list, the catalog the editor builds its forms from, the open layout and a
 * working copy of its draft (`working`, edited locally; `dirty` until saved), plus publish / discard / history.
 */
export interface PageBuilderState {
  pages: PageLayoutSummary[];
  catalog: PageBuilderCatalog | null;
  layout: PageLayoutDetail | null;
  working: PageContent | null;
  dirty: boolean;
  /** Bumped on every local edit, so a save that finishes after more typing keeps the newer edits. */
  revision: number;
  versions: PageLayoutVersionSummary[];
  versionsMeta: PaginationMeta | null;
  previewVersion: PageLayoutVersion | null;
  isPagesLoading: boolean;
  isCatalogLoading: boolean;
  isLayoutLoading: boolean;
  isSaving: boolean;
  isPublishing: boolean;
  isDiscarding: boolean;
  isVersionsLoading: boolean;
  isVersionLoading: boolean;
  isRestoring: boolean;
  error: string | null;
  layoutError: string | null;
  actionError: string | null;
  message: string | null;
}

const initialState: PageBuilderState = {
  pages: [],
  catalog: null,
  layout: null,
  working: null,
  dirty: false,
  revision: 0,
  versions: [],
  versionsMeta: null,
  previewVersion: null,
  isPagesLoading: false,
  isCatalogLoading: false,
  isLayoutLoading: false,
  isSaving: false,
  isPublishing: false,
  isDiscarding: false,
  isVersionsLoading: false,
  isVersionLoading: false,
  isRestoring: false,
  error: null,
  layoutError: null,
  actionError: null,
  message: null,
};

type Root = { pageBuilder: PageBuilderState };

export const fetchPageLayoutList = createApiThunk("pageBuilder/list", () => pageBuilderAPI.list());
export const fetchPageBuilderCatalog = createApiThunk("pageBuilder/catalog", () => pageBuilderAPI.catalog(), {
  condition: (_arg, { getState }) => {
    const s = (getState() as Root).pageBuilder;
    return !s.catalog && !s.isCatalogLoading;
  },
});
export const fetchPageLayoutDetail = createApiThunk("pageBuilder/detail", (key: string) => pageBuilderAPI.get(key));
export const savePageDraft = createApiThunk("pageBuilder/saveDraft", (arg: { key: string; content: PageContent; revision: number }) =>
  pageBuilderAPI.saveDraft(arg.key, arg.content),
);
export const publishPageLayout = createApiThunk("pageBuilder/publish", (arg: { key: string; note?: string }) => pageBuilderAPI.publish(arg.key, arg.note));
export const discardPageDraft = createApiThunk("pageBuilder/discard", (key: string) => pageBuilderAPI.discard(key));
export const fetchPageVersions = createApiThunk("pageBuilder/versions", (arg: { key: string; page?: number }) =>
  pageBuilderAPI.versions(arg.key, { page: arg.page ?? 1, limit: 20 }),
);
export const fetchPageVersion = createApiThunk("pageBuilder/version", (arg: { key: string; version: number }) =>
  pageBuilderAPI.version(arg.key, arg.version),
);
export const restorePageVersion = createApiThunk("pageBuilder/restore", (arg: { key: string; version: number }) =>
  pageBuilderAPI.restore(arg.key, arg.version),
);

/** A fresh server copy replaces the working copy and clears `dirty`. */
function applyLayout(s: PageBuilderState, layout: PageLayoutDetail) {
  s.layout = layout;
  s.working = layout.draft;
  s.dirty = false;
  const row = s.pages.find((page) => page.key === layout.key);
  if (row) {
    row.has_unpublished_changes = layout.has_unpublished_changes;
    row.published_at = layout.published_at;
    row.published_by_name = layout.published_by_name;
    row.draft_updated_at = layout.draft_updated_at;
    row.section_count = layout.draft.sections.length;
  }
}

const pageBuilderSlice = createSlice({
  name: "pageBuilder",
  initialState,
  reducers: {
    /** Local edit of the working copy (the editor passes the whole new content). */
    setWorkingContent: (s, action: PayloadAction<PageContent>) => {
      s.working = action.payload;
      s.dirty = true;
      s.revision += 1;
    },
    closeLayout: (s) => {
      s.layout = null;
      s.working = null;
      s.dirty = false;
      s.versions = [];
      s.versionsMeta = null;
      s.previewVersion = null;
      s.layoutError = null;
      s.actionError = null;
      s.message = null;
    },
    clearPreviewVersion: (s) => {
      s.previewVersion = null;
    },
    clearPageBuilderMessage: (s) => {
      s.message = null;
      s.actionError = null;
    },
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchPageLayoutList, { flag: "isPagesLoading", onFulfilled: (s, p) => void (s.pages = p.data) });
    trackAsync(builder, fetchPageBuilderCatalog, { flag: "isCatalogLoading", onFulfilled: (s, p) => void (s.catalog = p.data) });
    trackAsync(builder, fetchPageLayoutDetail, {
      flag: "isLayoutLoading",
      errorKey: "layoutError",
      onPending: (s, key) => {
        if (s.layout?.key !== key) {
          s.layout = null;
          s.working = null;
          s.dirty = false;
        }
      },
      onFulfilled: (s, p) => applyLayout(s, p.data),
    });
    trackAsync(builder, savePageDraft, {
      flag: "isSaving",
      errorKey: "actionError",
      onPending: (s) => void (s.message = null),
      onFulfilled: (s, p, arg) => {
        if (s.revision === arg.revision) {
          applyLayout(s, p.data);
        } else {
          // More edits arrived while saving: keep them, but record the saved state.
          s.layout = p.data;
        }
        s.message = p.message || "Draft saved";
      },
    });
    trackAsync(builder, publishPageLayout, {
      flag: "isPublishing",
      errorKey: "actionError",
      onPending: (s) => void (s.message = null),
      onFulfilled: (s, p) => {
        applyLayout(s, p.data);
        s.versions = [];
        s.versionsMeta = null;
        s.message = p.message || "Published";
      },
    });
    trackAsync(builder, discardPageDraft, {
      flag: "isDiscarding",
      errorKey: "actionError",
      onPending: (s) => void (s.message = null),
      onFulfilled: (s, p) => {
        applyLayout(s, p.data);
        s.message = p.message || "Draft discarded";
      },
    });
    trackAsync(builder, fetchPageVersions, {
      flag: "isVersionsLoading",
      errorKey: "actionError",
      onFulfilled: (s, p, arg) => {
        s.versions = (arg.page ?? 1) > 1 ? [...s.versions, ...p.data] : p.data;
        s.versionsMeta = p.meta;
      },
    });
    trackAsync(builder, fetchPageVersion, {
      flag: "isVersionLoading",
      errorKey: "actionError",
      onFulfilled: (s, p) => void (s.previewVersion = p.data),
    });
    trackAsync(builder, restorePageVersion, {
      flag: "isRestoring",
      errorKey: "actionError",
      onPending: (s) => void (s.message = null),
      onFulfilled: (s, p, arg) => {
        applyLayout(s, p.data);
        s.previewVersion = null;
        s.message = `Version ${arg.version} restored into the draft. Publish to make it live.`;
      },
    });
  },
});

export const { setWorkingContent, closeLayout, clearPreviewVersion, clearPageBuilderMessage } = pageBuilderSlice.actions;

export const selectPageBuilder = (state: Root) => state.pageBuilder;
export const selectPageBuilderCatalog = (state: Root) => state.pageBuilder.catalog;
export const selectPageBuilderPages = (state: Root) => state.pageBuilder.pages;

export default pageBuilderSlice.reducer;
