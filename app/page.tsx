"use client";

import PageSections from "@/components/page-builder/PageSections";
import { usePageLayout } from "@/components/page-builder/usePageLayout";

/**
 * Home page: the sections of page-builder layout "home" (hero, promises, categories, best sellers,
 * spotlight, brands, collections…), in the order and with the content set in Admin › Page Builder.
 * Until the layout loads, or if the API is unavailable, the catalog default (the house design) is shown.
 * The section components live in components/page-builder/sections.
 */
export default function HomePage() {
  const { sections } = usePageLayout("home");
  return (
    <main>
      <PageSections sections={sections} pageKey="home" />
    </main>
  );
}
