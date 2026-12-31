/** Server-only translation helper for server components and `generateMetadata` (reads the language cookie). */
import { getRequestLanguage, loadTranslationBundle } from "./server";
import type { I18nNamespace } from "./config";

export type ServerT = (key: string, fallback?: string, vars?: Record<string, string | number>) => string;

function fill(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

/**
 * `const t = await getServerT("storefront"); t("meta.shop_title", "Shop")`. Same lookup as the client `useT`:
 * the API's value for the visitor's language, else the English fallback written in code.
 * The bundle fetch is cached by Next (see loadTranslationBundle), so calling this from several places is cheap.
 */
export async function getServerT(namespace: I18nNamespace): Promise<ServerT> {
  const language = await getRequestLanguage();
  const bundle = await loadTranslationBundle(language.code, [namespace]);
  const table = bundle?.namespaces[namespace];
  return (key, fallback, vars) => fill(table?.[key] ?? fallback ?? key, vars);
}
