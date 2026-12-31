"use client";

import Select from "@/components/ui/Select";
import { type FormEvent, useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, RowEditButton, SelectField, TextField } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, Card, formatDate, type Column } from "@/components/admin/ui";
import { fetchRoleLookup, selectRoleLookup } from "@/slice/RoleSlice";
import { clearUserError, createUser, deleteUser, fetchMoreUsers, fetchUsers, forceLogoutUser, removeUserRole, selectUserState, setUserRole, updateUser } from "@/slice/UserSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsUser, UserQuery } from "@/types/models";

function UserDrawer({ user, onClose }: { user: CmsUser; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isUpdating, updateError } = useAppSelector(selectUserState);
  const roles = useAppSelector(selectRoleLookup);
  const [form, setForm] = useState({ name: user.name ?? "", email: user.email, password: "", is_active: user.is_active, role_id: user.role?.id ?? "" });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearUserError());
  }, [dispatch]);

  async function submit() {
    setError(null);
    if (form.password && form.password.length < 8) return setError(t("users.error.password_length", "A new password needs at least {min} characters.", { min: 8 }));
    const result = await dispatch(
      updateUser({
        id: user.id,
        input: {
          name: form.name.trim(),
          ...(form.email.trim().toLowerCase() !== user.email.toLowerCase() ? { email: form.email.trim() } : {}),
          ...(form.password ? { password: form.password } : {}),
          is_active: form.is_active,
        },
      }),
    );
    if (!updateUser.fulfilled.match(result)) return;
    if (form.role_id !== (user.role?.id ?? "")) {
      const roleResult = form.role_id ? await dispatch(setUserRole({ id: user.id, roleId: form.role_id })) : await dispatch(removeUserRole(user.id));
      if (roleResult.meta.requestStatus !== "fulfilled") return;
    }
    onClose();
  }

  return (
    <Drawer open eyebrow={t("nav.task.user_management", "User Management")} title={t("users.edit_title", "Edit {name}", { name: user.name || user.email })} onClose={onClose} onSubmit={submit} submitLabel={t("users.save", "Save user")} isSubmitting={isUpdating} submitDisabled={!form.email.trim()} error={error ?? updateError}>
      <TextField label={t("common.name", "Name")} value={form.name} onChange={(v) => set({ name: v })} autoComplete="off" />
      <TextField label={t("common.email", "Email")} type="email" required value={form.email} onChange={(v) => set({ email: v })} autoComplete="off" />
      <TextField label={t("users.new_password", "New password")} type="password" value={form.password} onChange={(v) => set({ password: v })} minLength={8} autoComplete="new-password" hint={t("users.new_password_hint", "Leave blank to keep the current password. Changing it signs the user out everywhere.")} />
      <SelectField label={t("users.role", "Role")} value={form.role_id} onChange={(v) => set({ role_id: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} placeholder={t("users.no_role", "No role")} />
      <CheckField label={t("common.active", "Active")} hint={t("users.active_hint", "Inactive users can't sign in.")} checked={form.is_active} onChange={(v) => set({ is_active: v })} />
    </Drawer>
  );
}

export default function UsersPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, isCreating, error, updateError, lastMessage } = useAppSelector(selectUserState);
  const roles = useAppSelector(selectRoleLookup);
  const can = useCan("USERS");
  const { search, setSearch, reload, scroll } = useListPage<UserQuery>((q) => fetchUsers(q), { more: fetchMoreUsers, meta });
  const [editing, setEditing] = useState<CmsUser | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role_id: "" });

  useEffect(() => {
    void dispatch(fetchRoleLookup());
  }, [dispatch]);

  async function add(event: FormEvent) {
    event.preventDefault();
    const result = await dispatch(createUser({ name: form.name || undefined, email: form.email, password: form.password, role_id: form.role_id || undefined }));
    if (createUser.fulfilled.match(result)) {
      setForm({ name: "", email: "", password: "", role_id: "" });
      reload();
    }
  }

  const columns: Column<CmsUser>[] = [
    { key: "n", header: t("users.col.user", "User"), render: (u) => <div><p className="font-medium">{u.name ?? "—"}</p><p className="text-xs text-[#8F8676]">{u.email}</p></div> },
    {
      key: "r",
      header: t("users.role", "Role"),
      render: (u) =>
        can.update ? (
          <Select
            size="sm"
            className="w-44"
            aria-label={t("users.role_for", "Role for {email}", { email: u.email })}
            value={u.role?.id ?? ""}
            onChange={(v) => void (v ? dispatch(setUserRole({ id: u.id, roleId: v })) : dispatch(removeUserRole(u.id))).then(reload)}
            placeholder={t("users.no_role", "No role")}
            clearable
            options={[
              ...roles.map((r) => ({ value: r.id, label: r.name })),
              ...(u.role && !roles.some((r) => r.id === u.role?.id) ? [{ value: u.role.id, label: u.role.name }] : []),
            ]}
          />
        ) : (
          u.role?.name ?? "—"
        ),
    },
    { key: "l", header: t("users.col.last_sign_in", "Last sign in"), render: (u) => formatDate(u.last_login_at) },
    { key: "a", header: t("common.active", "Active"), render: (u) => <Toggle label={t("users.active_toggle", "Active: {email}", { email: u.email })} checked={u.is_active} disabled={!can.update} onChange={(v) => dispatch(updateUser({ id: u.id, input: { is_active: v } }))} /> },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (u) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(u)} /> : null}
          {can.update ? <ConfirmButton label={t("users.sign_out", "Sign out")} confirmLabel={t("users.confirm", "Confirm")} onConfirm={() => dispatch(forceLogoutUser(u.id))} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteUser(u.id))} /> : null}
        </span>
      ),
    },
  ];

  const field = "h-10 rounded-lg border border-[#D9CFBC] px-3 text-sm";
  return (
    <ListPage eyebrow={t("nav.task.user_management", "User Management")} title={t("users.title", "Users")} description={t("users.description", "Staff and customer accounts. Each user has one role.")} rows={items} columns={columns} meta={meta} isLoading={isLoading} error={error ?? updateError} search={search} onSearch={setSearch} scroll={scroll}>
      {editing ? <UserDrawer key={editing.id} user={editing} onClose={() => (setEditing(null), reload())} /> : null}
      {lastMessage ? <p className="mb-3 text-sm text-[#1F6B3A]">{lastMessage}</p> : null}
      {can.create ? (
        <Card className="mb-6">
          <form onSubmit={add} className="flex flex-wrap items-end gap-3 p-5 text-sm">
            <label><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{t("common.name", "Name")}</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${field} w-44`} /></label>
            <label><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{t("common.email", "Email")}</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${field} w-56`} /></label>
            <label><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{t("users.password", "Password")}</span><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${field} w-44`} /></label>
            <Select label={t("users.role", "Role")} className="w-48" value={form.role_id} onChange={(v) => setForm({ ...form, role_id: v })} placeholder={t("users.choose", "Choose…")} clearable options={roles.map((r) => ({ value: r.id, label: r.name }))} />
            <Button type="submit" disabled={!form.email || form.password.length < 8 || isCreating}>{isCreating ? t("users.adding", "Adding…") : t("users.add", "Add user")}</Button>
          </form>
        </Card>
      ) : null}
    </ListPage>
  );
}
