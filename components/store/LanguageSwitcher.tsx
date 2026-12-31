"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import type { Language } from "@/i18n/config";
import { useLanguage, useT } from "@/i18n/I18nProvider";

/**
 * Language dropdown (languages come from the API: GET /storefront/i18n/languages). Hidden when fewer than two
 * languages are active. Choosing one sets the language cookie and reloads the page (see I18nProvider).
 *  - `header`: compact glass pill (globe + code) with a gold popover listbox, beside the search icon.
 *  - `menu`: full-width row of choices for the mobile menu drawer.
 * Keyboard: ↑/↓/Home/End move, Enter/Space choose, Esc/Tab close.
 */
export default function LanguageSwitcher({ variant = "header", className = "" }: { variant?: "header" | "menu"; className?: string }) {
  const { lang, languages, setLanguage } = useLanguage();
  const t = useT("storefront");
  if (languages.length < 2) return null;

  const choose = (language: Language) => {
    if (language.code !== lang) setLanguage(language);
  };

  if (variant === "menu") {
    return (
      <div className={className}>
        <p id="sf-menu-language" className="px-4 pb-2 text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">
          {t("language.label", "Language")}
        </p>
        <ul role="radiogroup" aria-labelledby="sf-menu-language" className="flex flex-wrap gap-2 px-3">
          {languages.map((language) => {
            const current = language.code === lang;
            return (
              <li key={language.code}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={current}
                  lang={language.code}
                  dir={language.direction}
                  onClick={() => choose(language)}
                  className="sf-chip min-h-11 normal-case tracking-normal"
                  data-active={current || undefined}
                >
                  {current ? <Check size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
                  <span className="text-[14px]">{language.native_name || language.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return <HeaderDropdown languages={languages} lang={lang} onChoose={choose} className={className} />;
}

function HeaderDropdown({
  languages,
  lang,
  onChoose,
  className,
}: {
  languages: Language[];
  lang: string;
  onChoose: (language: Language) => void;
  className: string;
}) {
  const t = useT("storefront");
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const current = languages.find((language) => language.code === lang) ?? languages[0];
  const currentIndex = Math.max(0, languages.findIndex((language) => language.code === lang));

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const openList = () => {
    setActive(currentIndex);
    setOpen(true);
  };
  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  function onButtonKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openList();
    }
  }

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
        onChoose(languages[active]);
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

  const label = t("language.choose", "Choose language");

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current.native_name || current.name}`}
        title={label}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
        className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[#0B0B0B] transition hover:bg-white/70 hover:text-[#7A5A28] ${open ? "bg-white/70 text-[#7A5A28]" : ""}`}
      >
        <Globe size={18} strokeWidth={1.4} aria-hidden="true" />
        <span className="hidden text-[11px] font-medium uppercase tracking-[0.14em] sm:inline" lang={current.code}>
          {current.code.split("-")[0]}
        </span>
        <ChevronDown size={13} strokeWidth={1.6} aria-hidden="true" className={`hidden transition-transform sm:block ${open ? "rotate-180" : ""}`} />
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
          className="sf-popover sf-anim-pop absolute end-0 top-full z-50 mt-2 min-w-[180px] overflow-hidden rounded-2xl !bg-[#FFFDF8] p-1.5 outline-none"
        >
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
                  onChoose(language);
                }}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-[14px] transition ${
                  index === active ? "bg-[#FBF5EA] text-[#7A5A28]" : "text-[#2A2620]"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className={`block ${selected ? "font-medium" : ""}`}>{language.native_name || language.name}</span>
                  {language.native_name && language.name !== language.native_name ? (
                    <span className="block text-[11px] text-[#8F8676]">{language.name}</span>
                  ) : null}
                </span>
                {selected ? <Check size={15} strokeWidth={2} className="shrink-0 text-[#B08D57]" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
