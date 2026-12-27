"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { clearAuthError, loginCustomer, registerCustomer, selectAuth } from "@/slice/AuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import AuthFrame, { AuthCard, FloatingInput } from "./AuthFrame";
import { Notice, sf } from "./ui";

/** Customer sign in / create account (Scentora API session; the guest bag and wishlist are merged in). */
export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next");
  const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const { isAuthenticated, isLoading, error } = useAppSelector(selectAuth);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Labels from page-builder layout "auth" (untouched labels keep the wording below).
  const t = usePageTexts("auth");

  useEffect(() => {
    if (isAuthenticated) router.replace(next);
  }, [isAuthenticated, next, router]);

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch, mode]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void dispatch(mode === "login" ? loginCustomer({ email, password }) : registerCustomer({ name: name || undefined, email, password }));
  }

  const isLogin = mode === "login";
  const switchHref = `/account/${isLogin ? "register" : "login"}${rawNext ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <AuthFrame breadcrumbs={[{ label: isLogin ? "Sign in" : "Create account" }]}>
      <AuthCard
        eyebrow={isLogin ? t("login_title", "Welcome back") : t("register_title", "Join Scentora")}
        title={isLogin ? "Sign in" : "Create account"}
        subtitle={isLogin ? t("login_subtitle", "Your orders, addresses and wishlist in one place.") : t("register_subtitle", "Save addresses, track orders and keep your wishlist.")}
      >
        <form onSubmit={submit} className="mt-7 space-y-3" noValidate>
          {!isLogin ? <FloatingInput label={t("name_label", "Name")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /> : null}
          <FloatingInput label={t("email_label", "Email")} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
          <FloatingInput
            label={`${t("password_label", "Password")}${!isLogin ? " (8+ characters)" : ""}`}
            type="password"
            required
            minLength={isLogin ? undefined : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isLogin ? "current-password" : "new-password"}
          />
          {isLogin ? (
            <p className="text-right">
              <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-[13px] text-[#7A5A28] underline-offset-4 hover:underline">
                {t("forgot_link", "Forgot password?")}
              </Link>
            </p>
          ) : null}

          {error ? <Notice>{error}</Notice> : null}

          <button type="submit" disabled={isLoading || !email || !password} className={`${sf.btnPrimary} mt-3 w-full`}>
            {isLoading ? "One moment…" : isLogin ? t("login_button", "Sign in") : t("register_button", "Create account")}
          </button>
        </form>
        <div className="mt-7 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[#7A7266]" aria-hidden="true">
          <span className="h-px flex-1 bg-[#EFE5D2]" />
          or
          <span className="h-px flex-1 bg-[#EFE5D2]" />
        </div>
        <p className="mt-5 text-center text-[14px] text-[#5E5A52]">
          {isLogin ? t("register_prompt", "New to Scentora?") : t("login_prompt", "Already have an account?")}{" "}
        </p>
        <Link href={switchHref} className={`${sf.btnSecondary} mt-3 w-full`}>
          {isLogin ? t("register_link", "Create an account") : t("login_link", "Sign in")}
        </Link>
      </AuthCard>
    </AuthFrame>
  );
}
