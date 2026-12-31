"use client";

import { Copy, Download, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { saveBlob } from "@/components/admin/bulk-upload/constants";
import { useAdminT } from "@/components/admin/i18n";
import { useUnsavedChangesWarning } from "@/components/admin/page-builder/useUnsavedChangesWarning";
import { Alert, Button, Card, type Column, DataTable, SearchInput, TableCard } from "@/components/admin/ui";
import { useListPage } from "@/components/admin/useListPage";
import Select from "@/components/ui/Select";
import {
  applySavedValues,
  exportTranslations,
  fetchCmsLanguages,
  fetchMoreTranslations,
  fetchTranslations,
  saveTranslations,
  selectTranslationState,
} from "@/slice/TranslationSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { errorMessage } from "@/slice/utils/createApiThunk";
import { type CmsLanguage, GENERATED_NAMESPACES, type TranslationQuery, type TranslationRow, type TranslationStatus } from "@/types/i18n";
import ImportDrawer from "./ImportDrawer";

const PAGE_SIZE = 50;

/** Edited values not saved yet, by key (`original` = value when the row was loaded). */
type Dirty = Record<string, { value: string; original: string }>;

const placeholdersOf = (text: string | null) => [...new Set([...(text ?? "").matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];

/** Rows of one language + namespace: search, group and status filters, infinite scroll, inline editing. */
function TranslationList({
  language,
  sourceLanguage,
  namespace,
  dirty,
  onEdit,
  missingCount,
  canEdit,
}: {
  language: CmsLanguage;
  sourceLanguage: CmsLanguage | null;
  namespace: string;
  dirty: Dirty;
  onEdit: (row: TranslationRow, value: string) => void;
  missingCount: number | null;
  canEdit: boolean;
}) {
  const t = useAdminT();
  const { rows, meta, isLoadingRows, rowsError, namespaces } = useAppSelector(selectTranslationState);
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState<TranslationStatus>("all");
  const filters = useMemo(() => ({ language: language.code, namespace, group: group || undefined, status }), [language.code, namespace, group, status]);
  const { search, setSearch, scroll } = useListPage<TranslationQuery>((q) => fetchTranslations(q), { filters, limit: PAGE_SIZE, more: fetchMoreTranslations, meta });
  const groups = namespaces.find((n) => n.namespace === namespace)?.groups ?? [];
  const rtl = language.direction === "rtl";

  const columns: Column<TranslationRow>[] = [
    {
      key: "key",
      header: t("translations.col.key", "Key"),
      className: "w-[26%] align-top",
      render: (r) => (
        <span className="block min-w-0">
          <code className="block break-all text-[11px] text-[#8A6A35]" dir="ltr">
            {r.key}
          </code>
          {r.label ? <span className="mt-1 block text-xs text-[#7A7266]">{r.label}</span> : null}
        </span>
      ),
    },
    {
      key: "source",
      header: sourceLanguage ? t("translations.col.source_in", "Source ({language})", { language: sourceLanguage.native_name }) : t("translations.col.source", "Source"),
      className: "w-[32%] align-top",
      render: (r) => (
        <p className="whitespace-pre-wrap break-words text-[13px] text-[#2A2620]" dir={sourceLanguage?.direction ?? "ltr"} lang={sourceLanguage?.code}>
          {r.source || <span className="text-[#B5AC9C]">{t("translations.source_empty", "(empty)")}</span>}
        </p>
      ),
    },
    {
      key: "value",
      header: t("translations.col.translation_in", "Translation ({language})", { language: language.native_name }),
      className: "align-top",
      render: (r) => {
        const edit = dirty[r.key];
        const value = edit ? edit.value : (r.value ?? "");
        const missingPh = value.trim() ? placeholdersOf(r.source).filter((p) => !value.includes(`{${p}}`)) : [];
        const sourcePh = placeholdersOf(r.source);
        const rowsCount = Math.min(8, Math.max(2, Math.ceil(Math.max(value.length, r.source?.length ?? 0) / 55)));
        return (
          <div className="min-w-[240px]">
            <textarea
              value={value}
              rows={rowsCount}
              dir={rtl ? "rtl" : "ltr"}
              lang={language.code}
              readOnly={!canEdit}
              aria-label={t("translations.value_aria", "Translation of {key}", { key: r.key })}
              placeholder={r.value === null && !edit ? t("translations.missing_placeholder", "Missing — type the translation") : undefined}
              onChange={(e) => onEdit(r, e.target.value)}
              className={`w-full rounded-xl border bg-white/85 px-3 py-2 text-[13px] outline-none transition focus:border-[#B08D57] focus:bg-white focus:ring-2 focus:ring-[#B08D57]/15 ${
                edit ? "border-[#D9C08A] bg-[#FFFBF0]" : r.value === null ? "border-dashed border-[#E2D6BF]" : "border-[#E2D6BF]"
              }`}
            />
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {edit ? <span className="font-medium text-[#8A6A35]">{t("translations.unsaved_badge", "Unsaved")}</span> : r.value === null ? <span className="text-[#A3271B]">{t("translations.missing_badge", "Missing")}</span> : null}
              {sourcePh.length ? (
                <span className="text-[#8F8676]">
                  {t("translations.placeholders_hint", "Keep:")}{" "}
                  <span dir="ltr" className="font-mono">
                    {sourcePh.map((p) => `{${p}}`).join(" ")}
                  </span>
                </span>
              ) : null}
              {missingPh.length ? (
                <span role="alert" className="text-[#8A4B0B]">
                  {t("translations.placeholder_missing", "Missing placeholder: {names}", { names: missingPh.map((p) => `{${p}}`).join(", ") })}
                </span>
              ) : null}
              {canEdit && r.source && value !== r.source ? (
                <button type="button" onClick={() => onEdit(r, r.source ?? "")} className="ms-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[#8A6A35] hover:bg-[#F6EEDD]">
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  {t("translations.copy_source", "Copy source")}
                </button>
              ) : null}
            </div>
          </div>
        );
      },
    },
  ];

  const statusOptions: { value: TranslationStatus; label: string }[] = [
    { value: "all", label: t("translations.status.all", "All") },
    { value: "missing", label: missingCount === null ? t("translations.status.missing", "Missing") : t("translations.status.missing_count", "Missing ({count})", { count: missingCount }) },
    { value: "translated", label: t("translations.status.translated", "Translated") },
  ];

  return (
    <TableCard>
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[#ECE4D4] px-5 py-4">
        <SearchInput value={search} onChange={setSearch} placeholder={t("translations.search_placeholder", "Search keys, source or translation…")} />
        {groups.length > 1 ? (
          <Select
            aria-label={t("translations.group", "Group")}
            size="md"
            className="w-52"
            value={group}
            onChange={(v) => setGroup(v)}
            placeholder={t("translations.all_groups", "All groups")}
            clearable
            options={groups.map((g) => ({ value: g.key, label: g.label, description: t("translations.keys_count", "{count} keys", { count: g.total }) }))}
          />
        ) : null}
        <div role="radiogroup" aria-label={t("translations.status_filter", "Status")} className="inline-flex rounded-xl border border-[#E2D6BF] bg-white/70 p-1">
          {statusOptions.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={status === o.value}
              onClick={() => setStatus(o.value)}
              className={`inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium transition ${status === o.value ? "bg-[#F6EEDD] text-[#8A6A35] shadow-sm" : "text-[#5E5A52] hover:text-[#0B0B0B]"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      {rowsError ? (
        <div className="shrink-0 px-5 pt-4">
          <Alert>{rowsError}</Alert>
        </div>
      ) : null}
      <DataTable
        rows={rows}
        columns={columns}
        isLoading={isLoadingRows}
        rowKey={(r) => r.key}
        empty={status === "missing" ? t("translations.empty_missing", "Everything is translated") : t("translations.empty", "No keys match")}
        scroll={scroll}
      />
    </TableCard>
  );
}

/**
 * Translations tab: pick language + namespace, edit values inline, save in batches, import / export JSON.
 * The default language can only be edited for UI namespaces (content and page layouts are edited on the record).
 */
export default function TranslationsTab({ can }: { can: { update: boolean; create: boolean } }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { languages, namespaces, isSavingTranslations } = useAppSelector(selectTranslationState);
  const [languageCode, setLanguageCode] = useState("");
  const [namespace, setNamespace] = useState("");
  const [dirty, setDirty] = useState<Dirty>({});
  const [notice, setNotice] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [listVersion, setListVersion] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const dirtyCount = Object.keys(dirty).length;
  const canEdit = can.update || can.create;

  useUnsavedChangesWarning(dirtyCount > 0, t("translations.unsaved_leave", "You have unsaved translations. Leave without saving?"));

  const defaultLanguage = languages.find((l) => l.is_default) ?? null;
  const generated = GENERATED_NAMESPACES.includes(namespace);
  // Non-default languages first; the default only where its text is edited here (UI namespaces).
  const languageChoices = useMemo(
    () => [...languages.filter((l) => !l.is_default), ...languages.filter((l) => l.is_default && !generated)],
    [languages, generated],
  );

  // First visit: first non-default language and the first namespace (adjusted during render, not in an effect).
  const effectiveNamespace = namespace || namespaces[0]?.namespace || "";
  const effectiveLanguage = languageChoices.some((l) => l.code === languageCode) ? languageCode : (languageChoices[0]?.code ?? "");
  if (effectiveNamespace !== namespace) setNamespace(effectiveNamespace);
  if (effectiveLanguage !== languageCode) setLanguageCode(effectiveLanguage);

  const language = languages.find((l) => l.code === languageCode) ?? null;
  const stats = language?.stats?.[namespace];
  const missingCount = stats ? Math.max(0, stats.total - stats.translated) : null;

  const confirmDiscard = () => !dirtyCount || window.confirm(t("translations.discard_confirm", "Discard {count} unsaved changes?", { count: dirtyCount }));
  const switchTo = (patch: { language?: string; namespace?: string }) => {
    if (!confirmDiscard()) return;
    setDirty({});
    setNotice(null);
    if (patch.language !== undefined) setLanguageCode(patch.language);
    if (patch.namespace !== undefined) setNamespace(patch.namespace);
  };

  const onEdit = (row: TranslationRow, value: string) =>
    setDirty((d) => {
      const original = d[row.key]?.original ?? row.value ?? "";
      const next = { ...d };
      if (value === original) delete next[row.key];
      else next[row.key] = { value, original };
      return next;
    });

  async function save() {
    if (!language || !dirtyCount) return;
    setNotice(null);
    const entries = Object.entries(dirty).map(([key, d]) => ({ key, value: d.value }));
    const result = await dispatch(saveTranslations({ language: language.code, namespace, entries }));
    if (saveTranslations.fulfilled.match(result)) {
      dispatch(applySavedValues(entries));
      setDirty({});
      const r = result.payload.data;
      setNotice({ tone: "green", text: t("translations.saved", "Saved: {created} added, {updated} updated, {deleted} removed.", { created: r.created, updated: r.updated, deleted: r.deleted }) });
      void dispatch(fetchCmsLanguages());
    } else {
      setNotice({ tone: "red", text: errorMessage(result.payload, t("translations.save_failed", "The translations could not be saved.")) });
    }
  }

  async function exportJson() {
    if (!language) return;
    setIsExporting(true);
    setNotice(null);
    const result = await dispatch(exportTranslations({ language: language.code, namespace }));
    setIsExporting(false);
    if (exportTranslations.fulfilled.match(result)) {
      const blob = new Blob([`${JSON.stringify(result.payload.data ?? {}, null, 2)}\n`], { type: "application/json" });
      saveBlob(blob, `scentub-${namespace}-${language.code}.json`);
    } else {
      setNotice({ tone: "red", text: errorMessage(result.payload, t("translations.export_failed", "The export failed.")) });
    }
  }

  const nsOptions = namespaces.map((n) => ({ value: n.namespace, label: n.label, description: t("translations.keys_count", "{count} keys", { count: n.total }) }));
  const langOptions = languageChoices.map((l) => ({
    value: l.code,
    label: l.native_name === l.name ? l.name : `${l.native_name} · ${l.name}`,
    description: [l.is_default ? t("translations.default_badge", "Default") : null, l.is_active ? null : t("common.inactive", "Inactive"), l.code].filter(Boolean).join(" · "),
  }));

  return (
    <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
      <Card className="shrink-0 px-5 py-4">
        <div className="flex flex-wrap items-end gap-3">
          <Select
            label={t("translations.language_select", "Language")}
            className="w-60 text-sm"
            value={languageCode}
            onChange={(v) => v && v !== languageCode && switchTo({ language: v })}
            options={langOptions}
            searchable={false}
          />
          <Select
            label={t("translations.namespace_select", "Area")}
            className="w-60 text-sm"
            value={namespace}
            onChange={(v) => v && v !== namespace && switchTo({ namespace: v })}
            options={nsOptions}
            searchable={false}
          />
          <div className="ms-auto flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => void exportJson()} disabled={!language || isExporting}>
              <Download className="h-4 w-4" aria-hidden="true" />
              {isExporting ? t("translations.exporting", "Exporting…") : t("translations.export_button", "Export JSON")}
            </Button>
            {canEdit ? (
              <Button variant="secondary" onClick={() => (confirmDiscard() ? (setDirty({}), setImportOpen(true)) : undefined)} disabled={!language}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                {t("translations.import_button", "Import JSON")}
              </Button>
            ) : null}
            {canEdit ? (
              <Button onClick={() => void save()} disabled={!dirtyCount || isSavingTranslations}>
                {isSavingTranslations ? t("common.saving", "Saving…") : t("translations.save_count", "Save changes ({count})", { count: dirtyCount })}
              </Button>
            ) : null}
          </div>
        </div>
        {language && generated ? (
          <p className="mt-3 text-xs text-[#8F8676]">{t("translations.generated_hint", "These keys come from your catalogue and pages; the source text is edited on the record itself.")}</p>
        ) : null}
        {language?.is_default ? <p className="mt-3 text-xs text-[#8A4B0B]">{t("translations.default_hint", "You are editing the default language: it is the source text for every other language.")}</p> : null}
        {notice ? (
          <div className="mt-3">
            <Alert tone={notice.tone}>{notice.text}</Alert>
          </div>
        ) : null}
      </Card>

      {language && namespace ? (
        <TranslationList
          key={`${language.code}|${namespace}|${listVersion}`}
          language={language}
          sourceLanguage={defaultLanguage && defaultLanguage.code !== language.code ? defaultLanguage : null}
          namespace={namespace}
          dirty={dirty}
          onEdit={onEdit}
          missingCount={missingCount}
          canEdit={canEdit}
        />
      ) : (
        <Card className="px-5 py-10 text-center text-[13px] text-[#5E5A52]">
          {languages.length && namespaces.length ? t("translations.pick", "Choose a language and an area to start.") : t("translations.no_languages", "Add a second language to start translating.")}
        </Card>
      )}

      {importOpen && language ? (
        <ImportDrawer
          language={language}
          namespace={namespaces.find((n) => n.namespace === namespace)?.label ?? namespace}
          namespaceKey={namespace}
          onClose={() => setImportOpen(false)}
          onImported={() => {
            setListVersion((v) => v + 1);
            void dispatch(fetchCmsLanguages());
          }}
        />
      ) : null}
    </div>
  );
}
