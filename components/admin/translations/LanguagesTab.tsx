"use client";

import { useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { CheckField, Drawer, FormGrid, RowEditButton, SelectField, TextField, toNumberOrUndefined } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import Toggle from "@/components/admin/Toggle";
import { Alert, Badge, Button, Card, CardHeader, type Column, DataTable } from "@/components/admin/ui";
import { isLangCode, type Direction } from "@/i18n/config";
import {
  clearLanguageError,
  createLanguage,
  deleteLanguage,
  fetchCmsLanguages,
  selectTranslationNamespaces,
  selectTranslationState,
  updateLanguage,
} from "@/slice/TranslationSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsLanguage, NamespaceProgress } from "@/types/i18n";

const percent = (p: NamespaceProgress) => (p.total ? Math.round((p.translated / p.total) * 100) : 100);

/** One thin bar per namespace: label, translated / total. */
export function ProgressBars({ language }: { language: CmsLanguage }) {
  const t = useAdminT();
  const namespaces = useAppSelector(selectTranslationNamespaces);
  const stats = Object.entries(language.stats ?? {});
  if (!stats.length) return <span className="text-xs text-[#8F8676]">—</span>;
  const labelOf = new Map(namespaces.map((n) => [n.namespace, n.label]));
  return (
    <div className="grid min-w-[220px] gap-1.5">
      {stats.map(([ns, p]) => {
        const pct = percent(p);
        return (
          <div key={ns} className="grid grid-cols-[96px_1fr_auto] items-center gap-2 text-[11px]">
            <span className="truncate text-[#5E5A52]">{labelOf.get(ns) ?? ns}</span>
            <span
              className="relative h-1.5 overflow-hidden rounded-full bg-[#F3EBDC]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label={t("translations.progress_aria", "{namespace}: {translated} of {total} translated", { namespace: labelOf.get(ns) ?? ns, translated: p.translated, total: p.total })}
            >
              <span className={`absolute inset-y-0 start-0 rounded-full ${pct === 100 ? "bg-[#2F8F6B]" : "bg-[#B08D57]"}`} style={{ width: `${pct}%` }} />
            </span>
            <span className="tabular-nums text-[#7A7266]" dir="ltr">
              {p.translated}/{p.total}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function LanguageDrawer({ language, nextOrder, onClose }: { language: CmsLanguage | null; nextOrder: number; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isSavingLanguage, languageError } = useAppSelector(selectTranslationState);
  const isNew = !language;
  const [form, setForm] = useState({
    code: language?.code ?? "",
    name: language?.name ?? "",
    native_name: language?.native_name ?? "",
    direction: (language?.direction ?? "ltr") as Direction,
    is_default: language?.is_default ?? false,
    is_active: language?.is_active ?? true,
    display_order: String(language?.display_order ?? nextOrder),
  });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearLanguageError());
  }, [dispatch]);

  async function submit() {
    setError(null);
    const code = form.code.trim();
    if (isNew && !isLangCode(code)) return setError(t("translations.language.code_invalid", "Use a language code like en, ar, fr or pt-BR."));
    if (form.is_default && !form.is_active) return setError(t("translations.language.default_active", "The default language must be active."));
    const input = {
      name: form.name.trim(),
      native_name: form.native_name.trim(),
      direction: form.direction,
      is_default: form.is_default,
      is_active: form.is_active,
      display_order: toNumberOrUndefined(form.display_order) ?? 0,
    };
    const result = isNew ? await dispatch(createLanguage({ ...input, code })) : await dispatch(updateLanguage({ id: language.id, input }));
    if (createLanguage.fulfilled.match(result) || updateLanguage.fulfilled.match(result)) {
      void dispatch(fetchCmsLanguages());
      onClose();
    }
  }

  return (
    <Drawer
      open
      eyebrow={t("translations.languages_tab", "Languages")}
      title={isNew ? t("translations.language.new", "New language") : t("common.edit_name", "Edit {name}", { name: language.name })}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? t("translations.language.create", "Add language") : t("common.save_changes", "Save changes")}
      isSubmitting={isSavingLanguage}
      submitDisabled={!form.code.trim() || !form.name.trim() || !form.native_name.trim()}
      error={error ?? languageError}
    >
      <FormGrid>
        <TextField
          label={t("common.code", "Code")}
          required
          value={form.code}
          onChange={(v) => set({ code: v })}
          disabled={!isNew}
          placeholder="fr"
          maxLength={10}
          invalid={isNew && !!form.code.trim() && !isLangCode(form.code.trim())}
          hint={isNew ? t("translations.language.code_hint", "ISO code such as en, ar or pt-BR. It can't be changed later.") : t("translations.language.code_locked", "The code can't be changed after the language is created.")}
        />
        <TextField label={t("translations.language.display_order", "Display order")} type="number" min={0} value={form.display_order} onChange={(v) => set({ display_order: v })} />
      </FormGrid>
      <FormGrid>
        <TextField label={t("translations.language.name", "Name (in English)")} required value={form.name} onChange={(v) => set({ name: v })} placeholder="French" maxLength={100} />
        <TextField label={t("translations.language.native_name", "Native name")} required value={form.native_name} onChange={(v) => set({ native_name: v })} placeholder="Français" maxLength={100} hint={t("translations.language.native_hint", "Shown in the language menus.")} />
      </FormGrid>
      <SelectField
        label={t("translations.language.direction", "Text direction")}
        value={form.direction}
        onChange={(v) => set({ direction: v === "rtl" ? "rtl" : "ltr" })}
        options={[
          { value: "ltr", label: t("translations.direction.ltr", "Left to right (LTR)") },
          { value: "rtl", label: t("translations.direction.rtl", "Right to left (RTL)") },
        ]}
        required
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <CheckField label={t("common.active", "Active")} hint={t("translations.language.active_hint", "Visitors can choose it.")} checked={form.is_active} disabled={!!language?.is_default} onChange={(v) => set({ is_active: v })} />
        <CheckField
          label={t("translations.language.default", "Default language")}
          hint={t("translations.language.default_hint", "Source text for every other language. Only one can be default.")}
          checked={form.is_default}
          disabled={!!language?.is_default}
          onChange={(v) => set({ is_default: v, ...(v ? { is_active: true } : {}) })}
        />
      </div>
    </Drawer>
  );
}

/** Languages tab: table with progress per namespace, add / edit / activate / delete. */
export default function LanguagesTab({ can }: { can: { create: boolean; update: boolean; delete: boolean } }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { languages, isLoadingLanguages, languagesError, languageError } = useAppSelector(selectTranslationState);
  const [editing, setEditing] = useState<CmsLanguage | "new" | null>(null);
  const nextOrder = languages.reduce((max, l) => Math.max(max, l.display_order), 0) + 1;

  const toggleActive = (language: CmsLanguage, active: boolean) =>
    void dispatch(updateLanguage({ id: language.id, input: { is_active: active } })).then((r) => {
      if (updateLanguage.fulfilled.match(r)) void dispatch(fetchCmsLanguages());
    });

  const remove = (language: CmsLanguage) =>
    void dispatch(deleteLanguage(language.id)).then((r) => {
      if (deleteLanguage.fulfilled.match(r)) void dispatch(fetchCmsLanguages());
    });

  const columns: Column<CmsLanguage>[] = [
    {
      key: "language",
      header: t("translations.col.language", "Language"),
      render: (l) => (
        <span className="block">
          <span className="block text-[14px] font-medium text-[#0B0B0B]" lang={l.code} dir={l.direction}>
            {l.native_name}
          </span>
          <span className="block text-xs text-[#8F8676]">{l.name}</span>
        </span>
      ),
    },
    { key: "code", header: t("common.code", "Code"), render: (l) => <code className="rounded-md bg-[#F3EDE1] px-1.5 py-0.5 text-xs">{l.code}</code> },
    {
      key: "dir",
      header: t("translations.col.direction", "Direction"),
      render: (l) => <Badge tone={l.direction === "rtl" ? "blue" : "neutral"}>{l.direction === "rtl" ? t("translations.direction.rtl_short", "RTL") : t("translations.direction.ltr_short", "LTR")}</Badge>,
    },
    { key: "default", header: t("translations.col.default", "Default"), render: (l) => (l.is_default ? <Badge tone="gold">{t("translations.default_badge", "Default")}</Badge> : null) },
    {
      key: "active",
      header: t("common.active", "Active"),
      render: (l) => <Toggle label={t("common.active_toggle", "Active: {name}", { name: l.name })} checked={l.is_active} disabled={!can.update || l.is_default} onChange={(v) => toggleActive(l, v)} />,
    },
    { key: "order", header: t("common.order", "Order"), render: (l) => <span className="tabular-nums">{l.display_order}</span> },
    { key: "progress", header: t("translations.col.progress", "Translated"), render: (l) => <ProgressBars language={l} /> },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (l) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(l)} /> : null}
          {can.delete ? (
            l.is_default ? (
              <span className="inline-flex min-h-9 items-center px-3 text-xs text-[#B5AC9C]" title={t("translations.language.default_no_delete", "The default language can't be deleted.")}>
                {t("common.delete", "Delete")}
              </span>
            ) : (
              <ConfirmButton confirmLabel={t("translations.language.confirm_delete", "Delete with its translations")} onConfirm={() => remove(l)} />
            )
          ) : null}
        </span>
      ),
    },
  ];

  return (
    <>
      {languagesError || (!editing && languageError) ? (
        <div className="mb-4">
          <Alert>{languagesError ?? languageError}</Alert>
        </div>
      ) : null}
      <Card className="overflow-hidden">
        <CardHeader
          title={t("translations.languages_title", "Languages")}
          action={can.create ? <Button onClick={() => setEditing("new")}>{t("translations.language.add", "+ Add language")}</Button> : null}
        />
        <DataTable rows={languages} columns={columns} isLoading={isLoadingLanguages} rowKey={(l) => l.id} empty={t("translations.languages_empty", "No languages yet")} />
        <p className="border-t border-[#EFE5D2] px-5 py-3 text-xs text-[#8F8676]">
          {t("translations.languages_note", "Visitors see active languages in the language menu. Deleting a language also deletes its translations.")}
        </p>
      </Card>
      {editing ? <LanguageDrawer key={editing === "new" ? "new" : editing.id} language={editing === "new" ? null : editing} nextOrder={nextOrder} onClose={() => setEditing(null)} /> : null}
    </>
  );
}
