import { createSlice, isFulfilled, isPending, isRejected, type PayloadAction } from "@reduxjs/toolkit";
import { CMS_I18N_ENDPOINTS } from "@/constants/apiConstants";
import type { ApiError, ApiResponse, PaginationMeta } from "@/types/api";
import {
  type CmsLanguage,
  type CmsLanguageInput,
  type ImportTranslationsResult,
  type SaveTranslationsResult,
  TRANSLATION_SAVE_BATCH,
  type TranslationEntry,
  type TranslationNamespace,
  type TranslationQuery,
  type TranslationRow,
} from "@/types/i18n";
import { proxyService } from "@/utils/proxyService";
import { createApiThunk, errorMessage } from "./utils/createApiThunk";

/** CMS › Content › Languages & Translations. */

export interface TranslationState {
  languages: CmsLanguage[];
  isLoadingLanguages: boolean;
  languagesError: string | null;
  isSavingLanguage: boolean;
  languageError: string | null;
  namespaces: TranslationNamespace[];
  rows: TranslationRow[];
  meta: PaginationMeta | null;
  isLoadingRows: boolean;
  isLoadingMoreRows: boolean;
  rowsError: string | null;
  isSavingTranslations: boolean;
  isImporting: boolean;
}

const initialState: TranslationState = {
  languages: [],
  isLoadingLanguages: false,
  languagesError: null,
  isSavingLanguage: false,
  languageError: null,
  namespaces: [],
  rows: [],
  meta: null,
  isLoadingRows: false,
  isLoadingMoreRows: false,
  rowsError: null,
  isSavingTranslations: false,
  isImporting: false,
};

// ------------------------------------------------------------------ thunks

export const fetchCmsLanguages = createApiThunk<CmsLanguage[]>("translation/fetchLanguages", () => proxyService.get<CmsLanguage[]>(CMS_I18N_ENDPOINTS.LANGUAGES));

export const createLanguage = createApiThunk<CmsLanguage, CmsLanguageInput>("translation/createLanguage", (input) => proxyService.post<CmsLanguage>(CMS_I18N_ENDPOINTS.LANGUAGES, input));

export const updateLanguage = createApiThunk<CmsLanguage, { id: string; input: Partial<Omit<CmsLanguageInput, "code">> }>("translation/updateLanguage", ({ id, input }) =>
  proxyService.patch<CmsLanguage>(CMS_I18N_ENDPOINTS.LANGUAGE(id), input),
);

export const deleteLanguage = createApiThunk<null, string>("translation/deleteLanguage", (id) => proxyService.delete<null>(CMS_I18N_ENDPOINTS.LANGUAGE(id)));

export const fetchTranslationNamespaces = createApiThunk<TranslationNamespace[]>("translation/fetchNamespaces", () =>
  proxyService.get<TranslationNamespace[]>(CMS_I18N_ENDPOINTS.NAMESPACES),
);

export const fetchTranslations = createApiThunk<TranslationRow[], TranslationQuery>("translation/fetchRows", (query) => proxyService.get<TranslationRow[]>(CMS_I18N_ENDPOINTS.TRANSLATIONS, query));

/** Next page appended to the rows (infinite scroll). */
export const fetchMoreTranslations = createApiThunk<TranslationRow[], TranslationQuery>("translation/fetchMoreRows", (query) =>
  proxyService.get<TranslationRow[]>(CMS_I18N_ENDPOINTS.TRANSLATIONS, query),
);

/**
 * Saves edited values in batches of ≤ 500 (PUT /cms/translations); an empty value deletes the row.
 * Stops at the first failed batch (earlier batches stay saved) and rejects with its message.
 */
export const saveTranslations = createApiThunk<SaveTranslationsResult, { language: string; namespace: string; entries: TranslationEntry[] }>(
  "translation/save",
  async ({ language, namespace, entries }) => {
    const total: SaveTranslationsResult = { created: 0, updated: 0, deleted: 0 };
    let last: ApiResponse<SaveTranslationsResult> | null = null;
    for (let i = 0; i < entries.length; i += TRANSLATION_SAVE_BATCH) {
      const batch = entries.slice(i, i + TRANSLATION_SAVE_BATCH).map((e) => ({ key: e.key, value: e.value === null || e.value.trim() === "" ? null : e.value }));
      last = await proxyService.put<SaveTranslationsResult>(CMS_I18N_ENDPOINTS.TRANSLATIONS, { language, namespace, entries: batch });
      if (!last.success) return last;
      total.created += last.data?.created ?? 0;
      total.updated += last.data?.updated ?? 0;
      total.deleted += last.data?.deleted ?? 0;
    }
    return { ...(last as ApiResponse<SaveTranslationsResult>), success: true, data: total };
  },
);

