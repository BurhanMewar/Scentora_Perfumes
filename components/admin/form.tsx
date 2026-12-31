"use client";

import { type FormEvent, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import Select, { type SelectOption } from "@/components/ui/Select";
import { useAdminT } from "./i18n";
import { Alert, Button } from "./ui";

/** Shared CMS form controls (labels, inputs, chips, multi-select, drawer) and value helpers. */

export const inputClass =
  "h-10 w-full rounded-xl border border-[#E2D6BF] bg-white/85 px-3 text-[13px] text-[#0B0B0B] outline-none transition focus:border-[#B08D57] focus:bg-white focus:ring-2 focus:ring-[#B08D57]/15 disabled:bg-[#F7F3EA] disabled:text-[#8F8676]";
export const labelClass = "mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]";

// ------------------------------------------------------------------ value helpers

/** "" → undefined (create payloads: leave the field out). */
export const blankToUndefined = (value: string) => (value.trim() === "" ? undefined : value.trim());
/** "" → null (update payloads: clear the stored value). */
export const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());
/** Optional numeric input → number | undefined. */
export const toNumberOrUndefined = (value: string) => (value.trim() === "" || Number.isNaN(Number(value)) ? undefined : Number(value));

/** http(s) URL or a site-relative path like `/images/Perfume/1.webp` (what the API accepts for images). */
export function isImageUrl(value: string) {
  const v = value.trim();
  if (!v) return false;
  if (v.startsWith("/")) return !v.startsWith("//") && !/[\s\\]/.test(v) && !/(^|\/)\.\.(\/|$)/.test(v);
  try {
    const url = new URL(v);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** ISO → value for <input type="datetime-local"> in the browser's time zone. */
export function toDateTimeInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value → ISO string (or null when empty). */
export const fromDateTimeInput = (value: string) => (value ? new Date(value).toISOString() : null);

/** Category lookup → dropdown options in tree order, children indented with `depth`. */
export function categoryTree(rows: { id: string; name: string; parent_category_id: string | null }[]): SelectOption[] {
  const ids = new Set(rows.map((r) => r.id));
  const out: SelectOption[] = [];
  const walk = (parent: string | null, depth: number, seen: Set<string>) => {
    for (const row of rows.filter((r) => (r.parent_category_id && ids.has(r.parent_category_id) ? r.parent_category_id : null) === parent)) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      out.push({ value: row.id, label: row.name, depth });
      walk(row.id, depth + 1, seen);
    }
  };
  walk(null, 0, new Set());
  return out;
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// ------------------------------------------------------------------ fields

export function Field({ label, hint, children, className = "", htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={`text-sm ${className}`}>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-[#8F8676]">{hint}</p> : null}
    </div>
  );
}

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  hint?: ReactNode;
  className?: string;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  step?: string;
  inputMode?: "text" | "numeric" | "decimal" | "email" | "url";
  invalid?: boolean;
  autoComplete?: string;
};

export function TextField({ label, value, onChange, hint, className, invalid, ...rest }: TextFieldProps) {
  const id = useId();
  return (
    <Field label={label} hint={hint} className={className} htmlFor={id}>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={`${inputClass} ${invalid ? "border-[#D9534F]" : ""}`}
        {...rest}
      />
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 4,
  hint,
  className,
  required,
  placeholder,
  mono,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  hint?: ReactNode;
  className?: string;
  required?: boolean;
  placeholder?: string;
  mono?: boolean;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} className={className} htmlFor={id}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border border-[#E2D6BF] bg-white/85 px-3 py-2 text-[13px] outline-none transition focus:border-[#B08D57] focus:bg-white focus:ring-2 focus:ring-[#B08D57]/15 ${mono ? "font-mono text-[12px]" : ""}`}
      />
    </Field>
  );
}

/** Labelled single-choice dropdown (the project-wide `Select`). With a placeholder and not required, it can be cleared back to "". */
export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  hint,
  className,
  required,
  disabled,
  searchable,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  hint?: ReactNode;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
}) {
  return (
    <Select
      label={label}
      hint={hint}
      className={`text-sm ${className ?? ""}`}
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      required={required}
      disabled={disabled}
      searchable={searchable}
      clearable={placeholder !== undefined && !required}
    />
  );
}

