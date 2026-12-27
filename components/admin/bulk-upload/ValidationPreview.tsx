"use client";

import { useState } from "react";
import Select from "@/components/ui/Select";
import { Badge, Button, type Tone } from "@/components/admin/ui";
import type { BulkRowAction, BulkSheetKey, BulkValidationReport } from "@/types/models";
import { saveBlob, SHEET_KEYS, toCsv } from "./constants";

const ACTION_TONE: Record<BulkRowAction, Tone> = { create: "green", update: "blue", skip: "neutral", error: "red" };
const ALL = "all";

/** Per-sheet summary chips, preview tabs and the error table of a validation report. */
export default function ValidationPreview({ report, fileName }: { report: BulkValidationReport; fileName: string }) {
  const present = SHEET_KEYS.filter((k) => report.sheets[k].rows > 0 || report.sheets[k].errors > 0);
  const [tab, setTab] = useState<BulkSheetKey | null>(null);
  const [errorSheet, setErrorSheet] = useState<string>(ALL);
  const active = tab && present.includes(tab) ? tab : (present[0] ?? null);

  const sheetTitles = [...new Set(report.errors.map((e) => e.sheet))];
  const errors = errorSheet === ALL ? report.errors : report.errors.filter((e) => e.sheet === errorSheet);

  const downloadErrors = () => {
    const csv = toCsv(
      ["sheet", "row", "column", "message"],
      report.errors.map((e) => [e.sheet, e.row, e.column, e.message]),
    );
    saveBlob(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }), `${fileName.replace(/\.xlsx$/i, "")}-errors.csv`);
  };

  return (
    <div className="space-y-5">
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5" aria-label="Summary per sheet">
        {SHEET_KEYS.map((key) => {
          const s = report.sheets[key];
          return (
            <li key={key} className={`rounded-xl border px-3 py-2.5 ${s.errors ? "border-[#F2C9C4] bg-[#FDF3F2]/70" : "border-[#EFE5D2] bg-white/60"}`}>
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#5E5A52]">{s.title}</p>
              <p className="mt-0.5 text-[18px] font-medium text-[#0B0B0B]">
                {s.rows} <span className="text-[12px] font-normal text-[#5E5A52]">rows</span>
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <Badge tone="green">{s.create} new</Badge>
                <Badge tone="blue">{s.update} update</Badge>
                {s.skip ? <Badge tone="neutral">{s.skip} skip</Badge> : null}
                {s.errors ? <Badge tone="red">{s.errors} errors</Badge> : null}
              </div>
            </li>
          );
        })}
      </ul>

      {report.warnings.length ? (
        <ul className="space-y-1 rounded-xl border border-[#F5DDB0] bg-[#FDF1DA]/60 px-4 py-3 text-[12.5px] text-[#8A4B0B]">
          {report.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}

      {active ? (
        <div>
          <div role="tablist" aria-label="Preview sheet" className="flex gap-1 overflow-x-auto border-b border-[#EFE5D2]">
            {present.map((key) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={key === active}
                onClick={() => setTab(key)}
                className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] font-medium transition ${
                  key === active ? "border-[#B08D57] text-[#0B0B0B]" : "border-transparent text-[#5E5A52] hover:text-[#0B0B0B]"
                }`}
              >
                {report.sheets[key].title}
              </button>
            ))}
          </div>
          <PreviewTable report={report} sheet={active} />
        </div>
      ) : null}

      {report.total_errors ? (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[14px] font-medium text-[#A3271B]">
              {report.total_errors} error{report.total_errors === 1 ? "" : "s"} to fix
              {report.total_errors > report.errors.length ? ` (first ${report.errors.length} shown)` : ""}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter errors by sheet"
                size="sm"
                className="w-44"
                value={errorSheet}
                onChange={(v) => setErrorSheet(v || ALL)}
                options={[{ value: ALL, label: "All sheets" }, ...sheetTitles.map((t) => ({ value: t, label: t }))]}
              />
              <Button variant="secondary" onClick={downloadErrors}>
                Download error report
              </Button>
            </div>
          </div>
          <div className="max-h-[420px] overflow-auto rounded-xl border border-[#F2C9C4] bg-white/70">
            <table className="w-full min-w-[560px] text-left text-[12.5px]">
              <thead className="sticky top-0 bg-[#FDF3F2] text-[11px] uppercase tracking-[0.12em] text-[#7A2A20]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Sheet</th>
                  <th scope="col" className="px-3 py-2 font-medium">Row</th>
                  <th scope="col" className="px-3 py-2 font-medium">Column</th>
                  <th scope="col" className="px-3 py-2 font-medium">Message</th>
                </tr>
              </thead>
              <tbody>
                {errors.map((e, i) => (
                  <tr key={`${e.sheet}-${e.row}-${e.column}-${i}`} className="border-t border-[#F7E1DE] align-top">
                    <td className="px-3 py-2 whitespace-nowrap">{e.sheet}</td>
                    <td className="px-3 py-2 tabular-nums">{e.row ?? "—"}</td>
                    <td className="px-3 py-2"><code className="text-[12px]">{e.column ?? "—"}</code></td>
                    <td className="px-3 py-2 text-[#A3271B]">{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PreviewTable({ report, sheet }: { report: BulkValidationReport; sheet: BulkSheetKey }) {
  const s = report.sheets[sheet];
  if (!s.preview.length) return <p className="py-6 text-center text-[13px] text-[#5E5A52]">No data rows in this sheet.</p>;
  return (
    <div className="mt-3">
      <div className="max-h-[420px] overflow-auto rounded-xl border border-[#EFE5D2] bg-white/70">
        <table className="w-full text-left text-[12.5px]">
          <thead className="sticky top-0 bg-[#FBF8F2] text-[11px] uppercase tracking-[0.12em] text-[#5E5A52]">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Row</th>
              <th scope="col" className="px-3 py-2 font-medium">Action</th>
              {s.columns.map((c) => (
                <th key={c} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.preview.map((r) => (
              <tr key={r.row} className="border-t border-[#F3EDE1] align-top">
                <td className="px-3 py-2 tabular-nums text-[#5E5A52]">{r.row}</td>
                <td className="px-3 py-2"><Badge tone={ACTION_TONE[r.action]}>{r.action}</Badge></td>
                {s.columns.map((c) => (
                  <td key={c} className="max-w-[240px] truncate px-3 py-2" title={r.values[c] ?? ""}>
                    {r.values[c] || <span className="text-[#B9B0A0]">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {s.rows > s.preview.length ? <p className="mt-1.5 text-[12px] text-[#5E5A52]">Showing the first {s.preview.length} of {s.rows} rows.</p> : null}
    </div>
  );
}