export const importTranslations = createApiThunk<ImportTranslationsResult, { language: string; namespace: string; entries: Record<string, string>; overwrite: boolean }>(
  "translation/import",
  (body) => proxyService.post<ImportTranslationsResult>(CMS_I18N_ENDPOINTS.IMPORT, body),
);

/** `{ key: value }` of one language + namespace (downloaded as JSON by the page). */
export const exportTranslations = createApiThunk<Record<string, string>, { language: string; namespace: string }>("translation/export", (query) =>
  proxyService.get<Record<string, string>>(CMS_I18N_ENDPOINTS.EXPORT, query),
);

// ------------------------------------------------------------------ slice

const translationSlice = createSlice({
  name: "translation",
  initialState,
  reducers: {
    clearLanguageError(state) {
      state.languageError = null;
    },
    clearTranslationRows(state) {
      state.rows = [];
      state.meta = null;
      state.rowsError = null;
    },
    /** Reflects saved values in the loaded rows without a refetch. */
    applySavedValues(state, action: PayloadAction<TranslationEntry[]>) {
      const saved = new Map(action.payload.map((e) => [e.key, e.value === null || e.value.trim() === "" ? null : e.value]));
      for (const row of state.rows) if (saved.has(row.key)) row.value = saved.get(row.key) ?? null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsLanguages.pending, (state) => {
        state.isLoadingLanguages = true;
        state.languagesError = null;
      })
      .addCase(fetchCmsLanguages.fulfilled, (state, { payload }) => {
        state.isLoadingLanguages = false;
        state.languages = [...(payload.data ?? [])].sort((a, b) => a.display_order - b.display_order);
      })
      .addCase(fetchCmsLanguages.rejected, (state, { payload }) => {
        state.isLoadingLanguages = false;
        state.languagesError = errorMessage(payload);
      })
      .addCase(fetchTranslationNamespaces.fulfilled, (state, { payload }) => {
        state.namespaces = payload.data ?? [];
      })
      .addCase(fetchTranslationNamespaces.rejected, (state, { payload }) => {
        state.rowsError = errorMessage(payload);
      })
      .addCase(fetchTranslations.pending, (state) => {
        state.isLoadingRows = true;
        state.rowsError = null;
      })
      .addCase(fetchTranslations.fulfilled, (state, { payload }) => {
        state.isLoadingRows = false;
        state.rows = payload.data ?? [];
        state.meta = payload.meta;
      })
      .addCase(fetchTranslations.rejected, (state, { payload }) => {
        state.isLoadingRows = false;
        state.rows = [];
        state.meta = null;
        state.rowsError = errorMessage(payload);
      })
      .addCase(fetchMoreTranslations.pending, (state) => {
        state.isLoadingMoreRows = true;
      })
      .addCase(fetchMoreTranslations.fulfilled, (state, { payload }) => {
        state.isLoadingMoreRows = false;
        const seen = new Set(state.rows.map((r) => r.key));
        state.rows.push(...(payload.data ?? []).filter((r) => !seen.has(r.key)));
        state.meta = payload.meta;
      })
      .addCase(fetchMoreTranslations.rejected, (state, { payload }) => {
        state.isLoadingMoreRows = false;
        state.rowsError = errorMessage(payload);
      })
      .addCase(saveTranslations.pending, (state) => {
        state.isSavingTranslations = true;
      })
      .addCase(saveTranslations.fulfilled, (state) => {
        state.isSavingTranslations = false;
      })
      .addCase(saveTranslations.rejected, (state) => {
        state.isSavingTranslations = false;
      })
      .addCase(importTranslations.pending, (state) => {
        state.isImporting = true;
      })
      .addCase(importTranslations.fulfilled, (state) => {
        state.isImporting = false;
      })
      .addCase(importTranslations.rejected, (state) => {
        state.isImporting = false;
      });
    const languageWrites = [createLanguage, updateLanguage, deleteLanguage] as const;
    builder
      .addMatcher(isPending(...languageWrites), (state) => {
        state.isSavingLanguage = true;
        state.languageError = null;
      })
      .addMatcher(isFulfilled(...languageWrites), (state) => {
        state.isSavingLanguage = false;
      })
      .addMatcher(isRejected(...languageWrites), (state, action) => {
        state.isSavingLanguage = false;
        state.languageError = errorMessage(action.payload as ApiError | undefined);
      });
  },
});

export const { clearLanguageError, clearTranslationRows, applySavedValues } = translationSlice.actions;

type Root = { translation: TranslationState };
export const selectTranslationState = (state: Root) => state.translation;
export const selectCmsLanguages = (state: Root) => state.translation.languages;
export const selectTranslationNamespaces = (state: Root) => state.translation.namespaces;

export default translationSlice.reducer;
