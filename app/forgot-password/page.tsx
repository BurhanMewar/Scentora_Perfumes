"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { clearPasswordState, requestPasswordReset, resetPassword, selectAuth } from "@/slice/AuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import AuthFrame, { AuthCard, FloatingInput } from "@/components/store/AuthFrame";
import { useT } from "@/i18n/I18nProvider";

const primary = "sf-btn sf-btn-primary mt-4 w-full";

/** Two steps: email a one-time code (POST /storefront/auth/forgot-password), then code + new password (reset-password). */
export default function ForgotPasswordPage() {
  const dispatch = useAppDispatch();
  const { isPasswordLoading, passwordError, passwordMessage } = useAppSelector(selectAuth);
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const t = usePageTexts("auth");
  const ts = useT("storefront");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(clearPasswordState());
  }, [dispatch]);

  async function requestCode(event?: FormEvent) {
    event?.preventDefault();
    const result = await dispatch(requestPasswordReset({ email: email.trim() }));
    if (requestPasswordReset.fulfilled.match(result)) setStep("reset");
  }

  async function submitReset(event: FormEvent) {
    event.preventDefault();
    setLocalError(null);
    if (password.length < 8) return setLocalError(ts("account.password_too_short", "Your new password must be at least 8 characters."));
    if (password !== confirm) return setLocalError(ts("auth.password_mismatch", "The two passwords don't match."));
    const result = await dispatch(resetPassword({ email: email.trim(), otp: otp.trim(), new_password: password }));
    if (resetPassword.fulfilled.match(result)) setStep("done");
  }

  const error = localError ?? passwordError;

  return (
    <AuthFrame
      breadcrumbs={[{ label: ts("header.sign_in", "Sign in"), href: "/account/login" }, { label: ts("auth.reset_password", "Reset password") }]}
      line={ts("auth.reset_line", "A moment to restore your ritual.")}
    >
      <AuthCard eyebrow={ts("header.account", "Account")} title={step === "done" ? ts("auth.password_updated", "Password updated") : t("forgot_title", ts("auth.reset_password", "Reset password"))}>
        {step === "request" ? (
          <form onSubmit={requestCode} noValidate className="space-y-3">
            <p className="mt-2 text-[14px] leading-relaxed text-[#5E5A52]">{t("forgot_subtitle", "Enter the email on your account and we’ll send you a one-time code.")}</p>
            <FloatingInput label={ts("account.email", "Email")} type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" className="!mt-7" />
            {error ? <ErrorNote text={error} /> : null}
            <button type="submit" disabled={isPasswordLoading || !email.includes("@")} className={primary}>
              {isPasswordLoading ? ts("auth.sending", "Sending…") : t("forgot_button", ts("auth.send_code", "Send code"))}
            </button>
          </form>
        ) : null}

        {step === "reset" ? (
          <form onSubmit={submitReset} noValidate className="space-y-3">
            <p className="mt-2 text-[14px] leading-relaxed text-[#5E5A52]">
              {sentence(passwordMessage || ts("auth.code_sent", "If an account exists for that email, a code is on its way"))}{" "}
              {ts("auth.enter_code", "Enter the 6-digit code below with your new password.")}
            </p>
            <p className="inline-flex rounded-full bg-[#F6EEDD] px-3 py-1 text-[13px] text-[#7A5A28]" dir="ltr">
              {email}
            </p>
            <FloatingInput
              label={ts("auth.code", "Code")}
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={otp}
              maxLength={6}
              pattern="[0-9]{6}"
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="!mt-5 [&_input]:tracking-[0.4em]"
            />
            <FloatingInput label={ts("auth.new_password", "New password (8+ characters)")} type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            <FloatingInput label={ts("account.confirm_password", "Confirm new password")} type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            {error ? <ErrorNote text={error} /> : null}
            <button type="submit" disabled={isPasswordLoading || otp.length !== 6 || !password} className={primary}>
              {isPasswordLoading ? ts("common.updating", "Updating…") : t("reset_button", ts("auth.set_new_password", "Set new password"))}
            </button>
            <div className="flex justify-between text-[13px] text-[#5E5A52]">
              <button type="button" onClick={() => setStep("request")} className="min-h-11 underline-offset-4 hover:text-[#0B0B0B] hover:underline">
                {ts("auth.use_another_email", "Use another email")}
              </button>
              <button type="button" onClick={() => void requestCode()} disabled={isPasswordLoading} className="min-h-11 underline-offset-4 hover:text-[#0B0B0B] hover:underline disabled:opacity-40">
                {ts("auth.resend_code", "Resend code")}
              </button>
            </div>
          </form>
        ) : null}

        {step === "done" ? (
          <>
            <p className="mt-2 text-[14px] leading-relaxed text-[#5E5A52]">
              {sentence(passwordMessage || ts("auth.password_changed", "Your password has been changed"))}{" "}
              {ts("auth.signed_out_everywhere", "For your security you were signed out everywhere — sign in with your new password.")}
            </p>
            <Link href="/account/login" className={`${primary} mt-7`}>
              {ts("header.sign_in", "Sign in")}
            </Link>
          </>
        ) : null}

        {step !== "done" ? (
          <p className="mt-6 text-center text-[13px] text-[#5E5A52]">
            {ts("auth.remembered", "Remembered it?")}{" "}
            <Link href="/account/login" className="text-[#7A5A28] underline underline-offset-4">
              {ts("header.sign_in", "Sign in")}
            </Link>
          </p>
        ) : null}
      </AuthCard>
    </AuthFrame>
  );
}

/** API messages may lack a closing full stop. */
function sentence(text: string) {
  return /[.!?؟。]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-[#F2C9C4] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A3271B]" role="alert">
      {text}
    </p>
  );
}
