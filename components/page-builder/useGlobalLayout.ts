"use client";

import { useMemo } from "react";
import type { PageSettings } from "@/types/models";
import { usePageLayout, usePageTexts } from "./usePageLayout";

const settingsOf = (sections: { type: string; enabled: boolean; settings: PageSettings }[], type: string) =>
  sections.find((section) => section.type === type && section.enabled)?.settings ?? null;

/**
 * Layout "global": announcement bar, header and footer settings plus the shared labels (Header, Footer,
 * CartDrawer, ProductCard). Everything comes from the API: header/footer settings are empty while the layout
 * loads (`loading`) or when it is unavailable, and the components show a skeleton or hide those parts.
 */
export function useGlobalLayout() {
  const layout = usePageLayout("global");
  const t = usePageTexts("global");
  return useMemo(() => {
    return {
      /** null when the announcement bar is hidden or removed. */
      announcement: settingsOf(layout.sections, "announcement_bar"),
      header: settingsOf(layout.sections, "header") ?? {},
      footer: settingsOf(layout.sections, "footer") ?? {},
      source: layout.source,
      loading: layout.loading,
      t,
    };
  }, [layout.sections, layout.source, layout.loading, t]);
}
