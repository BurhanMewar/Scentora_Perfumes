"use client";

import { ArrowLeft, ExternalLink, History, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { Drawer, TextArea } from "@/components/admin/form";
import { Alert, Badge, Button, Spinner } from "@/components/admin/ui";
import { useSetCrumb } from "@/components/admin/breadcrumbs";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import {
  clearPageBuilderMessage,
  clearPreviewVersion,
  closeLayout,
  discardPageDraft,
  fetchPageBuilderCatalog,
  fetchPageLayoutDetail,
  publishPageLayout,
  restorePageVersion,
  savePageDraft,
  selectPageBuilder,
  setWorkingContent,
} from "@/slice/PageBuilderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageContent, PageSettingValue } from "@/types/models";
import {
  addSection,
  errorCount,
  type MappedErrors,
  mapValidationErrors,
  moveSection,
  NO_ERRORS,
  removeSection,
  setText,
  updateSection,
  updateSetting,
} from "./contentOps";
import HistoryDrawer from "./HistoryDrawer";
import PreviewPanel, { type Device } from "./PreviewPanel";
import SectionsPanel, { TEXTS_SELECTION } from "./SectionsPanel";
import SettingsPanel from "./SettingsPanel";
import { formatWhen, LayoutStatusBadge, liveHref } from "./status";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";

const panel = "cms-glass flex min-h-0 flex-col overflow-hidden rounded-2xl";

/** Admin › Page Builder › one page: sections (left), live preview (centre), settings (right). */
export default function PageEditor({ pageKey }: { pageKey: string }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const can = useCan("PAGE_BUILDER");
  const canEdit = can.update;
  const state = useAppSelector(selectPageBuilder);
  const { catalog, layout, working, dirty, revision, previewVersion, isLayoutLoading, isCatalogLoading, isSaving, isPublishing, isDiscarding, isRestoring } = state;
  const [selected, setSelected] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [errors, setErrors] = useState<MappedErrors>(NO_ERRORS);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    void dispatch(fetchPageBuilderCatalog());
    void dispatch(fetchPageLayoutDetail(pageKey));
    return () => {
      dispatch(closeLayout());
    };
  }, [dispatch, pageKey]);

  useUnsavedChangesWarning(dirty);
  useSetCrumb(layout?.name ?? null);

  const page = useMemo(() => catalog?.pages.find((p) => p.key === pageKey) ?? null, [catalog, pageKey]);
  const content = working;
  const firstSelection = content?.sections[0]?.id ?? (page && Object.keys(page.text_keys).length ? TEXTS_SELECTION : null);
  const current = selected && (selected === TEXTS_SELECTION || content?.sections.some((s) => s.id === selected)) ? selected : firstSelection;

  if (state.layoutError && !layout) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <Alert>{state.layoutError}</Alert>
        <Button variant="secondary" href="/admin/page-builder" className="mt-6">
          {t("page_builder.editor.back_to_pages", "Back to pages")}
        </Button>
      </div>
    );
  }
  if (!catalog || !page || !layout || !content) {
    return <Spinner label={isCatalogLoading || isLayoutLoading ? t("page_builder.editor.opening", "Opening the page builder") : t("common.loading", "Loading")} />;
  }

  const change = (next: PageContent) => {
    dispatch(setWorkingContent(next));
    if (state.message) dispatch(clearPageBuilderMessage());
  };

  async function save(): Promise<boolean> {
    if (!content) return false;
    const sent = content;
    const result = await dispatch(savePageDraft({ key: pageKey, content: sent, revision }));
    if (savePageDraft.rejected.match(result)) {
      setErrors(mapValidationErrors(result.payload?.errors, sent));
      return false;
    }
    setErrors(NO_ERRORS);
    return true;
  }

  async function publish() {
    if (dirty && !(await save())) {
      setPublishOpen(false);
      return;
    }
    const result = await dispatch(publishPageLayout({ key: pageKey, note: note.trim() || undefined }));
    if (publishPageLayout.rejected.match(result)) {
      // Publish re-validates the saved draft; its first message is a summary, the rest carry paths.
      setErrors(mapValidationErrors(result.payload?.errors, content!));
    } else {
      setErrors(NO_ERRORS);
      setNote("");
    }
    setPublishOpen(false);
  }

  function restore(version: number) {
    if (dirty && !window.confirm(t("page_builder.editor.restore_confirm", "You have unsaved changes on this page. Restore version {version} without saving?", { version }))) return;
    void dispatch(restorePageVersion({ key: pageKey, version })).then((r) => {
      if (restorePageVersion.fulfilled.match(r)) {
        setErrors(NO_ERRORS);
        setHistoryOpen(false);
      }
    });
  }

  const busy = isSaving || isPublishing || isDiscarding || isRestoring;
  const issues = errorCount(errors);
  const previewContent = previewVersion?.content ?? content;
  const href = liveHref(page.route);

  const banner = previewVersion ? (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9d9b6] bg-[#fbf8f2] px-4 py-2 text-sm">
      <span>
        {t("page_builder.editor.previewing", "Previewing")} <strong className="font-medium">{t("page_builder.editor.version_lower", "version {version}", { version: previewVersion.version })}</strong> · {formatWhen(previewVersion.published_at)}
      </span>
      <span className="flex gap-2">
        {canEdit ? (
          <Button variant="secondary" disabled={isRestoring} onClick={() => restore(previewVersion.version)}>
            {t("page_builder.editor.restore_into_draft", "Restore into draft")}
          </Button>
        ) : null}
        <Button variant="ghost" onClick={() => dispatch(clearPreviewVersion())}>
          {t("page_builder.editor.back_to_draft", "Back to draft")}
        </Button>
      </span>
    </div>
  ) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:-mt-2">
      {/* Top bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin/page-builder" aria-label={t("page_builder.editor.all_pages", "All pages")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#ece4d4] text-[#6b6458] hover:border-[#b08d57] hover:text-[#0b0b0b]">
            <ArrowLeft size={16} className="rtl:rotate-180" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-[family-name:var(--font-cms-display)] text-[28px] leading-tight text-[#0b0b0b]">{layout.name}</h1>
              <LayoutStatusBadge publishedAt={layout.published_at} hasChanges={layout.has_unpublished_changes} dirty={dirty} />
              {!canEdit ? <Badge>{t("page_builder.editor.view_only", "View only")}</Badge> : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-[#8F8676]">
              <span className="font-mono">{page.route}</span>
              {" · "}
              {layout.published_at
                ? layout.published_by_name
                  ? t("page_builder.editor.published_by", "Published {when} by {name}", { when: formatWhen(layout.published_at), name: layout.published_by_name })
                  : t("page_builder.published_when", "Published {when}", { when: formatWhen(layout.published_at) })
                : t("page_builder.not_published", "Not published yet")}
              {layout.draft_updated_at && layout.has_unpublished_changes ? ` · ${t("page_builder.editor.draft_saved", "Draft saved {when}", { when: formatWhen(layout.draft_updated_at) })}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state.message && !dirty ? <span className="text-xs text-[#1F6B3A]">{state.message}</span> : null}
          <Button variant="ghost" onClick={() => setHistoryOpen(true)}>
            <History size={15} /> {t("page_builder.editor.history", "History")}
          </Button>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#5E5A52] hover:text-[#0B0B0B]"
          >
            <ExternalLink size={15} className="rtl:-scale-x-100" /> {t("page_builder.editor.view_live", "View live")}
          </a>
          {canEdit ? (
            <>
              {layout.published && (layout.has_unpublished_changes || dirty) ? (
                <ConfirmButton
                  label={t("page_builder.editor.discard", "Discard draft")}
                  confirmLabel={t("page_builder.editor.discard_confirm", "Discard all draft changes?")}
                  disabled={busy}
                  onConfirm={() => {
                    setErrors(NO_ERRORS);
                    void dispatch(discardPageDraft(pageKey));
                  }}
                />
              ) : null}
              <Button variant="secondary" disabled={!dirty || busy} onClick={() => void save()}>
                {isSaving ? t("common.saving", "Saving…") : dirty ? t("page_builder.editor.save_draft", "Save draft") : t("page_builder.editor.saved", "Saved")}
              </Button>
              <Button disabled={busy || (!dirty && !layout.has_unpublished_changes)} onClick={() => setPublishOpen(true)}>
                {isPublishing ? t("page_builder.editor.publishing", "Publishing…") : t("page_builder.editor.publish", "Publish")}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {state.actionError || errors.general.length ? (
        <Alert>
          <p>
            {issues
              ? issues === 1
                ? t("page_builder.editor.issues_one", "{error} — 1 issue marked below.", { error: state.actionError ?? t("page_builder.editor.not_saved", "The page could not be saved") })
                : t("page_builder.editor.issues_many", "{error} — {count} issues marked below.", { error: state.actionError ?? t("page_builder.editor.not_saved", "The page could not be saved"), count: issues })
              : state.actionError}
          </p>
          {errors.general.length ? (
            <ul className="mt-1 list-disc ps-5 text-xs">
              {errors.general.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </Alert>
      ) : null}

      {/* Panels */}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[272px_minmax(0,1fr)_minmax(320px,360px)]">
        <aside className={`${panel} max-h-[60vh] lg:max-h-none`} aria-label={t("page_builder.editor.sections", "Sections")}>
          <SectionsPanel
            page={page}
            catalog={catalog}
            content={content}
            selected={current}
            errors={errors}
            canEdit={canEdit && !previewVersion}
            onSelect={setSelected}
            onMove={(from, to) => change(moveSection(content, from, to))}
            onToggle={(id) => {
              const section = content.sections.find((s) => s.id === id);
              if (section) change(updateSection(content, id, { enabled: !section.enabled }));
            }}
            onRemove={(id) => {
              change(removeSection(content, id));
              if (current === id) setSelected(null);
            }}
            onAdd={(type) => {
              const index = current && current !== TEXTS_SELECTION ? content.sections.findIndex((s) => s.id === current) + 1 : undefined;
              const added = addSection(content, catalog, type, index);
              if (added) {
                change(added.content);
                setSelected(added.id);
              }
            }}
          />
          {canEdit && !previewVersion ? (
            <div className="border-t border-[#ece4d4] px-3 py-2">
              <ConfirmButton
                label={t("page_builder.editor.reset_default", "Reset to default")}
                confirmLabel={t("page_builder.editor.reset_confirm", "Replace the draft with the default layout?")}
                disabled={busy}
                onConfirm={() => {
                  change(structuredClone(page.default_content));
                  setSelected(null);
                  setErrors(NO_ERRORS);
                }}
              />
            </div>
          ) : null}
        </aside>

        <section className={`${panel} h-[70vh] lg:h-auto`} aria-label={t("page_builder.editor.preview", "Preview")}>
          <PreviewPanel
            pageKey={pageKey}
            content={previewContent}
            selectedId={current && current !== TEXTS_SELECTION ? current : null}
            device={device}
            onDevice={setDevice}
            onSelect={(id) => setSelected(id)}
            banner={banner}
          />
        </section>

        <aside className={`${panel} max-h-[80vh] lg:max-h-none`} aria-label={t("page_builder.editor.settings", "Settings")}>
          {previewVersion ? (
            <div className="grid h-full place-items-center px-8 text-center">
              <div>
                <RotateCcw size={20} className="mx-auto text-[#b08d57]" />
                <p className="mt-3 font-[family-name:var(--font-cms-display)] text-xl">{t("page_builder.editor.version", "Version {version}", { version: previewVersion.version })}</p>
                <p className="mt-2 text-sm text-[#8F8676]">{t("page_builder.editor.read_only", "Read-only. Restore it into the draft to edit it, or go back to your draft.")}</p>
              </div>
            </div>
          ) : (
            <SettingsPanel
              page={page}
              catalog={catalog}
              content={content}
              selected={current}
              errors={errors}
              canEdit={canEdit}
              onSetting={(id, key, value: PageSettingValue) => change(updateSetting(content, id, key, value))}
              onText={(key, value) => change(setText(content, key, value))}
            />
          )}
        </aside>
      </div>

      <HistoryDrawer pageKey={pageKey} open={historyOpen} canEdit={canEdit} onClose={() => setHistoryOpen(false)} onRestore={restore} />

      <Drawer
        open={publishOpen}
        title={t("page_builder.publish.title", "Publish {name}", { name: layout.name })}
        eyebrow={t("nav.task.page_builder", "Page Builder")}
        onClose={() => setPublishOpen(false)}
        onSubmit={() => void publish()}
        submitLabel={dirty ? t("page_builder.publish.save_and_publish", "Save & publish") : t("page_builder.editor.publish", "Publish")}
        isSubmitting={isPublishing || isSaving}
      >
        <p className="text-sm leading-relaxed text-[#5E5A52]">
          {t("page_builder.publish.goes_live_on", "The draft goes live on")} <span className="font-mono text-[#0b0b0b]" dir="ltr">{page.route}</span>{" "}
          {t("page_builder.publish.kept_as_version", "straight away and is kept as a new version in the history.")}
          {dirty ? ` ${t("page_builder.publish.unsaved_first", "Your unsaved edits are saved first.")}` : ""}
        </p>
        <TextArea
          label={t("page_builder.publish.note", "Note (optional)")}
          value={note}
          onChange={setNote}
          rows={3}
          placeholder={t("page_builder.publish.note_placeholder", "e.g. Summer hero and new best sellers row")}
          hint={t("page_builder.publish.note_hint", "Shown in the version history · up to {max} characters", { max: catalog.limits.VERSION_NOTE_MAX_LENGTH })}
        />
      </Drawer>
    </div>
  );
}
