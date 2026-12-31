"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { proxyService } from "@/utils/proxyService";
import {
  DIR_COOKIE,
  I18N_ENDPOINTS,
  LANG_COOKIE,
  LANG_COOKIE_MAX_AGE_SECONDS,
  type Direction,
  type I18nNamespace,
  type Language,
  type TranslationBundle,
} from "./config";

type Messages = Partial<Record<I18nNamespace, Record<string, string>>>;

interface I18nContextValue {
  lang: string;
  dir: Direction;
  messages: Messages;
  /** Active languages from the API (empty until loaded). */
  languages: Language[];
  setLanguage: (language: Pick<Language, "code" | "direction">) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function writeCookie(name: string, value: string) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${LANG_COOKIE_MAX_AGE_SECONDS}; samesite=lax${secure}`;
}

/**
 * Switching language reloads the page: the server then renders <html lang dir> and the bundle for the new
 * language, and every API read (catalogue, page layouts, banners…) is fetched again in that language.
 */
function applyLanguage(language: Pick<Language, "code" | "direction">) {
  writeCookie(LANG_COOKIE, language.code);
  writeCookie(DIR_COOKIE, language.direction);
  window.location.reload();
}

interface ProviderProps {
  /** Language from the cookie (server-rendered). */
  lang: string;
  dir: Direction;
  /** False when the visitor never chose: the API's default language is applied once it is known. */
  explicit?: boolean;
  namespaces: I18nNamespace[];
  /** Bundle loaded on the server; null when the API was unreachable (loaded here instead). */
  initial: TranslationBundle | null;
  children: ReactNode;
}

/**
 * Translations from the API. The root layout provides the storefront namespace; the admin layout nests a
 * second provider that adds the admin namespace (language and language list are shared with the parent).
 */
export function I18nProvider({ lang, dir, explicit = true, namespaces, initial, children }: ProviderProps) {
  const parent = useContext(I18nContext);
  const usable = initial && initial.code === lang ? initial : null;
  const [own, setOwn] = useState<Messages>(() => usable?.namespaces ?? {});
  const [languages, setLanguages] = useState<Language[]>([]);
  const nsKey = namespaces.join(",");

  // Client fallback when the server could not load the bundle.
  useEffect(() => {
    if (usable) return;
    let cancelled = false;
    void proxyService
      .get<TranslationBundle>(I18N_ENDPOINTS.TRANSLATIONS(lang), { namespaces: nsKey })
      .then((res) => {
        if (!cancelled && res.success && res.data) setOwn(res.data.namespaces ?? {});
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [lang, nsKey, usable]);

  // Language list (root provider only; nested providers reuse it).
  useEffect(() => {
    if (parent) return;
    let cancelled = false;
    void proxyService
      .get<Language[]>(I18N_ENDPOINTS.LANGUAGES)
      .then((res) => {
        if (cancelled || !res.success || !Array.isArray(res.data)) return;
        setLanguages(res.data);
        const fallback = res.data.find((language) => language.is_default);
        if (!explicit && fallback && fallback.code !== lang) applyLanguage(fallback);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [parent, explicit, lang]);

  // Keep <html> in sync (the server sets it too; this covers client-side fallbacks).
  useEffect(() => {
    if (parent) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [parent, lang, dir]);

  const value = useMemo<I18nContextValue>(() => {
    if (parent) return { ...parent, messages: { ...parent.messages, ...own } };
    return { lang, dir, messages: own, languages, setLanguage: applyLanguage };
  }, [parent, own, lang, dir, languages]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function fill(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export type TFunction = (key: string, fallback?: string, vars?: Record<string, string | number>) => string;

/**
 * `const t = useT("storefront"); t("cart.empty_title", "Your bag is empty")`, `t("cart.items", "{count} items", { count })`.
 * The API's value wins (the requested language, filled from the default language by the API);
 * `fallback` (English, in code) is only shown when the key is missing from the API altogether.
 */
export function useT(namespace: I18nNamespace): TFunction {
  const context = useContext(I18nContext);
  const table = context?.messages[namespace];
  return useCallback<TFunction>((key, fallback, vars) => fill(table?.[key] ?? fallback ?? key, vars), [table]);
}

/** Current language, direction, the active languages and a setter (reloads the page). */
export function useLanguage() {
  const context = useContext(I18nContext);
  return {
    lang: context?.lang ?? "en",
    dir: context?.dir ?? ("ltr" as Direction),
    languages: context?.languages ?? [],
    setLanguage: context?.setLanguage ?? applyLanguage,
  };
}
