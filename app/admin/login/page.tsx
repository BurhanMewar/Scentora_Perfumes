"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { CanvasBackdrop } from "@/components/admin/AdminShell";
import { useAdminT } from "@/components/admin/i18n";
import LanguageMenu from "@/components/admin/LanguageMenu";
import PerfumeSprayArt, { MistSparkles } from "@/components/admin/PerfumeSprayArt";
import { Alert } from "@/components/admin/ui";
import { clearCmsAuthError, loginStaff, selectCmsAuth } from "@/slice/CmsAuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

/** Staff sign-in against the Scentub API (/cms/auth/login). */
function LoginForm() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/admin") ? (params.get("next") as string) : "/admin";
  const { isAuthenticated, isLoading, error } = useAppSelector(selectCmsAuth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isAuthenticated) router.replace(next);
  }, [isAuthenticated, next, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch(clearCmsAuthError());
    await dispatch(loginStaff({ email, password }));
  }

  return (
    <main className="cms-canvas relative grid min-h-screen overflow-x-hidden font-[family-name:var(--font-cms-body)] lg:h-screen lg:grid-cols-[1.1fr_1fr] lg:overflow-hidden">
      <CanvasBackdrop />
      <div className="absolute end-4 top-4 z-20 sm:end-6 sm:top-6">
        <LanguageMenu />
      </div>
      {/* Contained art panel (desktop): rounded glass card, illustration scaled to fit — never a stretched photo. */}
      <section className="cms-glass relative z-[1] m-6 hidden min-h-0 flex-col justify-between overflow-hidden rounded-[2rem] p-10 lg:flex">
        <span className="cms-blob pointer-events-none absolute -end-20 -top-20 h-72 w-72 rounded-full bg-[#E8B64A]/20 blur-3xl" aria-hidden="true" />
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#E9D9B6] via-[#C9A86A] to-[#8A6A35] font-[family-name:var(--font-cms-display)] text-xl text-white ring-4 ring-[#F6EEDD]">S</span>
          <span>
            <span className="block font-[family-name:var(--font-cms-display)] text-2xl leading-none text-[#0B0B0B]">Scentub</span>
            <span className="mt-1 block text-xs text-[#8A6A35]">{t("nav.tagline", "Fragrance, in harmony")}</span>
          </span>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center py-6">
          <PerfumeSprayArt className="h-full max-h-[52vh] w-full max-w-[520px]" />
        </div>
        <p className="max-w-md font-[family-name:var(--font-cms-display)] text-4xl leading-tight text-[#0B0B0B]">
          {t("login.headline", "Every bottle, order and customer,")} <em className="text-[#8A6A35]">{t("login.headline_accent", "in one place.")}</em>
        </p>
      </section>

      <section className="relative z-[1] flex min-w-0 flex-col items-center justify-center gap-6 px-4 py-10 sm:px-6 lg:overflow-y-auto">
        {/* Mobile: brand and a small contained illustration above the card */}
        <div className="flex w-full max-w-md flex-col items-center gap-2 lg:hidden">
          <span className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#E9D9B6] via-[#C9A86A] to-[#8A6A35] font-[family-name:var(--font-cms-display)] text-lg text-white ring-4 ring-[#F6EEDD]">S</span>
            <span className="font-[family-name:var(--font-cms-display)] text-2xl text-[#0B0B0B]">Scentub</span>
          </span>
          <PerfumeSprayArt className="h-auto w-full max-w-[300px]" />
        </div>
        <form onSubmit={onSubmit} className="cms-glass w-full max-w-md rounded-3xl p-7 sm:p-10" noValidate>
          <MistSparkles className="h-10 w-20" />
          <p className="mt-2 text-[11px] uppercase tracking-[0.36em] text-[#8A6A35]">{t("login.eyebrow", "Staff sign in")}</p>
          <h1 className="mt-2 font-[family-name:var(--font-cms-display)] text-5xl font-normal text-[#0B0B0B]">
            {t("login.title", "Welcome back")}<span className="text-[#B08D57]">.</span>
          </h1>
          <p className="mt-3 text-sm text-[#5E5A52]">{t("login.description", "Use your Scentub staff account. Access depends on your role.")}</p>

          <label className="mt-10 block text-xs uppercase tracking-[0.18em] text-[#5E5A52]" htmlFor="cms-email">
            {t("common.email", "Email")}
          </label>
          <input
            id="cms-email"
            type="email"
            dir="ltr"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-[#E2D6BF] bg-white/85 px-4 text-base text-[#0B0B0B] outline-none transition focus:border-[#B08D57] focus:bg-white"
          />

          <label className="mt-7 block text-xs uppercase tracking-[0.18em] text-[#5E5A52]" htmlFor="cms-password">
            {t("login.password", "Password")}
          </label>
          <div className="relative mt-2">
            <input
              id="cms-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#E2D6BF] bg-white/85 ps-4 pe-12 text-base text-[#0B0B0B] outline-none transition focus:border-[#B08D57] focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? t("login.hide_password", "Hide password") : t("login.show_password", "Show password")}
              aria-pressed={showPassword}
              className="absolute end-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#8F8676] transition hover:bg-[#F6EEDD] hover:text-[#8A6A35]"
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
            </button>
          </div>

          {error ? (
            <div className="mt-6">
              <Alert>{error}</Alert>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isLoading || !email || !password}
            className="mt-8 h-12 w-full rounded-xl bg-gradient-to-b from-[#A07A40] to-[#8A6A35] text-xs uppercase tracking-[0.3em] text-white shadow-[0_10px_24px_-12px_rgba(138,106,53,0.9)] transition hover:from-[#8A6A35] hover:to-[#76592B] disabled:opacity-50"
          >
            {isLoading ? t("login.signing_in", "Signing in…") : t("login.sign_in", "Sign in")}
          </button>
        </form>
      </section>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
