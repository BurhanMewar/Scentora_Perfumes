"use client";

import { ArrowLeft, ExternalLink, History, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { Drawer, TextArea } from "@/components/admin/form";
import { Alert, Badge, Button, Spinner } from "@/components/admin/ui";
import { useSetCrumb } from "@/components/admin/breadcrumbs";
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
import { UNSAVED_MESSAGE, useUnsavedChangesWarning } from "./useUnsavedChangesWarning";

const panel = "cms-glass flex min-h-0 flex-col overflow-hidden rounded-2xl";

/** Admin › Page Builder › one page: sections (left), live preview (centre), settings (right). */
export default function PageEditor({ pageKey }: { pageKey: string }) {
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
          Back to pages
        </Button>
      </div>
    );
  }
  if (!catalog || !page || !layout || !content) {
    return <Spinner label={isCatalogLoading || isLayoutLoading ? "Opening the page builder" : "Loading"} />;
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
    if (dirty && !window.confirm(`${UNSAVED_MESSAGE.replace("Leave", "Restore version " + version)}`)) return;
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
        Previewing <strong className="font-medium">version {previewVersion.version}</strong> · {formatWhen(previewVersion.published_at)}
      </span>
      <span className="flex gap-2">
        {canEdit ? (
          <Button variant="secondary" disabled={isRestoring} onClick={() => restore(previewVersion.version)}>
            Restore into draft
          </Button>
        ) : null}
        <Button variant="ghost" onClick={() => dispatch(clearPreviewVersion())}>
          Back to draft
        </Button>
      </span>
    </div>
  ) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:-mt-2">
      {/* Top bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin/page-builder" aria-label="All pages" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#ece4d4] text-[#6b6458] hover:border-[#b08d57] hover:text-[#0b0b0b]">
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-[family-name:var(--font-cms-display)] text-[28px] leading-tight text-[#0b0b0b]">{layout.name}</h1>
              <LayoutStatusBadge publishedAt={layout.published_at} hasChanges={layout.has_unpublished_changes} dirty={dirty} />
              {!canEdit ? <Badge>View only</Badge> : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-[#8F8676]">
              <span className="font-mono">{page.route}</span>
              {layout.published_at ? ` · Published ${formatWhen(layout.published_at)}${layout.published_by_name ? ` by ${layout.published_by_name}` : ""}` : " · Not published yet"}
              {layout.draft_updated_at && layout.has_unpublished_changes ? ` · Draft saved ${formatWhen(layout.draft_updated_at)}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state.message && !dirty ? <span className="text-xs text-[#1F6B3A]">{state.message}</span> : null}
          <Button variant="ghost" onClick={() => setHistoryOpen(true)}>
            <History size={15} /> History
          </Button>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#5E5A52] hover:text-[#0B0B0B]"
          >
            <ExternalLink size={15} /> View live
          </a>
          {canEdit ? (
            <>
              {layout.published && (layout.has_unpublished_changes || dirty) ? (
                <ConfirmButton
                  label="Discard draft"
                  confirmLabel="Discard all draft changes?"
                  disabled={busy}
                  onConfirm={() => {
                    setErrors(NO_ERRORS);
                    void dispatch(discardPageDraft(pageKey));
                  }}
                />
              ) : null}
              <Button variant="secondary" disabled={!dirty || busy} onClick={() => void save()}>
                {isSaving ? "Saving…" : dirty ? "Save draft" : "Saved"}
              </Button>
              <Button disabled={busy || (!dirty && !layout.has_unpublished_changes)} onClick={() => setPublishOpen(true)}>
                {isPublishing ? "Publishing…" : "Publish"}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {state.actionError || errors.general.length ? (
        <Alert>
          <p>{issues ? `${state.actionError ?? "The page could not be saved"} — ${issues} issue${issues === 1 ? "" : "s"} marked below.` : state.actionError}</p>
          {errors.general.length ? (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {errors.general.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </Alert>
      ) : null}

      {/* Panels */}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[272px_minmax(0,1fr)_minmax(320px,360px)]">
        <aside className={`${panel} max-h-[60vh] lg:max-h-none`} aria-label="Sections">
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
                label="Reset to default"
                confirmLabel="Replace the draft with the default layout?"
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

        <section className={`${panel} h-[70vh] lg:h-auto`} aria-label="Preview">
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

        <aside className={`${panel} max-h-[80vh] lg:max-h-none`} aria-label="Settings">
          {previewVersion ? (
            <div className="grid h-full place-items-center px-8 text-center">
              <div>
                <RotateCcw size={20} className="mx-auto text-[#b08d57]" />
                <p className="mt-3 font-[family-name:var(--font-cms-display)] text-xl">Version {previewVersion.version}</p>
                <p className="mt-2 text-sm text-[#8F8676]">Read-only. Restore it into the draft to edit it, or go back to your draft.</p>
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
        title={`Publish ${layout.name}`}
        eyebrow="Page builder"
        onClose={() => setPublishOpen(false)}
        onSubmit={() => void publish()}
        submitLabel={dirty ? "Save & publish" : "Publish"}
        isSubmitting={isPublishing || isSaving}
      >
        <p className="text-sm leading-relaxed text-[#5E5A52]">
          The draft goes live on <span className="font-mono text-[#0b0b0b]">{page.route}</span> straight away and is kept as a new version in the history.
          {dirty ? " Your unsaved edits are saved first." : ""}
        </p>
        <TextArea label="Note (optional)" value={note} onChange={setNote} rows={3} placeholder="e.g. Summer hero and new best sellers row" hint={`Shown in the version history · up to ${catalog.limits.VERSION_NOTE_MAX_LENGTH} characters`} />
      </Drawer>
    </div>
  );
}
