"use client";

import Link from "next/link";
import { useEffect } from "react";
import { EmptyState } from "@/components/store/ui";
import { useT } from "@/i18n/I18nProvider";

/** Error boundary for storefront pages: a calm message with retry. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT("storefront");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto max-w-[720px] px-4 py-10 sm:px-6">
      <EmptyState
        title={t("errors.generic_title", "Something went wrong")}
        body={t("errors.generic_body", "We couldn't load this page. Please try again in a moment.")}
        action={
          <>
            <button type="button" onClick={reset} className="sf-btn sf-btn-primary">
              {t("errors.try_again", "Try again")}
            </button>
            <Link href="/" className="sf-btn sf-btn-secondary">
              {t("errors.back_home", "Back to home")}
            </Link>
          </>
        }
      />
    </main>
  );
}