/** Labelled multi-choice dropdown (checkbox rows in the shared `Select` popup). */
export function MultiSelectField({ label, value, onChange, options, placeholder, hint, className }: { label: string; value: string[]; onChange: (value: string[]) => void; options: SelectOption[]; placeholder?: string; hint?: ReactNode; className?: string }) {
  const t = useAdminT();
  return <Select multiple label={label} hint={hint} className={`text-sm ${className ?? ""}`} value={value} onChange={onChange} options={options} placeholder={placeholder ?? t("common.none_selected", "None selected")} clearable />;
}

/** Labelled checkbox row (for boolean flags inside forms). */
export function CheckField({ label, checked, onChange, hint, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return (
    <label className={`flex min-h-10 cursor-pointer items-start gap-3 rounded-xl border border-[#EFE5D2] bg-white/70 px-3 py-2.5 text-[13px] transition hover:border-[#D9C08A] ${disabled ? "opacity-50" : ""}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#8A6A35]" />
      <span>
        <span className="block font-medium text-[#0B0B0B]">{label}</span>
        {hint ? <span className="block text-xs text-[#8F8676]">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Free-text list edited as chips: Enter or comma adds, × removes. */
export function ChipsInput({ label, values, onChange, placeholder, hint }: { label: string; values: string[]; onChange: (values: string[]) => void; placeholder?: string; hint?: ReactNode }) {
  const t = useAdminT();
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean)
      .filter((p) => !values.some((v) => v.toLowerCase() === p.toLowerCase()));
    if (parts.length) onChange([...values, ...parts]);
    setDraft("");
  };
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-[#E2D6BF] bg-white/85 px-2 py-1.5 focus-within:border-[#B08D57]">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-[#F6EEDD] py-0.5 ps-2.5 pe-1 text-xs text-[#7A5A28]">
            {v}
            <button type="button" aria-label={t("common.remove_item", "Remove {name}", { name: v })} onClick={() => onChange(values.filter((x) => x !== v))} className="grid h-5 w-5 place-items-center rounded-full hover:bg-[#EADBBE]">
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !draft && values.length) onChange(values.slice(0, -1));
          }}
          onBlur={add}
          placeholder={values.length ? "" : (placeholder ?? t("common.chips_placeholder", "Type and press Enter"))}
          className="h-7 min-w-[120px] flex-1 bg-transparent px-1 text-sm outline-none"
        />
      </div>
    </Field>
  );
}

/** Searchable checkbox list for picking many records (collections, products, customers…). */
export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  hint,
  emptyText,
  maxHeight = 240,
}: {
  label: string;
  options: { value: string; label: string; sub?: string }[];
  selected: string[];
  onChange: (values: string[]) => void;
  hint?: ReactNode;
  emptyText?: string;
  maxHeight?: number;
}) {
  const t = useAdminT();
  const [query, setQuery] = useState("");
  const set = useMemo(() => new Set(selected), [selected]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.sub ?? ""}`.toLowerCase().includes(q)) : options;
  }, [options, query]);
  const toggle = (value: string) => onChange(set.has(value) ? selected.filter((v) => v !== value) : [...selected, value]);

  return (
    <div className="text-sm">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className={labelClass + " mb-0"}>{label}</span>
        <span className="text-xs text-[#8F8676]">
          {t("common.selected_count", "{count} selected", { count: selected.length })}
          {selected.length ? (
            <button type="button" onClick={() => onChange([])} className="ms-2 text-[#8A6A35] hover:underline">
              {t("common.clear", "Clear")}
            </button>
          ) : null}
        </span>
      </div>
      <div className="rounded-xl border border-[#E2D6BF] bg-white/85">
        {options.length > 6 ? (
          <input
            type="search"
            aria-label={t("common.filter_label", "Filter {label}", { label })}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("common.filter_placeholder", "Filter…")}
            className="h-9 w-full rounded-t-lg border-b border-[#ECE4D4] px-3 text-sm outline-none"
          />
        ) : null}
        <ul className="overflow-y-auto py-1" style={{ maxHeight }}>
          {filtered.length ? (
            filtered.map((o) => (
              <li key={o.value}>
                <label className="flex min-h-9 cursor-pointer items-center gap-3 px-3 py-1.5 hover:bg-[#FDFBF7]">
                  <input type="checkbox" checked={set.has(o.value)} onChange={() => toggle(o.value)} className="h-4 w-4 accent-[#8A6A35]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{o.label}</span>
                    {o.sub ? <span className="block truncate text-xs text-[#8F8676]">{o.sub}</span> : null}
                  </span>
                </label>
              </li>
            ))
          ) : (
            <li className="px-3 py-3 text-xs text-[#8F8676]">{emptyText ?? t("common.nothing_to_choose", "Nothing to choose from")}</li>
          )}
        </ul>
      </div>
      {hint ? <p className="mt-1 text-xs text-[#8F8676]">{hint}</p> : null}
    </div>
  );
}

