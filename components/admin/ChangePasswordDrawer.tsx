"use client";

import { useEffect, useState } from "react";
import {
  changeStaffPassword,
  clearPasswordStatus,
  selectStaffIsChangingPassword,
  selectStaffPasswordError,
  selectStaffPasswordMessage,
} from "@/slice/CmsAuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Drawer, TextField } from "./form";
import { useAdminT } from "./i18n";
import { Alert } from "./ui";

const MIN_LENGTH = 8;

/** Signed-in staff member changes their own password. Other sessions are signed out by the API. */
export default function ChangePasswordDrawer({ onClose }: { onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const isSaving = useAppSelector(selectStaffIsChangingPassword);
  const apiError = useAppSelector(selectStaffPasswordError);
  const message = useAppSelector(selectStaffPasswordMessage);
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearPasswordStatus());
    return () => void dispatch(clearPasswordStatus());
  }, [dispatch]);

  async function submit() {
    setError(null);
    if (form.next.length < MIN_LENGTH) return setError(t("password.error.min_length", "The new password needs at least {count} characters.", { count: MIN_LENGTH }));
    if (form.next !== form.confirm) return setError(t("password.error.mismatch", "The new passwords don't match."));
    if (form.next === form.current) return setError(t("password.error.same", "Choose a password different from the current one."));
    const result = await dispatch(changeStaffPassword({ current_password: form.current, new_password: form.next }));
    if (changeStaffPassword.fulfilled.match(result)) setForm({ current: "", next: "", confirm: "" });
  }

  return (
    <Drawer
      open
      eyebrow={t("appearance.eyebrow", "Your account")}
      title={t("topbar.user.change_password", "Change password")}
      onClose={onClose}
      onSubmit={message ? onClose : submit}
      submitLabel={message ? t("common.done", "Done") : t("topbar.user.change_password", "Change password")}
      isSubmitting={isSaving}
      submitDisabled={!message && (!form.current || !form.next || !form.confirm)}
      error={error ?? apiError}
    >
      {message ? (
        <Alert tone="green">{message}</Alert>
      ) : (
        <>
          <TextField label={t("password.current", "Current password")} type="password" required autoComplete="current-password" value={form.current} onChange={(v) => set({ current: v })} />
          <TextField label={t("password.new", "New password")} type="password" required minLength={MIN_LENGTH} autoComplete="new-password" value={form.next} onChange={(v) => set({ next: v })} hint={t("password.min_hint", "At least {count} characters.", { count: MIN_LENGTH })} />
          <TextField label={t("password.confirm", "Confirm new password")} type="password" required autoComplete="new-password" value={form.confirm} onChange={(v) => set({ confirm: v })} invalid={!!form.confirm && form.confirm !== form.next} />
          <p className="text-xs text-[#8F8676]">{t("password.sessions_note", "Your other signed-in sessions will be signed out. This one stays signed in.")}</p>
        </>
      )}
    </Drawer>
  );
}
