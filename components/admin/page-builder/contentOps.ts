import type { PageBuilderCatalog, PageContent, PageDefinition, PageSection, PageSettings, PageSettingValue } from "@/types/models";

/** Immutable edits of a page's working copy (the editor dispatches the result). */

export function newSectionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Fallback for very old browsers: RFC 4122 v4 from Math.random.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function moveSection(content: PageContent, from: number, to: number): PageContent {
  if (from === to || from < 0 || to < 0 || from >= content.sections.length || to >= content.sections.length) return content;
  const sections = [...content.sections];
  const [moved] = sections.splice(from, 1);
  sections.splice(to, 0, moved);
  return { ...content, sections };
}

export function updateSection(content: PageContent, id: string, patch: Partial<PageSection>): PageContent {
  return { ...content, sections: content.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) };
}

export function updateSetting(content: PageContent, id: string, key: string, value: PageSettingValue): PageContent {
  return { ...content, sections: content.sections.map((s) => (s.id === id ? { ...s, settings: { ...s.settings, [key]: value } } : s)) };
}

export function removeSection(content: PageContent, id: string): PageContent {
  return { ...content, sections: content.sections.filter((s) => s.id !== id) };
}

export function addSection(content: PageContent, catalog: PageBuilderCatalog, type: string, atIndex?: number): { content: PageContent; id: string } | null {
  const definition = catalog.sections.find((s) => s.type === type);
  if (!definition) return null;
  const section: PageSection = { id: newSectionId(), type, enabled: true, settings: structuredClone(definition.defaults) as PageSettings };
  const sections = [...content.sections];
  sections.splice(atIndex ?? sections.length, 0, section);
  return { content: { ...content, sections }, id: section.id };
}

export function setText(content: PageContent, key: string, value: string): PageContent {
  return { ...content, texts: { ...content.texts, [key]: value } };
}

/** Section types the page still accepts (allowed and under max_instances), for "Add section". */
export function addableTypes(page: PageDefinition, content: PageContent, catalog: PageBuilderCatalog, maxSections: number) {
  if (content.sections.length >= maxSections) return [];
  return page.allowed_sections
    .filter((rule) => rule.max_instances === undefined || content.sections.filter((s) => s.type === rule.type).length < rule.max_instances)
    .map((rule) => catalog.sections.find((s) => s.type === rule.type))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
}

export function ruleFor(page: PageDefinition, type: string) {
  return page.allowed_sections.find((rule) => rule.type === type);
}

// ---- server validation errors → where to show them -------------------------------------------------

export interface MappedErrors {
  /** section id → (settings path, e.g. "title" or "nav[0].href") → message. */
  sections: Record<string, Record<string, string>>;
  /** section id → messages about the section itself (type, id, enabled). */
  sectionGeneral: Record<string, string[]>;
  texts: Record<string, string>;
  /** Page-level messages ("sections: at most 1 hero…") and anything unrecognised. */
  general: string[];
}

export const NO_ERRORS: MappedErrors = { sections: {}, sectionGeneral: {}, texts: {}, general: [] };

/** Maps `sections[2].settings.title: required` style messages onto the sections of the content that was sent. */
export function mapValidationErrors(errors: string[] | null | undefined, sent: PageContent): MappedErrors {
  const out: MappedErrors = { sections: {}, sectionGeneral: {}, texts: {}, general: [] };
  for (const raw of errors ?? []) {
    const colon = raw.indexOf(": ");
    const path = colon > 0 ? raw.slice(0, colon) : "";
    const message = colon > 0 ? raw.slice(colon + 2) : raw;
    const section = /^sections\[(\d+)\](?:\.(.*))?$/.exec(path);
    const text = /^texts\.(.+)$/.exec(path);
    if (section) {
      const target = sent.sections[Number(section[1])];
      if (!target) {
        out.general.push(raw);
        continue;
      }
      const rest = section[2] ?? "";
      if (rest.startsWith("settings.")) {
        (out.sections[target.id] ??= {})[rest.slice("settings.".length)] = message;
      } else {
        (out.sectionGeneral[target.id] ??= []).push(rest ? `${rest}: ${message}` : message);
      }
    } else if (text) {
      out.texts[text[1]] = message;
    } else {
      out.general.push(raw);
    }
  }
  return out;
}

export function errorCount(errors: MappedErrors) {
  return (
    Object.values(errors.sections).reduce((n, fields) => n + Object.keys(fields).length, 0) +
    Object.values(errors.sectionGeneral).reduce((n, list) => n + list.length, 0) +
    Object.keys(errors.texts).length +
    errors.general.length
  );
}

/** Errors under a field: those whose path is the field itself or starts with it ("nav" ⇒ "nav[1].href"). */
export function fieldErrors(fieldErrorsByPath: Record<string, string> | undefined, key: string) {
  if (!fieldErrorsByPath) return [];
  return Object.entries(fieldErrorsByPath)
    .filter(([path]) => path === key || path.startsWith(`${key}.`) || path.startsWith(`${key}[`))
    .map(([path, message]) => (path === key ? message : `${path.slice(key.length).replace(/^\./, "")}: ${message}`));
}

/** A short human summary of a section for the list ("Hero · The Art of Gold"). */
export function sectionSummary(section: PageSection) {
  const s = section.settings ?? {};
  const candidates = ["title", "text", "brand_name", "eyebrow", "body"];
  for (const key of candidates) {
    const value = s[key];
    if (typeof value === "string" && value.trim()) return value.replace(/\s+/g, " ").slice(0, 60);
  }
  return "";
}
