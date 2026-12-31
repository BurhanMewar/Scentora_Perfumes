"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Lock, Plus, Trash2, Type } from "lucide-react";
import { useState } from "react";
import { useAdminT } from "@/components/admin/i18n";
import type { PageBuilderCatalog, PageContent, PageDefinition } from "@/types/models";
import { IconButton } from "./FieldControl";
import { addableTypes, type MappedErrors, ruleFor, sectionSummary } from "./contentOps";

export const TEXTS_SELECTION = "__texts__";

/**
 * Left panel: the page's sections in order (drag to reorder, or the arrows), the eye toggles visibility,
 * fixed sections can't be hidden or removed, "Add section" lists only what the page still allows.
 */
export default function SectionsPanel({
  page,
  catalog,
  content,
  selected,
  errors,
  canEdit,
  onSelect,
  onMove,
  onToggle,
  onRemove,
  onAdd,
}: {
  page: PageDefinition;
  catalog: PageBuilderCatalog;
  content: PageContent;
  selected: string | null;
  errors: MappedErrors;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: (type: string) => void;
}) {
  const t = useAdminT();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const addable = addableTypes(page, content, catalog, catalog.limits.MAX_SECTIONS_PER_PAGE);
  const labelOf = (type: string) => catalog.sections.find((s) => s.type === type)?.label ?? type;
  const textCount = Object.keys(page.text_keys).length;
  const textErrors = Object.keys(errors.texts).length;

  function endDrag() {
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8a6a35]">{t("page_builder.editor.sections", "Sections")}</p>
        <span className="text-xs text-[#8F8676]">{content.sections.length}</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {content.sections.length ? (
          <ol className="space-y-1.5" aria-label={t("page_builder.sections.aria", "Page sections")}>
            {content.sections.map((section, index) => {
              const rule = ruleFor(page, section.type);
              const fixed = Boolean(rule?.fixed);
              const active = selected === section.id;
              const issues = Object.keys(errors.sections[section.id] ?? {}).length + (errors.sectionGeneral[section.id]?.length ?? 0);
              const summary = sectionSummary(section);
              const dropBefore = overIndex === index && dragIndex !== null && dragIndex > index;
              const dropAfter = overIndex === index && dragIndex !== null && dragIndex < index;
              return (
                <li
                  key={section.id}
                  draggable={canEdit}
                  onDragStart={(e) => {
                    setDragIndex(index);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", section.id);
                  }}
                  onDragOver={(e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (overIndex !== index) setOverIndex(index);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null) onMove(dragIndex, index);
                    endDrag();
                  }}
                  onDragEnd={endDrag}
                  className={`group relative rounded-lg border transition ${
                    active ? "border-[#b08d57] bg-[#fbf8f2]" : "border-transparent hover:border-[#ece4d4] hover:bg-[#fbf8f2]/60"
                  } ${dragIndex === index ? "opacity-40" : ""} ${dropBefore ? "before:absolute before:-top-1 before:start-2 before:end-2 before:h-0.5 before:rounded before:bg-[#b08d57]" : ""} ${
                    dropAfter ? "after:absolute after:-bottom-1 after:start-2 after:end-2 after:h-0.5 after:rounded after:bg-[#b08d57]" : ""
                  }`}
                >
                  <div className="flex items-center gap-1 py-1.5 ps-1 pe-1.5">
                    <span className={`grid h-8 w-5 shrink-0 place-items-center text-[#c9bda6] ${canEdit ? "cursor-grab active:cursor-grabbing" : ""}`} aria-hidden="true">
                      <GripVertical size={14} />
                    </span>
                    <button type="button" onClick={() => onSelect(section.id)} className="min-w-0 flex-1 py-1 text-start" aria-current={active || undefined}>
                      <span className={`flex items-center gap-1.5 text-sm ${section.enabled ? "text-[#0b0b0b]" : "text-[#a39a88] line-through decoration-[#d9cfbc]"}`}>
                        <span className="truncate font-medium">{labelOf(section.type)}</span>
                        {fixed ? <Lock size={11} className="shrink-0 text-[#b08d57]" aria-label={t("page_builder.sections.fixed", "Fixed section")} /> : null}
                        {issues ? <span className="ms-auto shrink-0 rounded-full bg-[#FBE7E5] px-1.5 text-[10px] font-semibold text-[#A3271B]">{issues}</span> : null}
                      </span>
                      {summary ? <span className="mt-0.5 block truncate text-xs text-[#8F8676]">{summary}</span> : null}
                    </button>
                    {canEdit ? (
                      <div
                        className={`absolute end-1 top-1/2 flex -translate-y-1/2 items-center rounded-md bg-[#fbf8f2] ps-2 shadow-[-12px_0_12px_-4px_#fbf8f2] rtl:shadow-[12px_0_12px_-4px_#fbf8f2] transition ${
                          active ? "" : "pointer-events-none opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100"
                        }`}
                      >
                        <IconButton label={t("page_builder.sections.move_up", "Move up")} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
                          <ArrowUp size={14} />
                        </IconButton>
                        <IconButton label={t("page_builder.sections.move_down", "Move down")} disabled={index === content.sections.length - 1} onClick={() => onMove(index, index + 1)}>
                          <ArrowDown size={14} />
                        </IconButton>
                        <IconButton label={section.enabled ? t("page_builder.sections.hide", "Hide section") : t("page_builder.sections.show", "Show section")} disabled={fixed} onClick={() => onToggle(section.id)}>
                          {section.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                        </IconButton>
                        <IconButton label={t("page_builder.sections.remove", "Remove section")} tone="danger" disabled={fixed} onClick={() => onRemove(section.id)}>
                          <Trash2 size={14} />
                        </IconButton>
                      </div>
                    ) : !section.enabled ? (
                      <EyeOff size={14} className="me-2 text-[#a39a88]" aria-label={t("page_builder.sections.hidden", "Hidden")} />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="px-2 py-6 text-center text-sm text-[#8F8676]">{page.allowed_sections.length ? t("page_builder.sections.empty", "No sections yet.") : t("page_builder.sections.labels_only", "This page has labels only.")}</p>
        )}

        {canEdit && page.allowed_sections.length ? (
          <div className="mt-3">
            {adding ? (
              <div className="rounded-lg border border-[#ece4d4] bg-white p-2">
                <div className="mb-1 flex items-center justify-between px-2 pt-1">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-[#8a6a35]">{t("page_builder.sections.add_title", "Add a section")}</span>
                  <button type="button" onClick={() => setAdding(false)} className="text-xs text-[#6b6458] hover:text-[#0b0b0b]">
                    {t("common.close", "Close")}
                  </button>
                </div>
                {addable.length ? (
                  <ul>
                    {addable.map((type) => (
                      <li key={type.type}>
                        <button
                          type="button"
                          onClick={() => {
                            onAdd(type.type);
                            setAdding(false);
                          }}
                          className="w-full rounded-md px-2 py-2 text-start hover:bg-[#fbf8f2]"
                        >
                          <span className="block text-sm text-[#0b0b0b]">{type.label}</span>
                          <span className="block text-xs text-[#8F8676]">{type.description}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 py-3 text-xs text-[#8F8676]">{t("page_builder.sections.at_limit", "Every section this page allows is already at its limit.")}</p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#d9cfbc] py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#8a6a35] transition hover:border-[#b08d57] hover:text-[#0b0b0b]"
              >
                <Plus size={14} /> {t("page_builder.sections.add", "Add section")}
              </button>
            )}
          </div>
        ) : null}
      </div>

      {textCount ? (
        <div className="border-t border-[#ece4d4] p-3">
          <button
            type="button"
            onClick={() => onSelect(TEXTS_SELECTION)}
            aria-current={selected === TEXTS_SELECTION || undefined}
            className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-start transition ${
              selected === TEXTS_SELECTION ? "border-[#b08d57] bg-[#fbf8f2]" : "border-[#ece4d4] hover:border-[#d9cfbc]"
            }`}
          >
            <Type size={15} className="text-[#b08d57]" />
            <span className="flex-1">
              <span className="block text-sm font-medium">{t("page_builder.texts.title", "Page texts")}</span>
              <span className="block text-xs text-[#8F8676]">{t("page_builder.texts.count", "{count} labels", { count: textCount })}</span>
            </span>
            {textErrors ? <span className="rounded-full bg-[#FBE7E5] px-1.5 text-[10px] font-semibold text-[#A3271B]">{textErrors}</span> : null}
          </button>
        </div>
      ) : null}
    </div>
  );
}
