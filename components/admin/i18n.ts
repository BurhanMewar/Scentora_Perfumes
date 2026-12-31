
import { I18N_NAMESPACES } from "@/i18n/config";
import { type TFunction, useLanguage, useT } from "@/i18n/I18nProvider";

export type { TFunction };

/**
 * Admin UI text: `const t = useAdminT();` then `t(key, englishFallback, vars?)`.
 * Keys live in the API's `admin` namespace (catalogue: i18n/catalog/admin.json); the English text is the fallback.
 */
export function useAdminT(): TFunction {
  return useT(I18N_NAMESPACES.ADMIN);
}

/** A translatable message kept in data (constants, option lists…) and translated at render with `tm(t, m)`. */
export interface Msg {
  key: string;
  fallback: string;
}

/** `msg(key, englishFallback)`: the key checker (scripts/check-i18n-admin-catalog.mjs) finds these too. */
export const msg = (key: string, fallback: string): Msg => ({ key, fallback });

export const tm = (t: TFunction, m: Msg, vars?: Record<string, string | number>) => t(m.key, m.fallback, vars);

/**
 * Locale for dates in the admin: the UI language with Latin digits (e.g. `ar-u-nu-latn`),
 * so Arabic shows Arabic month names but numbers stay 0-9.
 */
export function adminLocale(lang?: string) {
  const code = lang ?? (typeof document !== "undefined" ? document.documentElement.lang : "") ?? "";
  if (!code || code === "en") return "en-GB";
  return `${code}-u-nu-latn`;
}

/** Current UI direction from <html dir> (for code outside React, e.g. measured popover positions). */
export const isRtlDocument = () => typeof document !== "undefined" && document.documentElement.dir === "rtl";

/** `const { t, lang, dir, isRtl } = useAdminI18n()`. */
export function useAdminI18n() {
  const t = useAdminT();
  const { lang, dir, languages, setLanguage } = useLanguage();
  return { t, lang, dir, isRtl: dir === "rtl", languages, setLanguage, locale: adminLocale(lang) };
}
