"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { TextField } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import type { PageBuilderCatalog, PageContent, PageDefinition, PageSettingValue } from "@/types/models";
import FieldControl from "./FieldControl";
import { type MappedErrors, ruleFor } from "./contentOps";
import { TEXTS_SELECTION } from "./SectionsPanel";

/** Right panel: the form for the selected section (built from the catalog's field definitions) or the page texts. */
export default function SettingsPanel({
  page,
  catalog,
  content,
  selected,
  errors,
  canEdit,
  onSetting,
  onText,
}: {
  page: PageDefinition;
  catalog: PageBuilderCatalog;
  content: PageContent;
  selected: string | null;
  errors: MappedErrors;
  canEdit: boolean;
  onSetting: (sectionId: string, key: string, value: PageSettingValue) => void;
  onText: (key: string, value: string) => void;
}) {
  const t = useAdminT();
  if (selected === TEXTS_SELECTION) return <TextsForm page={page} content={content} errors={errors} canEdit={canEdit} onText={onText} />;

  const section = content.sections.find((s) => s.id === selected);
  if (!section) {
    return (
      <div className="grid h-full place-items-center px-8 text-center">
        <div>
          <p className="font-[family-name:var(--font-cms-display)] text-xl text-[#0b0b0b]">{t("page_builder.settings.select", "Select a section")}</p>
          <p className="mt-2 text-sm text-[#8F8676]">
            {Object.keys(page.text_keys).length
              ? t("page_builder.settings.select_hint_texts", "Choose a section on the left to edit its content, or open Page texts for the labels.")
              : t("page_builder.settings.select_hint", "Choose a section on the left to edit its content.")}
          </p>
        </div>
      </div>
    );
  }

  const definition = catalog.sections.find((s) => s.type === section.type);
  const rule = ruleFor(page, section.type);
  const general = errors.sectionGeneral[section.id] ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-[#ece4d4] px-5 pb-4 pt-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8a6a35]">{rule?.fixed ? t("page_builder.sections.fixed", "Fixed section") : section.enabled ? t("page_builder.settings.section", "Section") : t("page_builder.settings.hidden_section", "Hidden section")}</p>
        <h2 className="mt-1 font-[family-name:var(--font-cms-display)] text-2xl text-[#0b0b0b]">{definition?.label ?? section.type}</h2>
        {definition?.description ? <p className="mt-1 text-xs leading-relaxed text-[#8F8676]">{definition.description}</p> : null}
        {general.length ? (
          <ul className="mt-3 space-y-0.5 text-xs text-[#A3271B]" role="alert">
            {general.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <fieldset disabled={!canEdit} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {definition ? (
          definition.fields.map((field) => (
            <FieldControl
              key={`${section.id}:${field.key}`}
              def={field}
              value={section.settings[field.key]}
              disabled={!canEdit}
              catalog={catalog}
              pageKey={page.key}
              errorsByPath={errors.sections[section.id]}
              onChange={(value) => onSetting(section.id, field.key, value)}
            />
          ))
        ) : (
          <p className="text-sm text-[#8F8676]">{t("page_builder.settings.unknown_type", "This section type is not in the catalog any more; it is not shown on the storefront.")}</p>
        )}
      </fieldset>
    </div>
  );
}

function TextsForm({
  page,
  content,
  errors,
  canEdit,
  onText,
}: {
  page: PageDefinition;
  content: PageContent;
  errors: MappedErrors;
  canEdit: boolean;
  onText: (key: string, value: string) => void;
}) {
  const t = useAdminT();
  const [query, setQuery] = useState("");
  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.entries(page.text_keys).filter(
      ([key, def]) => !q || key.includes(q) || def.label.toLowerCase().includes(q) || (content.texts[key] ?? def.default).toLowerCase().includes(q),
    );
  }, [page.text_keys, content.texts, query]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-[#ece4d4] px-5 pb-4 pt-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8a6a35]">{t("page_builder.labels_only", "Labels")}</p>
        <h2 className="mt-1 font-[family-name:var(--font-cms-display)] text-2xl text-[#0b0b0b]">{t("page_builder.texts.title", "Page texts")}</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#8F8676]">{t("page_builder.texts.intro", "Buttons, headings and messages on this page, exactly as the storefront shows them.")}</p>
        <label className="relative mt-3 block">
          <Search size={14} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#a39a88]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("page_builder.texts.find_placeholder", "Find a label…")}
            aria-label={t("page_builder.texts.find", "Find a label")}
            className="h-9 w-full rounded-lg border border-[#ece4d4] bg-white ps-8 pe-3 text-sm outline-none focus:border-[#b08d57]"
          />
        </label>
      </div>
      <fieldset disabled={!canEdit} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {entries.map(([key, def]) => {
          const value = content.texts[key] ?? def.default;
          const changed = value !== def.default;
          return (
            <div key={key} data-field={`texts.${key}`}>
              <TextField
                label={def.label}
                value={value}
                maxLength={def.max_length}
                invalid={Boolean(errors.texts[key])}
                hint={
                  <>
                    {def.help ? <span className="block">{def.help}</span> : null}
                    {changed ? (
                      <button type="button" className="text-[#8a6a35] underline-offset-2 hover:underline" onClick={() => onText(key, def.default)}>
                        {t("page_builder.texts.reset_to", "Reset to “{value}”", { value: def.default.length > 40 ? `${def.default.slice(0, 40)}…` : def.default })}
                      </button>
                    ) : null}
                  </>
                }
                onChange={(next) => onText(key, next)}
              />
              {errors.texts[key] ? <p className="mt-1 text-xs text-[#A3271B]">{errors.texts[key]}</p> : null}
            </div>
          );
        })}
        {!entries.length ? <p className="text-sm text-[#8F8676]">{t("page_builder.texts.no_match", "No label matches “{query}”.", { query })}</p> : null}
      </fieldset>
    </div>
  );
}
