"use client";

import { useEffect } from "react";
import { Drawer } from "@/components/admin/form";
import { Badge, Button, Spinner } from "@/components/admin/ui";
import { fetchPageVersion, fetchPageVersions, selectPageBuilder } from "@/slice/PageBuilderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

function when(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/**
 * Published versions of the page, newest first. "Preview" shows a version in the live preview;
 * "Restore" copies it into the draft (publish afterwards to make it live).
 */
export default function HistoryDrawer({
  pageKey,
  open,
  canEdit,
  onClose,
  onRestore,
}: {
  pageKey: string;
  open: boolean;
  canEdit: boolean;
  onClose: () => void;
  onRestore: (version: number) => void;
}) {
  const dispatch = useAppDispatch();
  const { versions, versionsMeta, isVersionsLoading, isVersionLoading, isRestoring, previewVersion, layout, actionError } = useAppSelector(selectPageBuilder);

  useEffect(() => {
    if (open) void dispatch(fetchPageVersions({ key: pageKey }));
  }, [dispatch, open, pageKey]);

  const liveVersion = versions.length && layout?.published_at ? versions.find((v) => v.published_at === layout.published_at)?.version : undefined;

  return (
    <Drawer open={open} onClose={onClose} title="Version history" eyebrow={layout?.name ?? "Page"} error={open ? actionError : null}>
      <p className="text-sm text-[#6b6458]">Every publish is kept. Preview a version on the canvas, or restore it into the draft and publish it again.</p>
      {isVersionsLoading && !versions.length ? (
        <Spinner label="Loading versions" />
      ) : versions.length ? (
        <ol className="divide-y divide-[#ece4d4] rounded-xl border border-[#ece4d4]">
          {versions.map((v) => {
            const previewing = previewVersion?.version === v.version;
            return (
              <li key={v.version} className={`flex flex-wrap items-start gap-3 px-4 py-4 ${previewing ? "bg-[#fbf8f2]" : ""}`}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#e9d9b6] font-[family-name:var(--font-cms-display)] text-sm text-[#8a6a35]">
                  {v.version}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm text-[#0b0b0b]">
                    {when(v.published_at)}
                    {liveVersion === v.version ? <Badge tone="green">Live</Badge> : null}
                    {previewing ? <Badge tone="gold">Previewing</Badge> : null}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8F8676]">{v.published_by_name ? `by ${v.published_by_name}` : "by the system"}</p>
                  {v.note ? <p className="mt-2 text-sm leading-relaxed text-[#5E5A52]">“{v.note}”</p> : null}
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={isVersionLoading} onClick={() => void dispatch(fetchPageVersion({ key: pageKey, version: v.version }))}>
                    Preview
                  </Button>
                  {canEdit ? (
                    <Button variant="ghost" disabled={isRestoring} onClick={() => onRestore(v.version)}>
                      Restore
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="py-8 text-center text-sm text-[#8F8676]">No published versions yet.</p>
      )}
      {versionsMeta?.hasNextPage ? (
        <div className="text-center">
          <Button variant="secondary" disabled={isVersionsLoading} onClick={() => void dispatch(fetchPageVersions({ key: pageKey, page: versionsMeta.page + 1 }))}>
            {isVersionsLoading ? "Loading…" : "Older versions"}
          </Button>
        </div>
      ) : null}
    </Drawer>
  );
}
