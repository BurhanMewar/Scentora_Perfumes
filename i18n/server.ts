/** Server-only helpers (they read request cookies); never import from client components. */
import { cookies } from "next/headers";
import {
  DIR_COOKIE,
  FALLBACK_LANGUAGE,
  I18N_CACHE_TAG,
  I18N_ENDPOINTS,
  I18N_FETCH_TIMEOUT_MS,
  I18N_REVALIDATE_SECONDS,
  LANG_COOKIE,
  isLangCode,
  toDirection,
  type I18nNamespace,
  type TranslationBundle,
} from "./config";

/** The visitor's language from the cookie (set by the language dropdown); English/ltr when none. */
export async function getRequestLanguage() {
  const store = await cookies();
  const code = store.get(LANG_COOKIE)?.value;
  if (!isLangCode(code)) return { code: FALLBACK_LANGUAGE.code, dir: FALLBACK_LANGUAGE.dir, explicit: false };
  return { code, dir: toDirection(store.get(DIR_COOKIE)?.value), explicit: true };
}

/**
 * Translation bundle for the first render, straight from the API (server to server).
 * Returns null when the API is unreachable or slow; the client provider then loads it through /api/proxy.
 */
export async function loadTranslationBundle(code: string, namespaces: I18nNamespace[]): Promise<TranslationBundle | null> {
  const base = process.env.SCENTORA_API_URL?.trim().replace(/\/+$/, "");
  if (!base || !isLangCode(code)) return null;
  const url = `${base}${I18N_ENDPOINTS.TRANSLATIONS(code)}?namespaces=${namespaces.join(",")}`;
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: I18N_REVALIDATE_SECONDS, tags: [I18N_CACHE_TAG] },
      signal: AbortSignal.timeout(I18N_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const json = (await response.json()) as { success?: boolean; data?: TranslationBundle };
    return json.success && json.data ? json.data : null;
  } catch {
    return null;
  }
}
