"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useT } from "@/i18n/I18nProvider";

/**
 * Scentub dropdown — the one select used across the storefront and the CMS.
 * Replaces native <select> (whose popup can't be styled). Accessible listbox:
 * ↑/↓/Home/End to move, Enter/Space to choose, Esc to close, type to jump/search.
 * The popup is portalled and fixed-positioned so it is never clipped by scroll boxes or drawers.
 */
export interface SelectOption<V extends string = string> {
  value: V;
  label: string;
  description?: string;
  disabled?: boolean;
  /** Indent level (e.g. child categories / permission tasks under a group). */
  depth?: number;
}

type CommonProps<V extends string> = {
  options: SelectOption<V>[];
  placeholder?: string;
  label?: ReactNode;
  hint?: ReactNode;
  id?: string;
  "aria-label"?: string;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  /** Show a search box in the popup. Defaults to on when there are more than 8 options. */
  searchable?: boolean;
  /** Show an "×" to clear the value (single) or all values (multi). */
  clearable?: boolean;
  size?: "sm" | "md";
  className?: string;
  /** Classes for the trigger button only. */
  triggerClassName?: string;
  emptyText?: string;
};

type SingleProps<V extends string> = CommonProps<V> & {
  multiple?: false;
  value: V | "" | null | undefined;
  onChange: (value: V | "") => void;
};

type MultiProps<V extends string> = CommonProps<V> & {
  multiple: true;
  value: V[];
  onChange: (value: V[]) => void;
};

export type SelectProps<V extends string = string> = SingleProps<V> | MultiProps<V>;

const POPUP_MAX_HEIGHT = 288;
const POPUP_GAP = 6;
const SEARCH_THRESHOLD = 8;
const TYPEAHEAD_RESET_MS = 600;