/** Small preview for an image URL (absolute or site-relative). */
export function ImagePreview({ src, className = "h-16 w-16" }: { src: string; className?: string }) {
  const t = useAdminT();
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || !isImageUrl(src) || failed === src) {
    return <span className={`grid shrink-0 place-items-center rounded-lg bg-[#F3EDE1] text-[10px] uppercase tracking-wider text-[#8F8676] ${className}`}>{src && failed === src ? t("common.image_broken", "Broken") : t("common.no_image", "No image")}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" onError={() => setFailed(src)} className={`shrink-0 rounded-lg border border-[#ECE4D4] object-cover ${className}`} />;
}

// ------------------------------------------------------------------ drawer

/**
 * Centred ivory modal used for every CMS create/edit form (header and footer fixed, body scrolls).
 * Closes on Escape or backdrop click.
 * Pass `onSubmit` to render it as a <form> with a sticky Save / Cancel footer.
 */
export function Drawer({
  open,
  title,
  eyebrow,
  onClose,
  onSubmit,
  submitLabel,
  isSubmitting,
  submitDisabled,
  error,
  children,
  footerExtra,
  wide,
}: {
  open: boolean;
  title: string;
  eyebrow?: string;
  onClose: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  error?: string | null;
  children: ReactNode;
  footerExtra?: ReactNode;
  wide?: boolean;
}) {
  const t = useAdminT();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = panelRef.current?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea, button");
    focusable?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const body = (
    <>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-7 py-6">
        {error ? <Alert>{error}</Alert> : null}
        {children}
      </div>
      {onSubmit ? (
        <div className="flex shrink-0 items-center justify-between gap-3 rounded-b-3xl border-t border-[#EFE5D2] bg-[#FBF7EF]/90 px-7 py-4">
          <div>{footerExtra}</div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting || submitDisabled}>
              {isSubmitting ? t("common.saving", "Saving…") : (submitLabel ?? t("common.save", "Save"))}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 font-[family-name:var(--font-cms-body)] sm:p-6">
      <button type="button" aria-label={t("common.close", "Close")} tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[#3A2E1C]/25 backdrop-blur-[6px]" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`cms-glass cms-glass-strong relative flex max-h-[calc(100vh-24px)] w-full flex-col rounded-3xl text-[13px] sm:max-h-[calc(100vh-48px)] ${wide ? "max-w-3xl" : "max-w-xl"}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#EFE5D2] px-7 pb-4 pt-6">
          <div className="min-w-0">
            {eyebrow ? <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8A6A35]">{eyebrow}</p> : null}
            <h2 className="mt-1 truncate font-[family-name:var(--font-cms-display)] text-[1.6rem] leading-tight text-[#0B0B0B]">
              {title}
              <span className="text-[#B08D57]">.</span>
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t("common.close", "Close")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#EFE5D2] bg-white text-lg text-[#5E5A52] transition hover:border-[#B08D57] hover:text-[#0B0B0B]">
            ×
          </button>
        </div>
        {onSubmit ? (
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            {body}
          </form>
        ) : (
          body
        )}
      </div>
    </div>
  );
}

/** Label / value rows separated by hairlines (modal detail views). */
export function DetailRows({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-[#F1E8D6] rounded-2xl border border-[#EFE5D2] bg-white/70">
      {rows.map((r) => (
        <div key={r.label} className="flex items-start justify-between gap-4 px-4 py-3">
          <dt className="text-[12px] text-[#7A7266]">{r.label}</dt>
          <dd className="text-end text-[13px] font-medium text-[#0B0B0B]">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Two-column responsive grid for form fields. */
export function FormGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`grid gap-4 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>{children}</div>;
}

export function FormSection({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6A35]">{title}</legend>
      {description ? <p className="-mt-2 text-xs text-[#8F8676]">{description}</p> : null}
      {children}
    </fieldset>
  );
}

/** "Edit" text button used in list rows. */
export function RowEditButton({ onClick, label }: { onClick: () => void; label?: string }) {
  const t = useAdminT();
  return (
    <button type="button" onClick={onClick} className="min-h-9 rounded-lg px-3 text-xs font-medium text-[#8A6A35] hover:bg-[#F6EEDD]">
      {label ?? t("common.edit", "Edit")}
    </button>
  );
}
