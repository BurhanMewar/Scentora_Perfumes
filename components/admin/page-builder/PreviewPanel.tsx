"use client";

import { Monitor, Smartphone, Tablet } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { msg, tm, useAdminT } from "@/components/admin/i18n";
import { PREVIEW_MESSAGES, type PreviewRenderMessage } from "@/components/page-builder/PreviewFrame";
import type { PageContent } from "@/types/models";

export const DEVICES = {
  desktop: { label: msg("page_builder.preview.desktop", "Desktop"), width: 1280, icon: Monitor },
  tablet: { label: msg("page_builder.preview.tablet", "Tablet"), width: 834, icon: Tablet },
  mobile: { label: msg("page_builder.preview.mobile", "Mobile"), width: 390, icon: Smartphone },
} as const;
export type Device = keyof typeof DEVICES;

const PREVIEW_ROUTE = "/admin/page-builder-preview";

function postToFrame(frame: HTMLIFrameElement | null, message: PreviewRenderMessage | null) {
  if (frame?.contentWindow && message) frame.contentWindow.postMessage(message, window.location.origin);
}

/**
 * Centre panel: the storefront rendered in an iframe at the device's real width (so breakpoints apply),
 * scaled to fit. The working copy is posted to the frame on every change, so the preview updates as you type.
 */
export default function PreviewPanel({
  pageKey,
  content,
  selectedId,
  device,
  onDevice,
  onSelect,
  banner,
}: {
  pageKey: string;
  content: PageContent;
  selectedId: string | null;
  device: Device;
  onDevice: (device: Device) => void;
  onSelect: (id: string) => void;
  banner?: ReactNode;
}) {
  const t = useAdminT();
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const latest = useRef<PreviewRenderMessage | null>(null);
  const onSelectRef = useRef(onSelect);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  const post = () => postToFrame(frameRef.current, latest.current);

  // Keep the frame in step with the working copy.
  useEffect(() => {
    latest.current = { type: PREVIEW_MESSAGES.RENDER, pageKey, content, selectedId };
    postToFrame(frameRef.current, latest.current);
  }, [pageKey, content, selectedId]);

  // The frame says when it is ready (first load, or after a reload) and when a section is clicked in it.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      const data = event.data as { type?: string; id?: string };
      if (data?.type === PREVIEW_MESSAGES.READY) postToFrame(frameRef.current, latest.current);
      if (data?.type === PREVIEW_MESSAGES.SELECT && data.id) onSelectRef.current(data.id);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const width = DEVICES[device].width;
  const gutter = 32;
  const scale = box.width ? Math.min(1, (box.width - gutter) / width) : 1;
  const frameHeight = box.height ? (box.height - gutter) / scale : 800;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-[#ece4d4] px-4 py-2.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8a6a35]">{t("page_builder.preview.title", "Live preview")}</p>
        <div className="flex rounded-full border border-[#ece4d4] bg-white p-0.5" role="group" aria-label={t("page_builder.preview.width", "Preview width")}>
          {(Object.keys(DEVICES) as Device[]).map((key) => {
            const { icon: Icon, width: w } = DEVICES[key];
            const label = tm(t, DEVICES[key].label);
            const active = device === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                title={`${label} · ${w}px`}
                onClick={() => onDevice(key)}
                className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs transition ${active ? "bg-[#0b0b0b] text-white" : "text-[#6b6458] hover:text-[#0b0b0b]"}`}
              >
                <Icon size={14} strokeWidth={1.6} />
                <span className="hidden xl:inline">{label}</span>
              </button>
            );
          })}
        </div>
        <span className="hidden text-xs tabular-nums text-[#a39a88] sm:inline" dir="ltr">
          {width}px · {Math.round(scale * 100)}%
        </span>
      </div>
      {banner}
      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden bg-[#fbf8f2]">
        <div
          className="absolute left-1/2 top-4 origin-top overflow-hidden rounded-[10px] border border-[#ece4d4] bg-white shadow-[0_12px_40px_rgba(11,11,11,0.08)] transition-[width] duration-300"
          style={{ width, height: frameHeight, transform: `translateX(-50%) scale(${scale})` }}
        >
          <iframe ref={frameRef} src={PREVIEW_ROUTE} title={t("page_builder.preview.frame_title", "Page preview")} className="h-full w-full border-0" onLoad={post} />
        </div>
      </div>
    </div>
  );
}
