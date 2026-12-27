"use client";

import { useState } from "react";
import ConfirmDialog from "@/components/admin/bulk-upload/ConfirmDialog";
import DropZone from "@/components/admin/bulk-upload/DropZone";
import ImportResultCard from "@/components/admin/bulk-upload/ImportResultCard";
import SheetGuide from "@/components/admin/bulk-upload/SheetGuide";
import StepCard from "@/components/admin/bulk-upload/StepCard";
import ValidationPreview from "@/components/admin/bulk-upload/ValidationPreview";
import { MODE_OPTIONS, PERMISSION_CODE, saveBlob } from "@/components/admin/bulk-upload/constants";
import { Alert, Button, EmptyState, PageHeader } from "@/components/admin/ui";
import { useCan } from "@/components/admin/useCan";
import ScentLoader from "@/components/ui/ScentLoader";
import Select from "@/components/ui/Select";
import {
  importWorkbook,
  resetBulkUpload,
  selectBulkError,
  selectBulkImportErrors,
  selectBulkIsImporting,
  selectBulkIsValidating,
  selectBulkReport,
  selectBulkResult,
  validateWorkbook,
} from "@/slice/BulkUploadSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { BulkImportMode } from "@/types/models";
import { bulkUploadAPI } from "@/utils/apiService";

type Download = "template" | "export";

