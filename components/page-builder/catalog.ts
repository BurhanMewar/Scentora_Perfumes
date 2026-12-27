import type { PageBuilderCatalog, PageContent, PageDefinition, PageSectionType } from "@/types/models";
import catalogJson from "./catalog.default.json";

/**
 * Bundled copy of the API's page-builder catalog (GET /cms/page-layouts/catalog), generated from the
 * NestJS build (`buildPageBuilderCatalog()`). The storefront uses its default content whenever a layout
 * is missing or the API is unreachable, so a page is never blank. Regenerate it after changing the BE catalog:
 *   node --input-type=module -e "import {buildPageBuilderCatalog as b} from './dist/modules/shared/page-builder/page-builder.catalog.js';
 *   require('fs').writeFileSync('<FE>/components/page-builder/catalog.default.json', JSON.stringify(b(), null, 1))"
 */
export const DEFAULT_CATALOG = catalogJson as unknown as PageBuilderCatalog;

const pagesByKey = new Map(DEFAULT_CATALOG.pages.map((page) => [page.key, page]));
const sectionsByType = new Map(DEFAULT_CATALOG.sections.map((section) => [section.type, section]));

export function defaultPageDefinition(key: string): PageDefinition | null {
  return pagesByKey.get(key) ?? null;
}

export function defaultSectionType(type: string): PageSectionType | null {
  return sectionsByType.get(type) ?? null;
}

const EMPTY: PageContent = { sections: [], texts: {} };

/** The catalog default content of a page (what the seed published). */
export function defaultPageContent(key: string): PageContent {
  return pagesByKey.get(key)?.default_content ?? EMPTY;
}

/** Text values of a page with every catalog key filled (published content may predate a new key). */
export function textsWithDefaults(key: string, texts: Record<string, string> | undefined): Record<string, string> {
  const definition = pagesByKey.get(key);
  const out: Record<string, string> = {};
  if (definition) for (const [textKey, def] of Object.entries(definition.text_keys)) out[textKey] = def.default;
  if (texts) for (const [textKey, value] of Object.entries(texts)) if (typeof value === "string") out[textKey] = value;
  return out;
}

export function defaultText(key: string, textKey: string): string | undefined {
  return pagesByKey.get(key)?.text_keys[textKey]?.default;
}

/**
 * A section setting that is still at its catalog default keeps the storefront's built-in copy (`builtIn`);
 * anything staff changed wins. Used where the built-in page copy predates the page builder.
 */
export function settingOr<T>(value: T, catalogDefault: unknown, builtIn: T): T {
  return value === undefined || value === null || value === "" || canonicalJson(value) === canonicalJson(catalogDefault) ? builtIn : value;
}

/** Replaces {name}-style placeholders: fill("Only {count} left", { count: 3 }). */
export function fillPlaceholders(text: string, vars?: Record<string, string | number>) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

/** Canonical JSON (sorted keys) for order-insensitive comparison, as the API does. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

/** True when the content is the page's catalog default (ignoring hidden sections and key order). */
const defaultCache = new WeakMap<PageContent, boolean>();

/** The API normalises blank optional fields ("" → null, missing → null); compare without that noise. */
function normalise(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalise);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const n = normalise(v);
      if (n !== null && n !== undefined) out[k] = n;
    }
    return out;
  }
  return value === "" ? null : value;
}

export function isDefaultContent(key: string, content: PageContent) {
  const cached = defaultCache.get(content);
  if (cached !== undefined) return cached;
  const visible = (c: PageContent) => ({ sections: c.sections.filter((s) => s.enabled), texts: textsWithDefaults(key, c.texts) });
  const result = canonicalJson(normalise(visible(content))) === canonicalJson(normalise(visible(defaultPageContent(key))));
  defaultCache.set(content, result);
  return result;
}
