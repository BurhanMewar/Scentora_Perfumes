"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logoutCustomer, selectAuth } from "@/slice/AuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import ScentLoader from "@/components/ui/ScentLoader";
import { useT } from "@/i18n/I18nProvider";

/** Ends the customer session (/api/proxy clears the httpOnly cookies). */
export default function LogoutView() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isAuthenticated, isInitialized, user } = useAppSelector(selectAuth);
  const [busy, setBusy] = useState(false);
  const t = useT("storefront");

  async function signOut() {
    setBusy(true);
    await dispatch(logoutCustomer());
    router.replace("/");
  }

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div className="sf-glass-strong flex w-full flex-col items-center rounded-[28px] p-7 text-center sm:p-9">
      <p className="eyebrow">{t("logout.eyebrow", "Scentub session")}</p>
      <h1 className="sf-dot mt-2 font-display text-[34px] font-normal">{t("account.sign_out", "Sign out")}</h1>
      {!isInitialized ? (
        <ScentLoader size="sm" label={t("logout.checking", "Checking your session")} />
      ) : isAuthenticated ? (
        <>
          <p className="mt-3 text-[14px] text-[#5E5A52]">
            {user?.email ? (
              <>
                {t("logout.signed_in_as", "You are signed in as")} <span dir="ltr">{user.email}</span>.
              </>
            ) : (
              t("logout.signed_in", "You are signed in.")
            )}{" "}
            {t("logout.saved_note", "Your bag and wishlist stay saved to your account.")}
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={busy}
            className="sf-btn sf-btn-primary mt-8 w-full"
          >
            {busy ? t("logout.signing_out", "Signing out…") : t("account.sign_out", "Sign out")}
          </button>
          <Link href="/account" className="mt-4 inline-flex min-h-11 items-center text-[13px] text-[#5E5A52] underline-offset-4 hover:underline">
            {t("order.back_to_account", "Back to my account")}
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-[14px] text-[#5E5A52]">{t("logout.not_signed_in", "You are not signed in.")}</p>
          <Link href="/account/login" className="sf-btn sf-btn-primary mt-8 w-full">
            {t("header.sign_in", "Sign in")}
          </Link>
        </>
      )}
      </div>
    </main>
  );
}
