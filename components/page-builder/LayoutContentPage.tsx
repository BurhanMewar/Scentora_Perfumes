"use client";

import type { ReactNode } from "react";
import type { Crumb } from "@/components/store/StoreBreadcrumbs";
import PageSections from "./PageSections";
import { usePageLayout } from "./usePageLayout";

/**
 * Content pages (about, legal, help, guide, FAQs, contact): always the page's Page Builder layout.
 * While it loads, or if it is missing / the API fails, usePageLayout gives the catalog default content
 * (catalog.default.json), so the page is never blank. `append` is rendered after the sections (e.g. the contact form).
 */
export default function LayoutContentPage({ pageKey, breadcrumbs, append }: { pageKey: string; breadcrumbs?: Crumb[]; append?: ReactNode }) {
  const layout = usePageLayout(pageKey);
  return (
    <main className="pb-14">
      <PageSections sections={layout.sections} pageKey={pageKey} context={{ breadcrumbs }} />
      {append ? <div className="mx-auto max-w-[1100px] px-4 pt-12 sm:px-5">{append}</div> : null}
    </main>
  );
}
