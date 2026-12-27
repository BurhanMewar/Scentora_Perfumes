"use client";

import Select from "@/components/ui/Select";
import { type FormEvent, useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, RowEditButton, SelectField, TextField } from "@/components/admin/form";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, Card, formatDate, type Column } from "@/components/admin/ui";
import { fetchRoleLookup, selectRoleLookup } from "@/slice/RoleSlice";
import { clearUserError, createUser, deleteUser, fetchMoreUsers, fetchUsers, forceLogoutUser, removeUserRole, selectUserState, setUserRole, updateUser } from "@/slice/UserSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsUser, UserQuery } from "@/types/models";

function UserDrawer({ user, onClose }: { user: CmsUser; onClose: () => void }) {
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
    if (form.password && form.password.length < 8) return setError("A new password needs at least 8 characters.");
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
    <Drawer open eyebrow="User management" title={`Edit ${user.name || user.email}`} onClose={onClose} onSubmit={submit} submitLabel="Save user" isSubmitting={isUpdating} submitDisabled={!form.email.trim()} error={error ?? updateError}>
      <TextField label="Name" value={form.name} onChange={(v) => set({ name: v })} autoComplete="off" />
      <TextField label="Email" type="email" required value={form.email} onChange={(v) => set({ email: v })} autoComplete="off" />
      <TextField label="New password" type="password" value={form.password} onChange={(v) => set({ password: v })} minLength={8} autoComplete="new-password" hint="Leave blank to keep the current password. Changing it signs the user out everywhere." />
      <SelectField label="Role" value={form.role_id} onChange={(v) => set({ role_id: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} placeholder="No role" />
      <CheckField label="Active" hint="Inactive users can't sign in." checked={form.is_active} onChange={(v) => set({ is_active: v })} />
    </Drawer>
  );
}

export default function UsersPage() {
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
    { key: "n", header: "User", render: (u) => <div><p className="font-medium">{u.name ?? "—"}</p><p className="text-xs text-[#8F8676]">{u.email}</p></div> },
    {
      key: "r",
      header: "Role",
      render: (u) =>
        can.update ? (
          <Select
            size="sm"
            className="w-44"
            aria-label={`Role for ${u.email}`}
            value={u.role?.id ?? ""}
            onChange={(v) => void (v ? dispatch(setUserRole({ id: u.id, roleId: v })) : dispatch(removeUserRole(u.id))).then(reload)}
            placeholder="No role"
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
    { key: "l", header: "Last sign in", render: (u) => formatDate(u.last_login_at) },
    { key: "a", header: "Active", render: (u) => <Toggle label={`Active: ${u.email}`} checked={u.is_active} disabled={!can.update} onChange={(v) => dispatch(updateUser({ id: u.id, input: { is_active: v } }))} /> },
    {
      key: "x",
      header: "",
      className: "text-right whitespace-nowrap",
      render: (u) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(u)} /> : null}
          {can.update ? <ConfirmButton label="Sign out" confirmLabel="Confirm" onConfirm={() => dispatch(forceLogoutUser(u.id))} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteUser(u.id))} /> : null}
        </span>
      ),
    },
  ];

  const field = "h-10 rounded-lg border border-[#D9CFBC] px-3 text-sm";
  return (
    <ListPage eyebrow="User management" title="Users" description="Staff and customer accounts. Each user has one role." rows={items} columns={columns} meta={meta} isLoading={isLoading} error={error ?? updateError} search={search} onSearch={setSearch} scroll={scroll}>
      {editing ? <UserDrawer key={editing.id} user={editing} onClose={() => (setEditing(null), reload())} /> : null}
      {lastMessage ? <p className="mb-3 text-sm text-[#1F6B3A]">{lastMessage}</p> : null}
      {can.create ? (
        <Card className="mb-6">
          <form onSubmit={add} className="flex flex-wrap items-end gap-3 p-5 text-sm">
            <label><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${field} w-44`} /></label>
            <label><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Email</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${field} w-56`} /></label>
            <label><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Password</span><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${field} w-44`} /></label>
            <Select label="Role" className="w-48" value={form.role_id} onChange={(v) => setForm({ ...form, role_id: v })} placeholder="Choose…" clearable options={roles.map((r) => ({ value: r.id, label: r.name }))} />
            <Button type="submit" disabled={!form.email || form.password.length < 8 || isCreating}>{isCreating ? "Adding…" : "Add user"}</Button>
          </form>
        </Card>
      ) : null}
    </ListPage>
  );
}
