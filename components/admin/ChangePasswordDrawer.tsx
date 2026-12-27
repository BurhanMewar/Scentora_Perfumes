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
import { Alert } from "./ui";

const MIN_LENGTH = 8;

/** Signed-in staff member changes their own password. Other sessions are signed out by the API. */
export default function ChangePasswordDrawer({ onClose }: { onClose: () => void }) {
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
    if (form.next.length < MIN_LENGTH) return setError(`The new password needs at least ${MIN_LENGTH} characters.`);
    if (form.next !== form.confirm) return setError("The new passwords don't match.");
    if (form.next === form.current) return setError("Choose a password different from the current one.");
    const result = await dispatch(changeStaffPassword({ current_password: form.current, new_password: form.next }));
    if (changeStaffPassword.fulfilled.match(result)) setForm({ current: "", next: "", confirm: "" });
  }

  return (
    <Drawer
      open
      eyebrow="Your account"
      title="Change password"
      onClose={onClose}
      onSubmit={message ? onClose : submit}
      submitLabel={message ? "Done" : "Change password"}
      isSubmitting={isSaving}
      submitDisabled={!message && (!form.current || !form.next || !form.confirm)}
      error={error ?? apiError}
    >
      {message ? (
        <Alert tone="green">{message}</Alert>
      ) : (
        <>
          <TextField label="Current password" type="password" required autoComplete="current-password" value={form.current} onChange={(v) => set({ current: v })} />
          <TextField label="New password" type="password" required minLength={MIN_LENGTH} autoComplete="new-password" value={form.next} onChange={(v) => set({ next: v })} hint={`At least ${MIN_LENGTH} characters.`} />
          <TextField label="Confirm new password" type="password" required autoComplete="new-password" value={form.confirm} onChange={(v) => set({ confirm: v })} invalid={!!form.confirm && form.confirm !== form.next} />
          <p className="text-xs text-[#8F8676]">Your other signed-in sessions will be signed out. This one stays signed in.</p>
        </>
      )}
    </Drawer>
  );
}
