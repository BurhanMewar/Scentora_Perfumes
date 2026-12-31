"use client";

import { useEffect } from "react";
import { msg, tm, useAdminT } from "@/components/admin/i18n";

/** Default confirm text (translated at use: `tm(t, UNSAVED_MESSAGE)`). */
export const UNSAVED_MESSAGE = msg("page_builder.unsaved.leave", "You have unsaved changes on this page. Leave without saving?");

/**
 * Warns before leaving with unsaved edits: the browser prompt on reload / tab close, and a confirm on
 * in-app link clicks (the App Router has no navigation-blocking API, so links are intercepted in the capture phase).
 * `message` overrides the confirm text (already translated).
 */
export function useUnsavedChangesWarning(dirty: boolean, message?: string) {
  const t = useAdminT();
  const text = message ?? tm(t, UNSAVED_MESSAGE);
  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      if (!window.confirm(text)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, text]);
}
