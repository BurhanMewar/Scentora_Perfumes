/**
 * Language selection shared by the storefront and the admin panel.
 * The cookies are readable by the server (root layout sets <html lang dir>) and by /api/proxy,
 * which forwards the language to the API as the X-Lang header.
 */
export const LANG_COOKIE = "sc_lang";
export const DIR_COOKIE = "sc_dir";
export const LANG_HEADER = "X-Lang";
export const LANG_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

/** Used until the API's language list says otherwise (no cookie yet, or the API is unreachable). */
export const FALLBACK_LANGUAGE = { code: "en", dir: "ltr" as const };

/** Translation namespaces served by GET /storefront/i18n/translations/:code. */
export const I18N_NAMESPACES = { STOREFRONT: "storefront", ADMIN: "admin" } as const;
export type I18nNamespace = (typeof I18N_NAMESPACES)[keyof typeof I18N_NAMESPACES];

export const I18N_ENDPOINTS = {
  LANGUAGES: "/storefront/i18n/languages",
  TRANSLATIONS: (code: string) => `/storefront/i18n/translations/${encodeURIComponent(code)}`,
} as const;

/** Server-side bundle fetch: Next data cache (the API also caches) and a short timeout so a cold API never blocks a page. */
export const I18N_REVALIDATE_SECONDS = 60;
export const I18N_FETCH_TIMEOUT_MS = 2500;
export const I18N_CACHE_TAG = "i18n";

const LANG_CODE = /^[a-z]{2,3}(-[A-Z]{2})?$/;
export const isLangCode = (value: unknown): value is string => typeof value === "string" && LANG_CODE.test(value);
export type Direction = "ltr" | "rtl";
export const toDirection = (value: unknown): Direction => (value === "rtl" ? "rtl" : "ltr");

export interface Language {
  code: string;
  name: string;
  native_name: string;
  direction: Direction;
  is_default: boolean;
  display_order: number;
  version: string;
}

export interface TranslationBundle {
  code: string;
  direction: Direction;
  version: string;
  namespaces: Partial<Record<I18nNamespace, Record<string, string>>>;
}
