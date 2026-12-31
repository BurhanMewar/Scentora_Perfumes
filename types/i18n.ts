import type { Direction } from "@/i18n/config";
import type { Id, ListQuery } from "./api";

/** CMS › Languages & Translations (GET /cms/languages…, GET /cms/translations…). */

export interface NamespaceProgress {
  translated: number;
  total: number;
}

export interface CmsLanguage {
  id: Id;
  code: string;
  name: string;
  native_name: string;
  direction: Direction;
  is_default: boolean;
  is_active: boolean;
  display_order: number;
  /** Per namespace: how many keys have a value in this language. */
  stats?: Record<string, NamespaceProgress>;
  created_at?: string;
  updated_at?: string;
}

export interface CmsLanguageInput {
  code: string;
  name: string;
  native_name: string;
  direction: Direction;
  is_default: boolean;
  is_active: boolean;
  display_order: number;
}

export interface TranslationGroup {
  key: string;
  label: string;
  total: number;
}

export interface TranslationNamespace {
  namespace: string;
  label: string;
  groups: TranslationGroup[];
  total: number;
}

export type TranslationStatus = "all" | "missing" | "translated";

export interface TranslationQuery extends ListQuery {
  language: string;
  namespace: string;
  group?: string;
  status?: TranslationStatus;
}

export interface TranslationRow {
  key: string;
  group: string;
  label: string | null;
  /** Default-language value (or the DB column for content). */
  source: string | null;
  /** This language's value; null when missing. */
  value: string | null;
  updated_at: string | null;
}

export interface TranslationEntry {
  key: string;
  value: string | null;
}

export interface SaveTranslationsResult {
  created: number;
  updated: number;
  deleted: number;
}

export interface ImportTranslationsResult {
  created: number;
  updated: number;
  skipped: number;
}

/** Namespaces whose keys are generated from DB rows: the default language is edited on the record itself. */
export const GENERATED_NAMESPACES: readonly string[] = ["content", "page_layout"];
/** PUT /cms/translations accepts at most this many entries per call. */
export const TRANSLATION_SAVE_BATCH = 500;
/** POST /cms/translations/import accepts at most this many entries. */
export const TRANSLATION_IMPORT_MAX = 5000;
