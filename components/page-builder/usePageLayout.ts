"use client";

import { createContext, createElement, type ReactNode, useCallback, useContext, useEffect, useMemo } from "react";
import { fetchPageLayouts, selectPageLayout, selectPageLayoutStatus, type PageLayoutStatus } from "@/slice/PageLayoutSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageContent } from "@/types/models";
import { defaultPageContent, defaultText, fillPlaceholders, isDefaultContent, textsWithDefaults } from "./catalog";

/**
 * Editor preview: layouts given here (the working copies) win over the published ones, so the same
 * storefront components render a draft. Only the page-builder preview frame provides it.
 */
const PreviewLayoutsContext = createContext<Record<string, PageContent> | null>(null);

export function PreviewLayoutsProvider({ layouts, children }: { layouts: Record<string, PageContent>; children: ReactNode }) {
  return createElement(PreviewLayoutsContext.Provider, { value: layouts }, children);
}

export function useIsPagePreview() {
  return useContext(PreviewLayoutsContext) !== null;
}

export interface ResolvedPageLayout {
  /** Published content (or the preview draft); the catalog default while loading or when unavailable. */
  content: PageContent;
  /** Visible sections only. */
  sections: PageContent["sections"];
  texts: Record<string, string>;
  /** "api" = published layout, "preview" = editor working copy, "default" = catalog fallback. */
  source: "api" | "preview" | "default";
  status: PageLayoutStatus | null;
  /** True when what is shown equals the catalog default (pages with richer built-in copy keep it then). */
  isDefault: boolean;
}

/** Published layout of a page (fetched once per session), falling back to the catalog default. */
export function usePageLayout(key: string): ResolvedPageLayout {
  const dispatch = useAppDispatch();
  const preview = useContext(PreviewLayoutsContext);
  const published = useAppSelector((state) => selectPageLayout(state, key));
  const status = useAppSelector((state) => selectPageLayoutStatus(state, key));
  const previewContent = preview?.[key];

  useEffect(() => {
    if (!previewContent) void dispatch(fetchPageLayouts({ keys: [key] }));
  }, [dispatch, key, previewContent]);

  return useMemo(() => {
    const source = previewContent ? "preview" : published ? "api" : "default";
    const content = previewContent ?? published?.content ?? defaultPageContent(key);
    return {
      content,
      sections: (content.sections ?? []).filter((section) => section.enabled),
      texts: textsWithDefaults(key, content.texts),
      source,
      status,
      isDefault: isDefaultContent(key, content),
    };
  }, [key, previewContent, published, status]);
}

export type PageTextFn = (textKey: string, builtIn?: string, vars?: Record<string, string | number>) => string;

/**
 * Text lookup for a page's labels: `const t = usePageTexts("cart"); t("title", "Your bag")`, `t("low_stock", undefined, { count })`.
 * The layout's text wins (or the catalog default text while it loads / when it is unavailable);
 * `builtIn` is only used for a key the catalog does not define.
 */
export function usePageTexts(key: string): PageTextFn {
  const { texts } = usePageLayout(key);
  return useCallback(
    (textKey: string, builtIn?: string, vars?: Record<string, string | number>) => {
      const value = texts[textKey] ?? defaultText(key, textKey);
      return fillPlaceholders(value ?? builtIn ?? "", vars);
    },
    [key, texts],
  );
}

/** Loads several layouts in one request (e.g. "global" plus the page) before their components mount. */
export function usePrefetchPageLayouts(keys: string[]) {
  const dispatch = useAppDispatch();
  const joined = keys.join(",");
  useEffect(() => {
    void dispatch(fetchPageLayouts({ keys: joined.split(",") }));
  }, [dispatch, joined]);
}