export default function Select<V extends string = string>(props: SelectProps<V>) {
  const {
    options,
    placeholder: placeholderProp,
    label,
    hint,
    disabled,
    invalid,
    required,
    clearable,
    size = "md",
    className = "",
    triggerClassName = "",
    emptyText: emptyTextProp,
  } = props;
  const t = useT("storefront");
  const placeholder = placeholderProp ?? t("common.select_placeholder", "Select…");
  const emptyText = emptyTextProp ?? t("common.no_matches", "No matches");
  const multiple = props.multiple === true;
  const selected = useMemo<V[]>(
    () => (multiple ? (props.value as V[]) : props.value ? [props.value as V] : []),
    [multiple, props.value],
  );
  const searchable = props.searchable ?? options.length > SEARCH_THRESHOLD;

  const autoId = useId();
  const id = props.id ?? `select-${autoId}`;
  const listId = `${id}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typeahead = useRef({ text: "", at: 0 });

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState<{ top: number; left: number; right: number; rtl: boolean; width: number; maxHeight: number; above: boolean } | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.description ?? ""}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const selectedLabels = options.filter((o) => selected.includes(o.value)).map((o) => o.label);
  const display = selectedLabels.length ? (multiple && selectedLabels.length > 2 ? t("common.n_selected", "{count} selected", { count: selectedLabels.length }) : selectedLabels.join(", ")) : "";

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - POPUP_GAP;
    const aboveSpace = rect.top - POPUP_GAP;
    const above = below < Math.min(POPUP_MAX_HEIGHT, 200) && aboveSpace > below;
    const maxHeight = Math.max(120, Math.min(POPUP_MAX_HEIGHT, (above ? aboveSpace : below) - 8));
    setPosition({ top: above ? rect.top - POPUP_GAP : rect.bottom + POPUP_GAP, left: rect.left, right: window.innerWidth - rect.right, rtl: getComputedStyle(trigger).direction === "rtl", width: rect.width, maxHeight, above });
  }, []);

  const close = useCallback((focusTrigger = true) => {
    setOpen(false);
    setQuery("");
    setActive(-1);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const openPopup = useCallback(() => {
    if (disabled) return;
    const first = options.findIndex((o) => selected.includes(o.value));
    setActive(first >= 0 ? first : options.findIndex((o) => !o.disabled));
    setOpen(true);
  }, [disabled, options, selected]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onMove = () => place();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    if (searchable) searchRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!popupRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, searchable, close]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open || active < 0) return;
    popupRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function choose(option: SelectOption<V>) {
    if (option.disabled) return;
    if (props.multiple) {
      const next = selected.includes(option.value) ? selected.filter((v) => v !== option.value) : [...selected, option.value];
      props.onChange(next);
    } else {
      props.onChange(option.value);
      close();
    }
  }

  function clear() {
    if (props.multiple) props.onChange([]);
    else props.onChange("");
    triggerRef.current?.focus();
  }

  function move(step: 1 | -1, from = active) {
    if (!visible.length) return;
    let next = from;
    for (let i = 0; i < visible.length; i++) {
      next = (next + step + visible.length) % visible.length;
      if (!visible[next].disabled) break;
    }
    setActive(next);
  }

  function onKeyDown(e: ReactKeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openPopup();
      } else if (e.key.length === 1 && !searchable) {
        typeAhead(e.key, true);
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        e.preventDefault();
        move(1, -1);
        break;
      case "End":
        e.preventDefault();
        move(-1, visible.length);
        break;
      case "Enter":
        e.preventDefault();
        if (visible[active]) choose(visible[active]);
        break;
      case " ":
        if (!searchable) {
          e.preventDefault();
          if (visible[active]) choose(visible[active]);
        }
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1 && !searchable) typeAhead(e.key, false);
    }
  }

  function typeAhead(char: string, selectDirectly: boolean) {
    const now = Date.now();
    const state = typeahead.current;
    state.text = now - state.at > TYPEAHEAD_RESET_MS ? char.toLowerCase() : state.text + char.toLowerCase();
    state.at = now;
    const index = visible.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(state.text));
    if (index < 0) return;
    if (selectDirectly && !props.multiple) props.onChange(visible[index].value);
    else setActive(index);
  }

  const sizes = size === "sm" ? "h-9 text-[13px]" : "h-10 text-sm";
  const border = invalid ? "border-[#D27769]" : open ? "border-[#B08D57]" : "border-[#D9CFBC] hover:border-[#B5A688]";

  return (
    <div className={`relative ${className}`}>
      {label ? (
        <label htmlFor={id} className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">
          {label}
          {required ? <span className="text-[#A3271B]"> *</span> : null}
        </label>
      ) : null}
      <div className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={props["aria-label"]}
          onClick={() => (open ? close(false) : openPopup())}
          onKeyDown={onKeyDown}
          className={`flex w-full items-center gap-2 rounded-lg border bg-white ps-3 text-start text-[#0B0B0B] outline-none transition focus-visible:ring-2 focus-visible:ring-[#B08D57]/40 disabled:cursor-not-allowed disabled:bg-[#FBF8F2] disabled:text-[#8F8676] ${clearable && selected.length ? "pe-14" : "pe-9"} ${sizes} ${border} ${triggerClassName}`}
        >
          <span className={`min-w-0 flex-1 truncate ${display ? "" : "text-[#8F8676]"}`}>{display || placeholder}</span>
        </button>
        {clearable && selected.length && !disabled ? (
          <button
            type="button"
            aria-label={t("common.clear_selection", "Clear selection")}
            onClick={clear}
            className="absolute end-8 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-[#8F8676] hover:bg-[#F3EDE1] hover:text-[#0B0B0B]"
          >
            <X size={13} />
          </button>
        ) : null}
        <ChevronDown
          size={16}
          strokeWidth={1.6}
          aria-hidden="true"
          className={`pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[#8A6A35] transition ${open ? "rotate-180" : ""}`}
        />
      </div>
      {hint ? <p className="mt-1 text-xs text-[#8F8676]">{hint}</p> : null}

      {open && position && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popupRef}
              onKeyDown={onKeyDown}
              style={{
                position: "fixed",
                ...(position.rtl ? { right: position.right } : { left: position.left }),
                width: Math.max(position.width, 180),
                ...(position.above ? { bottom: window.innerHeight - position.top } : { top: position.top }),
                zIndex: 1000,
              }}
              className="overflow-hidden rounded-lg border border-[#ECE4D4] bg-white shadow-[0_12px_32px_rgba(11,11,11,0.12)]"
            >
              {searchable ? (
                <div className="flex items-center gap-2 border-b border-[#F1EBDF] px-3">
                  <Search size={14} className="text-[#8F8676]" aria-hidden="true" />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    placeholder={t("common.search_placeholder", "Search…")}
                    aria-label={t("common.search_options", "Search options")}
                    aria-controls={listId}
                    className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8F8676]"
                  />
                </div>
              ) : null}
              <ul
                id={listId}
                role="listbox"
                aria-multiselectable={multiple || undefined}
                aria-labelledby={id}
                aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
                tabIndex={-1}
                style={{ maxHeight: position.maxHeight - (searchable ? 41 : 0) }}
                className="overflow-y-auto overscroll-contain py-1"
              >
                {visible.length ? (
                  visible.map((option, index) => {
                    const isSelected = selected.includes(option.value);
                    const isActive = index === active;
                    return (
                      <li
                        key={option.value}
                        id={`${id}-opt-${index}`}
                        data-index={index}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        onMouseEnter={() => !option.disabled && setActive(index)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => choose(option)}
                        style={{ paddingInlineStart: 12 + (option.depth ?? 0) * 16 }}
                        className={`flex cursor-pointer items-center gap-3 py-2 pe-3 text-sm ${
                          option.disabled ? "cursor-not-allowed text-[#B5AEA2]" : isActive ? "bg-[#FBF7EF] text-[#0B0B0B]" : "text-[#2A2620]"
                        }`}
                      >
                        {multiple ? (
                          <span
                            aria-hidden="true"
                            className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${isSelected ? "border-[#0B0B0B] bg-[#0B0B0B] text-white" : "border-[#CFC6B5] bg-white"}`}
                          >
                            {isSelected ? <Check size={11} strokeWidth={3} /> : null}
                          </span>
                        ) : null}
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate ${isSelected && !multiple ? "font-medium" : ""}`}>{option.label}</span>
                          {option.description ? <span className="block truncate text-xs text-[#8F8676]">{option.description}</span> : null}
                        </span>
                        {!multiple && isSelected ? <Check size={15} strokeWidth={2} className="shrink-0 text-[#B08D57]" aria-hidden="true" /> : null}
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-3 text-sm text-[#8F8676]">{emptyText}</li>
                )}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
