"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useEffect, useId } from "react";
import { Field, inputClass, labelClass, SelectField, TextArea, TextField } from "@/components/admin/form";
import { type Msg, msg, tm, useAdminT } from "@/components/admin/i18n";
import ImageUploadField from "@/components/admin/ImageUploadField";
import Toggle from "@/components/admin/Toggle";
import { fetchBrands, fetchCategories, fetchCollections, selectBrands, selectCategories, selectCollections } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageBuilderCatalog, PageFieldDefinition, PageLink, PageProductSource, PageSettings, PageSettingValue } from "@/types/models";

/** Small square icon button used by repeaters. */
export function IconButton({ label, onClick, disabled, children, tone = "muted" }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; tone?: "muted" | "danger" }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-md transition disabled:cursor-not-allowed disabled:opacity-30 ${
        tone === "danger" ? "text-[#A3271B] hover:bg-[#FDF3F2]" : "text-[#6b6458] hover:bg-[#FBF8F2] hover:text-[#0b0b0b]"
      }`}
    >
      {children}
    </button>
  );
}

function ErrorText({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <ul className="mt-1.5 space-y-0.5 text-xs text-[#A3271B]" role="alert">
      {errors.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

const asString = (value: PageSettingValue | undefined) => (typeof value === "string" ? value : "");
const asLink = (value: PageSettingValue | undefined): PageLink => {
  if (value && typeof value === "object" && !Array.isArray(value) && "href" in value) return { label: String((value as PageLink).label ?? ""), href: String((value as PageLink).href ?? "") };
  return { label: "", href: "" };
};
const asArray = <T,>(value: PageSettingValue | undefined): T[] => (Array.isArray(value) ? (value as unknown as T[]) : []);

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function hintOf(def: PageFieldDefinition, extra?: string) {
  const parts = [def.help, extra].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

// ---- link ---------------------------------------------------------------------------------------------

function LinkInputs({ value, onChange, disabled, compact }: { value: PageLink; onChange: (v: PageLink) => void; disabled?: boolean; compact?: boolean }) {
  const t = useAdminT();
  return (
    <div className={`grid gap-2 ${compact ? "grid-cols-[1fr_1.3fr]" : "sm:grid-cols-[1fr_1.3fr]"}`}>
      <input aria-label={t("page_builder.field.link_label", "Label")} placeholder={t("page_builder.field.link_label", "Label")} value={value.label} disabled={disabled} onChange={(e) => onChange({ ...value, label: e.target.value })} className={inputClass} />
      <input aria-label={t("page_builder.field.link_href", "Link")} placeholder={t("page_builder.field.link_href_placeholder", "/shop or https://…")} dir="ltr" value={value.href} disabled={disabled} onChange={(e) => onChange({ ...value, href: e.target.value })} className={inputClass} />
    </div>
  );
}

function LinkListInput({ def, value, onChange, disabled }: { def: PageFieldDefinition; value: PageLink[]; onChange: (v: PageLink[]) => void; disabled?: boolean }) {
  const t = useAdminT();
  const max = def.max_items ?? 12;
  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <LinkInputs compact value={item} disabled={disabled} onChange={(next) => onChange(value.map((v, j) => (j === i ? next : v)))} />
          </div>
          <IconButton label={t("page_builder.sections.move_up", "Move up")} disabled={disabled || i === 0} onClick={() => onChange(move(value, i, i - 1))}>
            <ArrowUp size={14} />
          </IconButton>
          <IconButton label={t("page_builder.sections.move_down", "Move down")} disabled={disabled || i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))}>
            <ArrowDown size={14} />
          </IconButton>
          <IconButton label={t("page_builder.field.remove_link", "Remove link")} tone="danger" disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <Trash2 size={14} />
          </IconButton>
        </div>
      ))}
      <button
        type="button"
        disabled={disabled || value.length >= max}
        onClick={() => onChange([...value, { label: "", href: "" }])}
        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#8a6a35] hover:text-[#0b0b0b] disabled:opacity-40"
      >
        <Plus size={13} /> {t("page_builder.field.add_link", "Add link")} {value.length ? `(${value.length}/${max})` : ""}
      </button>
    </div>
  );
}

// ---- product_source -----------------------------------------------------------------------------------

const SOURCE_LABELS: Record<string, Msg> = {
  best_sellers: msg("page_builder.source.best_sellers", "Best sellers"),
  featured: msg("page_builder.source.featured", "Featured products"),
  newest: msg("page_builder.source.newest", "Newest arrivals"),
  category: msg("page_builder.source.category", "A category"),
  brand: msg("page_builder.source.brand", "A brand"),
  collection: msg("page_builder.source.collection", "A collection"),
  related: msg("page_builder.source.related", "Related to the product being viewed"),
};

/** Label of the item picker once a category / brand / collection source is chosen. */
const SLUG_LABELS: Record<string, Msg> = {
  category: msg("page_builder.source.pick_category", "Category"),
  brand: msg("page_builder.source.pick_brand", "Brand"),
  collection: msg("page_builder.source.pick_collection", "Collection"),
};

function ProductSourceInput({
  value,
  onChange,
  disabled,
  catalog,
  pageKey,
}: {
  value: PageProductSource;
  onChange: (v: PageProductSource) => void;
  disabled?: boolean;
  catalog: PageBuilderCatalog;
  pageKey: string;
}) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategories);
  const brands = useAppSelector(selectBrands);
  const collections = useAppSelector(selectCollections);
  const source = catalog.product_sources.find((s) => s.value === value.source);
  const needsSlug = source?.needs_slug ?? false;

  useEffect(() => {
    if (value.source === "category" && !categories.length) void dispatch(fetchCategories());
    if (value.source === "brand" && !brands.length) void dispatch(fetchBrands());
    if (value.source === "collection" && !collections.length) void dispatch(fetchCollections());
  }, [dispatch, value.source, categories.length, brands.length, collections.length]);

  const sourceOptions = catalog.product_sources
    .filter((s) => !s.pages || s.pages.includes(pageKey))
    .map((s) => ({ value: s.value, label: SOURCE_LABELS[s.value] ? tm(t, SOURCE_LABELS[s.value]) : s.value }));
  const slugOptions = (value.source === "category" ? categories : value.source === "brand" ? brands : value.source === "collection" ? collections : []).map((row) => ({
    value: row.slug,
    label: row.name,
    depth: "parent_category_id" in row && row.parent_category_id ? 1 : 0,
  }));
  const { PRODUCT_LIMIT_MIN: min, PRODUCT_LIMIT_MAX: max } = catalog.limits;

  return (
    <div className="space-y-3 rounded-lg border border-[#ECE4D4] bg-[#FBF8F2]/60 p-3">
      <SelectField
        label={t("page_builder.field.source", "Source")}
        value={value.source}
        disabled={disabled}
        options={sourceOptions}
        onChange={(next) => onChange({ ...value, source: (next || "best_sellers") as PageProductSource["source"], slug: null })}
      />
      {needsSlug ? (
        <SelectField
          label={SLUG_LABELS[value.source] ? tm(t, SLUG_LABELS[value.source]) : t("page_builder.field.item", "Item")}
          value={value.slug ?? ""}
          disabled={disabled}
          placeholder={t("page_builder.field.choose", "Choose…")}
          required
          searchable
          options={slugOptions}
          onChange={(next) => onChange({ ...value, slug: next || null })}
        />
      ) : null}
      <TextField
        label={t("page_builder.field.how_many", "How many")}
        type="number"
        min={min}
        value={String(value.limit ?? "")}
        disabled={disabled}
        hint={`${min}–${max}`}
        onChange={(next) => onChange({ ...value, limit: next === "" ? min : Math.max(min, Math.min(max, Math.round(Number(next)) || min)) })}
      />
    </div>
  );
}

// ---- list (repeater) ----------------------------------------------------------------------------------

/** Starting value of a required colour in a newly added repeater item (the brand gold). */
const NEW_ITEM_COLOR = "#B08D57";

function ListInput({
  def,
  value,
  onChange,
  disabled,
  catalog,
  pageKey,
  errorsByPath,
  path,
}: {
  def: PageFieldDefinition;
  value: PageSettings[];
  onChange: (v: PageSettings[]) => void;
  disabled?: boolean;
  catalog: PageBuilderCatalog;
  pageKey: string;
  errorsByPath?: Record<string, string>;
  path: string;
}) {
  const t = useAdminT();
  const max = def.max_items ?? catalog.limits.LIST_MAX_ITEMS;
  const fields = def.item_fields ?? [];
  const min = def.min_items ?? 0;
  const blankValue = (f: PageFieldDefinition): PageSettingValue => {
    if (f.kind === "link_list" || f.kind === "list") return [];
    if (f.kind === "boolean") return false;
    if (f.kind === "number") return null;
    if (f.kind === "select") return f.options?.[0]?.value ?? null;
    if (f.kind === "color") return f.required ? NEW_ITEM_COLOR : "";
    return "";
  };
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, blankValue(f)])) as PageSettings;
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-lg border border-[#ECE4D4] bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-[#ECE4D4] px-3 py-1.5">
            <span className="truncate text-xs font-medium uppercase tracking-[0.14em] text-[#8a6a35]">
              {i + 1}. {String(item[fields[0]?.key] ?? "") || t("page_builder.field.item", "Item")}
            </span>
            <div className="flex">
              <IconButton label={t("page_builder.sections.move_up", "Move up")} disabled={disabled || i === 0} onClick={() => onChange(move(value, i, i - 1))}>
                <ArrowUp size={14} />
              </IconButton>
              <IconButton label={t("page_builder.sections.move_down", "Move down")} disabled={disabled || i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))}>
                <ArrowDown size={14} />
              </IconButton>
              <IconButton label={t("page_builder.field.remove_item", "Remove item")} tone="danger" disabled={disabled || value.length <= min} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 size={14} />
              </IconButton>
            </div>
          </div>
          <div className="space-y-3 p-3">
            {fields.map((field) => (
              <FieldControl
                key={field.key}
                def={field}
                value={item[field.key]}
                disabled={disabled}
                catalog={catalog}
                pageKey={pageKey}
                errorsByPath={errorsByPath}
                path={`${path}[${i}].${field.key}`}
                onChange={(next) => onChange(value.map((v, j) => (j === i ? { ...v, [field.key]: next } : v)))}
              />
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        disabled={disabled || value.length >= max}
        onClick={() => onChange([...value, blank()])}
        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#8a6a35] hover:text-[#0b0b0b] disabled:opacity-40"
      >
        <Plus size={13} /> {t("page_builder.field.add_named", "Add {name}", { name: def.label.toLowerCase().replace(/s$/, "") })} {value.length ? `(${value.length}/${max})` : ""}
      </button>
    </div>
  );
}

// ---- the control --------------------------------------------------------------------------------------

/** Errors for `path` and anything below it. */
function errorsFor(errorsByPath: Record<string, string> | undefined, path: string) {
  if (!errorsByPath) return [];
  return Object.entries(errorsByPath)
    .filter(([p]) => p === path || p.startsWith(`${path}.`) || p.startsWith(`${path}[`))
    .map(([p, message]) => (p === path ? message : `${p.slice(path.length).replace(/^\./, "")}: ${message}`));
}

/**
 * One editor control per catalog field kind. `path` is the settings path (e.g. "columns[0].title") used to
 * show the server's validation message under the right control.
 */
export default function FieldControl({
  def,
  value,
  onChange,
  disabled,
  catalog,
  pageKey,
  errorsByPath,
  path = def.key,
}: {
  def: PageFieldDefinition;
  value: PageSettingValue | undefined;
  onChange: (value: PageSettingValue) => void;
  disabled?: boolean;
  catalog: PageBuilderCatalog;
  pageKey: string;
  errorsByPath?: Record<string, string>;
  path?: string;
}) {
  const t = useAdminT();
  const id = useId();
  const errors = def.kind === "list" ? errorsFor(errorsByPath, path).filter((e) => !/^\[\d+\]\./.test(e)) : errorsFor(errorsByPath, path);
  const invalid = errors.length > 0;
  const label = `${def.label}${def.required ? " *" : ""}`;
  const maxLength = def.max_length ?? catalog.limits.STRING_MAX_LENGTH[def.kind];
  const str = asString(value);
  const counter = maxLength && str.length > maxLength * 0.8 ? `${str.length}/${maxLength}` : undefined;

  let control: React.ReactNode;
  switch (def.kind) {
    case "text":
    case "url":
      control = (
        <TextField
          label={label}
          value={str}
          invalid={invalid}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={def.kind === "url" ? t("page_builder.field.url_placeholder", "/shop, #faq, https://…") : undefined}
          hint={hintOf(def, counter)}
          onChange={(next) => onChange(next)}
        />
      );
      break;
    case "textarea":
      control = <TextArea label={label} value={str} rows={3} hint={hintOf(def, counter)} onChange={(next) => onChange(next)} />;
      break;
    case "richtext":
      control = (
        <TextArea
          label={label}
          value={str}
          rows={9}
          mono
          hint={hintOf(def, t("page_builder.field.markdown_hint", "Markdown: **bold**, *italic*, - lists, ## headings, [link](/shop). Simple HTML also works."))}
          onChange={(next) => onChange(next)}
        />
      );
      break;
    case "image":
      control = (
        <ImageUploadField
          label={label}
          value={str}
          disabled={disabled}
          invalid={invalid}
          hint={hintOf(def, t("page_builder.field.image_hint", "Upload an image, or paste a URL or a site path like /images/Perfume/12.webp."))}
          onChange={(next) => onChange(next)}
        />
      );
      break;
    case "color":
      control = (
        <Field label={label} htmlFor={id} hint={hintOf(def)}>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={t("page_builder.field.color_picker", "{label} picker", { label: def.label })}
              value={/^#[0-9a-f]{6}$/i.test(str) ? str : "#b08d57"}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-[#D9CFBC] bg-white p-1"
            />
            <input id={id} value={str} disabled={disabled} placeholder="#B08D57" onChange={(e) => onChange(e.target.value)} className={inputClass} />
          </div>
        </Field>
      );
      break;
    case "number":
      control = (
        <TextField
          label={label}
          type="number"
          value={typeof value === "number" ? String(value) : ""}
          min={def.min}
          invalid={invalid}
          disabled={disabled}
          hint={hintOf(def, def.min !== undefined && def.max !== undefined ? `${def.min}–${def.max}` : undefined)}
          onChange={(next) => onChange(next === "" ? null : Math.round(Number(next)))}
        />
      );
      break;
    case "boolean":
      control = (
        <div className="flex items-start justify-between gap-4 rounded-lg border border-[#ECE4D4] px-3 py-2.5">
          <span className="text-sm">
            <span className="block text-[#0b0b0b]">{def.label}</span>
            {def.help ? <span className="mt-0.5 block text-xs text-[#8F8676]">{def.help}</span> : null}
          </span>
          <Toggle checked={value === true} disabled={disabled} label={def.label} onChange={(next) => onChange(next)} />
        </div>
      );
      break;
    case "select":
      control = (
        <SelectField
          label={label}
          value={str || def.options?.[0]?.value || ""}
          disabled={disabled}
          options={(def.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
          hint={hintOf(def)}
          onChange={(next) => onChange(next || def.options?.[0]?.value || null)}
        />
      );
      break;
    case "link":
      control = (
        <div className="text-sm">
          <span className={labelClass}>{label}</span>
          <LinkInputs value={asLink(value)} disabled={disabled} onChange={(next) => onChange(next.label || next.href ? next : null)} />
          {def.help ? <p className="mt-1 text-xs text-[#8F8676]">{def.help}</p> : <p className="mt-1 text-xs text-[#8F8676]">{t("page_builder.field.link_empty_hint", "Leave both empty to hide it.")}</p>}
        </div>
      );
      break;
    case "link_list":
      control = (
        <div className="text-sm">
          <span className={labelClass}>{label}</span>
          <LinkListInput def={def} value={asArray<PageLink>(value)} disabled={disabled} onChange={(next) => onChange(next)} />
          {def.help ? <p className="mt-1 text-xs text-[#8F8676]">{def.help}</p> : null}
        </div>
      );
      break;
    case "product_source": {
      const current = value && typeof value === "object" && !Array.isArray(value) && "source" in value ? (value as PageProductSource) : { source: "best_sellers" as const, slug: null, limit: 4 };
      control = (
        <div className="text-sm">
          <span className={labelClass}>{label}</span>
          <ProductSourceInput value={current} disabled={disabled} catalog={catalog} pageKey={pageKey} onChange={(next) => onChange(next)} />
        </div>
      );
      break;
    }
    case "list":
      control = (
        <div className="text-sm">
          <span className={labelClass}>{label}</span>
          <ListInput
            def={def}
            value={asArray<PageSettings>(value)}
            disabled={disabled}
            catalog={catalog}
            pageKey={pageKey}
            errorsByPath={errorsByPath}
            path={path}
            onChange={(next) => onChange(next)}
          />
        </div>
      );
      break;
    default:
      control = <p className="text-xs text-[#8F8676]">{t("page_builder.field.unsupported", "Unsupported field “{kind}”.", { kind: def.kind })}</p>;
  }

  return (
    <div data-field={path}>
      {control}
      <ErrorText errors={errors} />
    </div>
  );
}
