import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/store/ui";
import { getServerT } from "@/i18n/server-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return { title: t("meta.not_found_title", "Page not found | Scentub") };
}

/** 404 for the storefront (the admin console has its own frame). */
export default async function NotFound() {
  const t = await getServerT("storefront");
  return (
    <main className="mx-auto max-w-[720px] px-4 py-10 sm:px-6">
      <EmptyState
        title={t("errors.not_found_title", "This page has drifted away")}
        body={t("errors.not_found_body", "The page you are looking for doesn't exist or has moved. Let us guide you back to our fragrances.")}
        action={
          <>
            <Link href="/" className="sf-btn sf-btn-primary">
              {t("errors.back_home", "Back to home")}
            </Link>
            <Link href="/shop" className="sf-btn sf-btn-secondary">
              {t("header.all_fragrances", "All fragrances")}
            </Link>
          </>
        }
      />
    </main>
  );
}
