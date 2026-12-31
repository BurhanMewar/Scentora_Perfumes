"use client";

import { useState } from "react";
import { CheckField, DetailRows, Drawer, labelClass } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import { Alert } from "@/components/admin/ui";
import { importTranslations, selectTranslationState } from "@/slice/TranslationSlice";
import { errorMessage } from "@/slice/utils/createApiThunk";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { type CmsLanguage, type ImportTranslationsResult, TRANSLATION_IMPORT_MAX } from "@/types/i18n";

type Parsed = { entries: Record<string, string> } | { error: "invalid" | "empty" | "too_many"; count?: number };

/**
 * Reads an import file. Accepted shapes:
 *  - flat `{ "key": "value" }` (what Export downloads),
 *  - nested objects (`{ "header": { "search": "…" } }` → `header.search`),
 *  - the website's key catalogue `{ "key": { "en": "…", "ar": "…" } }` (the value for this language is taken).
 */
function parseImport(text: string, code: string): Parsed {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "invalid" };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "invalid" };
  const entries: Record<string, string> = {};
  const walk = (node: Record<string, unknown>, prefix: string) => {
    for (const [k, v] of Object.entries(node)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (typeof v === "string") entries[key] = v;
      else if (v && typeof v === "object" && !Array.isArray(v)) {
        const obj = v as Record<string, unknown>;
        // Catalogue entry ({ en, ar, … }): take this language when present, otherwise skip the key.
        if (typeof obj.en === "string" || typeof obj[code] === "string") {
          if (typeof obj[code] === "string") entries[key] = obj[code] as string;
        } else walk(obj, key);
      }
    }
  };
  walk(data as Record<string, unknown>, "");
  const count = Object.keys(entries).length;
  if (!count) return { error: "empty" };
  if (count > TRANSLATION_IMPORT_MAX) return { error: "too_many", count };
  return { entries };
}

export default function ImportDrawer({
  language,
  namespace,
  namespaceKey,
  onClose,
  onImported,
}: {
  language: CmsLanguage;
  /** Label of the area. */
  namespace: string;
  namespaceKey: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isImporting } = useAppSelector(selectTranslationState);
  const [fileName, setFileName] = useState<string | null>(null);
  const [entries, setEntries] = useState<Record<string, string> | null>(null);
  const [overwrite, setOverwrite] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportTranslationsResult | null>(null);
  const count = entries ? Object.keys(entries).length : 0;

  async function readFile(file: File | undefined) {
    setError(null);
    setResult(null);
    setEntries(null);
    setFileName(file?.name ?? null);
    if (!file) return;
    const parsed = parseImport(await file.text(), language.code);
    if ("entries" in parsed) return setEntries(parsed.entries);
    if (parsed.error === "too_many") return setError(t("translations.import.too_many", "The file has {count} keys; import at most {max} at a time.", { count: parsed.count ?? 0, max: TRANSLATION_IMPORT_MAX }));
    if (parsed.error === "empty") return setError(t("translations.import.empty", "No text values were found in this file for {language}.", { language: language.name }));
    setError(t("translations.import.invalid", "This is not a valid JSON object of keys and values."));
  }

  async function submit() {
    if (!entries) return;
    setError(null);
    const response = await dispatch(importTranslations({ language: language.code, namespace: namespaceKey, entries, overwrite }));
    if (importTranslations.fulfilled.match(response)) {
      setResult(response.payload.data);
      setEntries(null);
      onImported();
    } else setError(errorMessage(response.payload, t("translations.import.failed", "The import failed.")));
  }

  return (
    <Drawer
      open
      eyebrow={t("translations.title", "Languages & Translations")}
      title={t("translations.import.title", "Import translations")}
      onClose={onClose}
      onSubmit={result ? onClose : submit}
      submitLabel={result ? t("common.done", "Done") : t("translations.import.submit", "Import {count} keys", { count })}
      isSubmitting={isImporting}
      submitDisabled={!result && !count}
      error={error}
    >
      <DetailRows
        rows={[
          { label: t("translations.language_select", "Language"), value: <span lang={language.code}>{`${language.native_name} (${language.code})`}</span> },
          { label: t("translations.namespace_select", "Area"), value: namespace },
        ]}
      />
      {result ? (
        <Alert tone="green">
          {t("translations.import.result", "Import finished: {created} added, {updated} updated, {skipped} skipped.", { created: result.created, updated: result.updated, skipped: result.skipped })}
        </Alert>
      ) : (
        <>
          <div>
            <label htmlFor="translation-import-file" className={labelClass}>
              {t("translations.import.file", "JSON file")}
            </label>
            <input
              id="translation-import-file"
              type="file"
              accept="application/json,.json"
              onChange={(e) => void readFile(e.target.files?.[0])}
              className="block w-full rounded-xl border border-dashed border-[#D9CFBC] bg-white/70 px-3 py-3 text-[13px] file:me-3 file:rounded-lg file:border-0 file:bg-[#F6EEDD] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#8A6A35]"
            />
            <p className="mt-1 text-xs text-[#8F8676]">
              {t("translations.import.formats", "A flat { \"key\": \"value\" } file (as exported), nested objects, or the key catalogue { \"key\": { \"en\": …, \"ar\": … } }.")}
            </p>
            {fileName && count ? <p className="mt-2 text-xs font-medium text-[#1F6B3A]">{t("translations.import.ready", "{file}: {count} keys ready to import.", { file: fileName, count })}</p> : null}
          </div>
          <CheckField
            label={t("translations.import.overwrite", "Overwrite existing translations")}
            hint={t("translations.import.overwrite_hint", "Off: only missing keys are filled and existing values are kept.")}
            checked={overwrite}
            onChange={setOverwrite}
          />
        </>
      )}
    </Drawer>
  );
}
