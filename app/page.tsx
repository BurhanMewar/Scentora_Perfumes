"use client";

import Link from "next/link";
import PageSections from "@/components/page-builder/PageSections";
import { usePageLayout } from "@/components/page-builder/usePageLayout";
import { EmptyState, PageLoader, sf } from "@/components/store/ui";
import { useT } from "@/i18n/I18nProvider";

/**
 * Home page: the sections of page-builder layout "home" (hero, promises, categories, best sellers,
 * spotlight, brands, collections…), in the order and with the content set in Admin › Page Builder.
 * Everything comes from the API: a loader while the layout loads, a short welcome with a link to the shop
 * when no home layout is published. The section components live in components/page-builder/sections.
 */
export default function HomePage() {
  const { sections, loading } = usePageLayout("home");
  const t = useT("storefront");
  if (loading) return <PageLoader />;
  if (!sections.length) {
    return (
      <main className={sf.container}>
        <div className="sf-glass mt-8 rounded-[28px]">
          <EmptyState
            title={t("home.empty_title", "Welcome")}
            body={t("home.empty_body", "Our home page is being prepared. In the meantime, explore the collection.")}
            action={
              <Link href="/shop" className={sf.btnPrimary}>
                {t("listing.explore_collection", "Explore the collection")}
              </Link>
            }
          />
        </div>
      </main>
    );
  }
  return (
    <main>
      <PageSections sections={sections} pageKey="home" />
    </main>
  );
}
