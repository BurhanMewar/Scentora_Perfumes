"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Crumb } from "@/components/store/StoreBreadcrumbs";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageLoader, sf } from "@/components/store/ui";
import { useT } from "@/i18n/I18nProvider";
import PageSections from "./PageSections";
import { usePageLayout } from "./usePageLayout";

/**
 * Content pages (about, legal, help, guide, FAQs, contact): always the page's Page Builder layout from the API.
 * A loader while it loads; when the page has no published layout (or the API fails) an empty state instead of
 * invented copy. `append` is rendered after the sections (e.g. the contact form), also when there are none.
 */
export default function LayoutContentPage({ pageKey, breadcrumbs, append }: { pageKey: string; breadcrumbs?: Crumb[]; append?: ReactNode }) {
  const layout = usePageLayout(pageKey);
  const t = useT("storefront");
  if (layout.loading) return <PageLoader />;
  return (
    <main className="pb-14">
      {layout.sections.length ? (
        <PageSections sections={layout.sections} pageKey={pageKey} context={{ breadcrumbs }} />
      ) : (
        <div className={sf.container}>
          {breadcrumbs ? <StoreBreadcrumbs items={breadcrumbs} className="pt-5" /> : null}
          {append ? null : (
            <div className="sf-glass mt-8 rounded-[28px]">
              <EmptyState
                title={t("content.empty_title", "This page is being prepared")}
                body={t("content.empty_body", "Please check back soon.")}
                action={
                  <Link href="/" className={sf.btnSecondary}>
                    {t("content.back_home", "Back to home")}
                  </Link>
                }
              />
            </div>
          )}
        </div>
      )}
      {append ? <div className="mx-auto max-w-[1100px] px-4 pt-12 sm:px-5">{append}</div> : null}
    </main>
  );
}