export default function BulkUploadPage() {
  const dispatch = useAppDispatch();
  const can = useCan(PERMISSION_CODE);
  const report = useAppSelector(selectBulkReport);
  const result = useAppSelector(selectBulkResult);
  const isValidating = useAppSelector(selectBulkIsValidating);
  const isImporting = useAppSelector(selectBulkIsImporting);
  const error = useAppSelector(selectBulkError);
  const importErrors = useAppSelector(selectBulkImportErrors);

  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<BulkImportMode>("upsert");
  const [confirming, setConfirming] = useState(false);
  const [downloading, setDownloading] = useState<Download | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const busy = isValidating || isImporting;
  const validated = Boolean(report && report.mode === mode);
  const canImport = can.create && Boolean(file) && validated && Boolean(report?.valid) && !busy && !result;

  const download = async (kind: Download) => {
    setDownloading(kind);
    setDownloadError(null);
    try {
      const response = kind === "template" ? await bulkUploadAPI.template() : await bulkUploadAPI.exportCatalog();
      if ("blob" in response) saveBlob(response.blob, response.filename ?? `scentora-${kind}.xlsx`);
      else setDownloadError(response.message);
    } catch {
      setDownloadError("Network error. Please try again.");
    } finally {
      setDownloading(null);
    }
  };

  const chooseFile = (next: File | null) => {
    setFile(next);
    dispatch(resetBulkUpload());
  };

  const validate = (m: BulkImportMode = mode) => {
    if (file) void dispatch(validateWorkbook({ file, mode: m }));
  };

  const changeMode = (next: BulkImportMode | "") => {
    const value = next || "upsert";
    setMode(value);
    // Counts depend on the mode (create only skips existing records), so re-check right away.
    if (file && report && !result) validate(value);
  };

  const runImport = () => {
    setConfirming(false);
    if (file) void dispatch(importWorkbook({ file, mode }));
  };

  const startOver = () => {
    setFile(null);
    dispatch(resetBulkUpload());
  };

  if (!can.view) {
    return (
      <>
        <PageHeader eyebrow="Catalog" title="Bulk upload" />
        <EmptyState title="No access" description="You need the Bulk Upload permission to use this screen." />
      </>
    );
  }

  const totals = report
    ? Object.values(report.sheets).reduce((t, s) => ({ create: t.create + s.create, update: t.update + s.update }), { create: 0, update: 0 })
    : null;

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        eyebrow="Catalog"
        title="Bulk upload"
        description="Create or update categories, brands, collections, products and their sizes from one Excel workbook. Validate first: nothing is written until the file has no errors."
      />

      <StepCard
        step={1}
        title="Download the template"
        description="One workbook, one sheet per type. Instructions and the names that already exist are inside."
        state={file ? "done" : "active"}
        action={
          <>
            <Button onClick={() => download("template")} disabled={downloading !== null}>
              {downloading === "template" ? "Preparing…" : "Download template"}
            </Button>
            <Button variant="secondary" onClick={() => download("export")} disabled={downloading !== null}>
              {downloading === "export" ? "Exporting…" : "Export current catalog"}
            </Button>
          </>
        }
      >
        {downloadError ? <div className="mb-3"><Alert>{downloadError}</Alert></div> : null}
        <SheetGuide />
        <p className="mt-3 text-[12px] text-[#5E5A52]">
          Columns marked * are required. Names are matched without regard to case, against rows in the file first and then existing records. Lists use “|”.
        </p>
      </StepCard>

      <StepCard step={2} title="Upload your workbook" state={report ? "done" : file ? "active" : "idle"}>
        <DropZone file={file} onFile={chooseFile} disabled={busy} />
      </StepCard>

      <StepCard
        step={3}
        title="Validate"
        description="A dry run: every sheet is checked and nothing is saved."
        state={report?.valid && validated ? "done" : file ? "active" : "idle"}
        action={
          <Button onClick={() => validate()} disabled={!file || busy || Boolean(result)}>
            {isValidating ? "Validating…" : report ? "Validate again" : "Validate file"}
          </Button>
        }
      >
        {isValidating ? <ScentLoader label="Checking every sheet" /> : null}
        {!isValidating && error && !report ? <Alert>{error}</Alert> : null}
        {!isValidating && report && file ? <ValidationPreview report={report} fileName={file.name} /> : null}
        {!isValidating && !report && !error ? (
          <p className="text-[13px] text-[#5E5A52]">{file ? "Run the check to see what will be created and updated." : "Choose a file first."}</p>
        ) : null}
      </StepCard>

      <StepCard
        step={4}
        title="Import"
        description="Everything is written in one go: if anything fails, nothing is saved."
        state={result ? "done" : canImport ? "active" : "idle"}
      >
        {result ? (
          <ImportResultCard result={result} onReset={startOver} />
        ) : isImporting ? (
          <ScentLoader label="Importing your catalog" />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full sm:w-72">
                <Select<BulkImportMode>
                  label="Mode"
                  value={mode}
                  onChange={changeMode}
                  options={MODE_OPTIONS}
                  disabled={busy}
                />
              </div>
              {can.create ? (
                <Button onClick={() => setConfirming(true)} disabled={!canImport}>
                  Import
                </Button>
              ) : (
                <p className="text-[12.5px] text-[#5E5A52]">You can validate files, but importing needs the Bulk Upload create permission.</p>
              )}
            </div>
            {report && !report.valid ? <p className="text-[12.5px] text-[#A3271B]">Fix the errors above and validate again to enable the import.</p> : null}
            {report && report.valid && !validated ? <p className="text-[12.5px] text-[#5E5A52]">Re-validate for the selected mode.</p> : null}
            {error && report ? (
              <Alert>
                {importErrors?.length ? (
                  <>
                    <p className="font-medium">Nothing was imported.</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {importErrors.slice(0, 20).map((e) => <li key={e}>{e}</li>)}
                    </ul>
                  </>
                ) : (
                  error
                )}
              </Alert>
            ) : null}
          </div>
        )}
      </StepCard>

      {confirming && totals ? (
        <ConfirmDialog title="Import this workbook?" confirmLabel="Import now" onConfirm={runImport} onCancel={() => setConfirming(false)}>
          <p>
            {totals.create} record{totals.create === 1 ? "" : "s"} will be created and {totals.update} updated
            {mode === "create_only" ? " (create only: existing records are left as they are)" : ""}. Stock changes are logged in inventory history.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
