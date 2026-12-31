"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import type { Language } from "@/i18n/config";
import { useAdminI18n } from "./i18n";

/**
 * Admin language dropdown (languages from GET /storefront/i18n/languages, shared cookie with the storefront).
 * Hidden when fewer than two languages are active; choosing one reloads the console in that language.
 * Keyboard: ↑/↓/Home/End move, Enter/Space choose, Esc/Tab close.
 */
export default function LanguageMenu({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { t, lang, languages, setLanguage } = useAdminI18n();
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  if (languages.length < 2) return null;
  const current = languages.find((language) => language.code === lang) ?? languages[0];
  const currentIndex = Math.max(0, languages.findIndex((language) => language.code === lang));
  const label = t("topbar.language", "Language");

  const choose = (language: Language) => {
    if (language.code !== lang) setLanguage(language);
  };
  const openList = () => {
    setActive(currentIndex);
    setOpen(true);
  };
  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  function onListKey(event: KeyboardEvent<HTMLUListElement>) {
    const last = languages.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((i) => (i >= last ? 0 : i + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((i) => (i <= 0 ? last : i - 1));
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        close();
        choose(languages[active]);
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={t("topbar.language_current", "Language: {name}", { name: current.native_name || current.name })}
        title={label}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openList();
          }
        }}
        className="flex h-11 items-center gap-2 rounded-xl border border-[#EFE5D2] bg-white/70 px-3 text-[#4A443B] transition hover:border-[#B08D57]"
      >
        <Languages className="h-[18px] w-[18px] text-[#8A6A35]" aria-hidden="true" />
        {compact ? null : (
          <span className="hidden text-[12px] font-medium sm:inline" lang={current.code}>
            {current.native_name || current.name}
          </span>
        )}
        <ChevronDown className={`h-4 w-4 text-[#8F8676] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          className="cms-popover absolute end-0 top-[calc(100%+10px)] z-50 min-w-[200px] rounded-2xl p-2 text-[13px] outline-none"
        >
          <li role="presentation" className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A6A35]">
            {label}
          </li>
          {languages.map((language, index) => {
            const selected = language.code === lang;
            return (
              <li
                key={language.code}
                id={`${id}-opt-${index}`}
                role="option"
                aria-selected={selected}
                lang={language.code}
                dir={language.direction}
                onMouseEnter={() => setActive(index)}
                onClick={() => {
                  close();
                  choose(language);
                }}
                className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-3 py-1.5 transition ${index === active ? "bg-[#FBF5EA]" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className={`block text-[#0B0B0B] ${selected ? "font-medium" : ""}`}>{language.native_name || language.name}</span>
                  {language.native_name && language.name !== language.native_name ? <span className="block text-[11px] text-[#8F8676]">{language.name}</span> : null}
                </span>
                {selected ? <Check className="h-4 w-4 shrink-0 text-[#8A6A35]" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
