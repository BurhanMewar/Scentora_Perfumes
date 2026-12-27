import { createSlice } from "@reduxjs/toolkit";
import { bulkUploadAPI } from "@/utils/apiService";
import type { ApiError } from "@/types/api";
import type { BulkImportMode, BulkImportResult, BulkValidationReport } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** CMS › Catalog › Bulk upload: validate (dry run) and import of one catalogue workbook. */
export interface BulkUploadState {
  report: BulkValidationReport | null;
  result: BulkImportResult | null;
  isValidating: boolean;
  isImporting: boolean;
  error: string | null;
  /** Error list sent with a rejected import (400). */
  importErrors: string[] | null;
}

const initialState: BulkUploadState = {
  report: null,
  result: null,
  isValidating: false,
  isImporting: false,
  error: null,
  importErrors: null,
};

interface UploadArg {
  file: File;
  mode: BulkImportMode;
}

export const validateWorkbook = createApiThunk("bulkUpload/validate", ({ file, mode }: UploadArg) => bulkUploadAPI.validate(file, mode));
export const importWorkbook = createApiThunk("bulkUpload/import", ({ file, mode }: UploadArg) => bulkUploadAPI.import(file, mode));

const bulkUploadSlice = createSlice({
  name: "bulkUpload",
  initialState,
  reducers: {
    /** New file chosen (or start over): forget the previous report and result. */
    resetBulkUpload: () => initialState,
  },
  extraReducers: (builder) => {
    trackAsync(builder, validateWorkbook, {
      flag: "isValidating",
      onPending: (state) => {
        state.report = null;
        state.result = null;
        state.importErrors = null;
      },
      onFulfilled: (state, { data }) => {
        state.report = data;
      },
    });
    trackAsync(builder, importWorkbook, {
      flag: "isImporting",
      onPending: (state) => {
        state.result = null;
        state.importErrors = null;
      },
      onFulfilled: (state, { data }) => {
        state.result = data;
      },
    });
    // The rejected import's error list is kept separately (trackAsync stores only the joined message).
    builder.addMatcher(
      (action): action is { type: string; payload?: ApiError } => action.type === importWorkbook.rejected.type,
      (state, action) => {
        state.importErrors = action.payload?.errors ?? null;
      },
    );
  },
});

export const { resetBulkUpload } = bulkUploadSlice.actions;

type Root = { bulkUpload: BulkUploadState };
export const selectBulkReport = (s: Root) => s.bulkUpload.report;
export const selectBulkResult = (s: Root) => s.bulkUpload.result;
export const selectBulkIsValidating = (s: Root) => s.bulkUpload.isValidating;
export const selectBulkIsImporting = (s: Root) => s.bulkUpload.isImporting;
export const selectBulkError = (s: Root) => s.bulkUpload.error;
export const selectBulkImportErrors = (s: Root) => s.bulkUpload.importErrors;

export default bulkUploadSlice.reducer;
