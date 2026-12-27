"use client";

import { useMemo } from "react";
import type { PageSettings } from "@/types/models";
import { defaultPageContent } from "./catalog";
import { usePageLayout, usePageTexts } from "./usePageLayout";

const settingsOf = (sections: { type: string; enabled: boolean; settings: PageSettings }[], type: string) =>
  sections.find((section) => section.type === type && section.enabled)?.settings ?? null;

/**
 * Layout "global": announcement bar, header and footer settings plus the shared labels (Header, Footer,
 * CartDrawer, ProductCard). Header and footer are fixed sections, so they fall back to their catalog defaults.
 */
export function useGlobalLayout() {
  const layout = usePageLayout("global");
  const t = usePageTexts("global");
  return useMemo(() => {
    const defaults = defaultPageContent("global").sections;
    return {
      /** null when the announcement bar is hidden or removed. */
      announcement: settingsOf(layout.sections, "announcement_bar"),
      header: settingsOf(layout.sections, "header") ?? settingsOf(defaults, "header") ?? {},
      footer: settingsOf(layout.sections, "footer") ?? settingsOf(defaults, "footer") ?? {},
      source: layout.source,
      t,
    };
  }, [layout.sections, layout.source, t]);
}
