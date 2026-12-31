"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { CheckField, Drawer, RowEditButton, TextArea, TextField } from "@/components/admin/form";
import { taskName } from "@/components/admin/breadcrumbs";
import { msg, tm, useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { Alert, Badge, Button, Card, CardHeader, PageHeader, Spinner } from "@/components/admin/ui";
import {
  clearRoleError,
  createRole,
  deleteRole,
  fetchMoreRoles,
  fetchRolePermissions,
  fetchRoles,
  saveRolePermissions,
  selectRoleIsSavingPermissions,
  selectRolePermissions,
  selectRolePermissionsIsLoading,
  selectRoleState,
  togglePermission,
  updateRole,
} from "@/slice/RoleSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PermissionFlagsInput, Role, RolePermission } from "@/types/models";

const FLAGS = [
  ["can_view", msg("roles.flag.view", "View")],
  ["can_create", msg("roles.flag.create", "Create")],
  ["can_update", msg("roles.flag.update", "Update")],
  ["can_delete", msg("roles.flag.delete", "Delete")],
] as const;

/** Flat task list → depth-first order with indent level, so the matrix reads like the menu. */
function orderTree(rows: RolePermission[]) {
  const children = new Map<string | null, RolePermission[]>();
  for (const row of rows) {
    const key = row.parent_id && rows.some((r) => r.permission_task_id === row.parent_id) ? row.parent_id : null;
    children.set(key, [...(children.get(key) ?? []), row]);
  }
  const out: { row: RolePermission; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const row of (children.get(parent) ?? []).sort((a, b) => a.display_order - b.display_order)) {
      out.push({ row, depth });
      walk(row.permission_task_id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

function Matrix({ role }: { role: Role }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const saved = useAppSelector(selectRolePermissions);
  const isLoading = useAppSelector(selectRolePermissionsIsLoading);
  const isSaving = useAppSelector(selectRoleIsSavingPermissions);
  const { updateError, lastMessage } = useAppSelector(selectRoleState);
  const can = useCan("ROLES");
  const [draft, setDraft] = useState<RolePermission[] | null>(null);
  const rows = draft ?? saved;
  const ordered = useMemo(() => orderTree(rows), [rows]);
  const locked = role.is_super_admin || role.name.toLowerCase() === "super admin";
  const editable = can.update && !locked;

  useEffect(() => {
    void dispatch(fetchRolePermissions(role.id));
  }, [dispatch, role.id]);

  function toggle(taskId: string, flag: (typeof FLAGS)[number][0]) {
    const next: PermissionFlagsInput[] = togglePermission(rows, taskId, flag);
    setDraft(rows.map((r) => ({ ...r, ...next.find((n) => n.permission_task_id === r.permission_task_id) })));
  }

  async function save() {
    const result = await dispatch(
      saveRolePermissions({
        id: role.id,
        permissions: rows.map(({ permission_task_id, can_view, can_create, can_update, can_delete }) => ({ permission_task_id, can_view, can_create, can_update, can_delete })),
      }),
    );
    if (saveRolePermissions.fulfilled.match(result)) setDraft(null);
  }

  return (
    <Card className="flex flex-col overflow-hidden xl:min-h-0">
      <CardHeader
        title={t("roles.permissions_title", "{role} · permissions", { role: role.name })}
        action={
          editable ? (
            <div className="flex gap-2">
              {draft ? <Button variant="ghost" onClick={() => setDraft(null)}>{t("roles.discard", "Discard")}</Button> : null}
              <Button onClick={save} disabled={!draft || isSaving}>{isSaving ? t("common.saving", "Saving…") : t("roles.save_permissions", "Save permissions")}</Button>
            </div>
          ) : locked ? (
            <Badge tone="gold">{t("roles.system_full_access", "System role · always full access")}</Badge>
          ) : null
        }
      />
      {updateError ? <div className="p-4"><Alert>{updateError}</Alert></div> : null}
      {lastMessage && !draft ? <p className="px-5 pt-3 text-sm text-[#1F6B3A]">{lastMessage}</p> : null}
      {isLoading && !rows.length ? (
        <Spinner />
      ) : (
        <div className="max-h-[70vh] overflow-auto overscroll-contain xl:max-h-none xl:min-h-0 xl:flex-1">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="bg-[#FBF8F2] text-[11px] uppercase tracking-[0.14em] text-[#5E5A52]">
                <th scope="col" className="sticky top-0 z-10 bg-[#FBF8F2] px-5 py-3 text-start font-medium shadow-[inset_0_-1px_0_#ECE4D4]">{t("roles.col.task", "Permission task")}</th>
                {FLAGS.map(([flag, label]) => <th key={flag} scope="col" className="sticky top-0 z-10 w-24 bg-[#FBF8F2] px-2 py-3 font-medium shadow-[inset_0_-1px_0_#ECE4D4]">{tm(t, label)}</th>)}
              </tr>
            </thead>
            <tbody>
              {ordered.map(({ row, depth }) => (
                <tr key={row.permission_task_id} className={`border-t border-[#F1EBDF] ${depth === 0 ? "bg-[#FDFBF7]" : ""}`}>
                  <th scope="row" className={`px-5 py-2 text-start ${depth === 0 ? "font-semibold" : "font-normal"}`} style={{ paddingInlineStart: 20 + depth * 20 }}>
                    {taskName(t, row)}
                    {row.path ? <span className="ms-2 text-xs font-normal text-[#8F8676]">{row.path}</span> : null}
                  </th>
                  {FLAGS.map(([flag, label]) => (
                    <td key={flag} className="text-center">
                      <label className="inline-grid h-10 w-10 cursor-pointer place-items-center">
                        <input
                          type="checkbox"
                          aria-label={t("roles.flag_aria", "{action} {task}", { action: tm(t, label), task: taskName(t, row) })}
                          checked={row[flag]}
                          disabled={!editable}
                          onChange={() => toggle(row.permission_task_id, flag)}
                          className="h-4 w-4 accent-[#0B0B0B]"
                        />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function RoleDrawer({ role, onClose }: { role: Role; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isUpdating, updateError } = useAppSelector(selectRoleState);
  const locked = role.is_super_admin || role.name.toLowerCase() === "super admin";
  const [form, setForm] = useState({ name: role.name, description: role.description ?? "", is_active: role.is_active, is_storefront: role.is_storefront });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearRoleError());
  }, [dispatch]);

  async function submit() {
    const input = locked
      ? { description: form.description.trim() }
      : { name: form.name.trim(), description: form.description.trim(), is_active: form.is_active, is_storefront: form.is_storefront };
    const result = await dispatch(updateRole({ id: role.id, input }));
    if (updateRole.fulfilled.match(result)) onClose();
  }

  return (
    <Drawer
      open
      eyebrow={t("nav.task.user_management", "User Management")}
      title={t("roles.edit_title", "Edit {name}", { name: role.name })}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={t("roles.save", "Save role")}
      isSubmitting={isUpdating}
      submitDisabled={!form.name.trim()}
      error={updateError}
    >
      {locked ? <Alert tone="green">{t("roles.super_admin_locked", "Super Admin is a protected system role: only its description can change.")}</Alert> : null}
      <TextField label={t("common.name", "Name")} required value={form.name} onChange={(v) => set({ name: v })} disabled={locked} />
      <TextArea label={t("common.description", "Description")} value={form.description} onChange={(v) => set({ description: v })} rows={3} />
      <CheckField label={t("common.active", "Active")} hint={t("roles.active_hint", "Inactive roles grant no permissions.")} checked={form.is_active} onChange={(v) => set({ is_active: v })} disabled={locked} />
      <CheckField
        label={t("roles.storefront_role", "Storefront role")}
        hint={t("roles.storefront_hint", "For shopper accounts (storefront permissions) rather than CMS staff.")}
        checked={form.is_storefront}
        onChange={(v) => set({ is_storefront: v })}
        disabled={locked || role.is_system_role}
      />
    </Drawer>
  );
}

export default function RolesPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, isLoadingMore, isCreating, error } = useAppSelector(selectRoleState);
  const can = useCan("ROLES");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = items.find((r) => r.id === editingId) ?? null;
  const [name, setName] = useState("");
  const selected = items.find((r) => r.id === selectedId) ?? items.find((r) => !r.is_storefront && r.name !== "Super Admin") ?? items[0] ?? null;

  useEffect(() => {
    void dispatch(fetchRoles({ page: 1, limit: 50 }));
  }, [dispatch]);

  async function add(event: FormEvent) {
    event.preventDefault();
    const result = await dispatch(createRole({ name }));
    if (createRole.fulfilled.match(result)) {
      setName("");
      setSelectedId(result.payload.data.id);
    }
  }

  return (
    <div className="flex flex-col xl:min-h-0 xl:flex-1">
      <PageHeader eyebrow={t("nav.task.user_management", "User Management")} title={t("roles.title", "Roles & permissions")} description={t("roles.description", "Choose a role, tick what it may view, create, update or delete, then save. Changes apply immediately.")} />
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
      <div className="grid gap-6 xl:min-h-0 xl:flex-1 xl:grid-cols-[300px_1fr] xl:grid-rows-[minmax(0,1fr)]">
        <div className="flex flex-col gap-4 xl:min-h-0">
          <Card className="flex flex-col overflow-hidden xl:min-h-0 xl:flex-1">
            {isLoading && !items.length ? (
              <Spinner />
            ) : (
              <ul className="max-h-[60vh] overflow-y-auto overscroll-contain xl:max-h-none xl:min-h-0 xl:flex-1">
                <li className="sticky top-0 z-10 flex items-center justify-between bg-[#FBF8F2] px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-[#5E5A52] shadow-[inset_0_-1px_0_#ECE4D4]">
                  <span>{t("roles.list_title", "Roles")}</span>
                  <span>{meta?.totalItems ?? items.length}</span>
                </li>
                {items.map((r) => (
                  <li key={r.id} className="border-t border-[#F1EBDF] first:border-0">
                    <div className={`flex items-center justify-between gap-2 px-4 py-3 ${selected?.id === r.id ? "bg-[#FBF7EF]" : ""}`}>
                      <button type="button" onClick={() => setSelectedId(r.id)} aria-pressed={selected?.id === r.id} className="min-h-10 flex-1 text-start">
                        <span className="block text-sm font-medium">{r.name}</span>
                        <span className="mt-1 flex gap-1">
                          {r.is_system_role ? <Badge tone="gold">{t("roles.badge.system", "System")}</Badge> : null}
                          <Badge tone={r.is_storefront ? "green" : "blue"}>{r.is_storefront ? t("roles.badge.storefront", "Storefront") : t("roles.badge.cms", "CMS")}</Badge>
                          {!r.is_active ? <Badge>{t("common.inactive", "Inactive")}</Badge> : null}
                        </span>
                      </button>
                      <span className="flex shrink-0 items-center">
                        {can.update ? <RowEditButton onClick={() => setEditingId(r.id)} /> : null}
                        {can.delete && !r.is_system_role ? <ConfirmButton onConfirm={() => dispatch(deleteRole(r.id))} /> : null}
                      </span>
                    </div>
                  </li>
                ))}
                {meta?.hasNextPage ? (
                  <li className="border-t border-[#F1EBDF] px-4 py-3 text-center">
                    <Button variant="secondary" disabled={isLoadingMore} onClick={() => dispatch(fetchMoreRoles({ page: meta.page + 1, limit: 50 }))}>
                      {isLoadingMore ? t("roles.loading", "Loading…") : t("roles.load_more", "Load more roles")}
                    </Button>
                  </li>
                ) : null}
              </ul>
            )}
          </Card>
          {can.create ? (
            <Card>
              <form onSubmit={add} className="flex gap-2 p-4">
                <label className="sr-only" htmlFor="new-role">{t("roles.new_name", "New role name")}</label>
                <input id="new-role" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("roles.new_placeholder", "New role, e.g. Catalog Manager")} className="h-10 flex-1 rounded-lg border border-[#D9CFBC] px-3 text-sm" />
                <Button type="submit" disabled={!name || isCreating}>{t("common.add", "Add")}</Button>
              </form>
            </Card>
          ) : null}
        </div>
        {selected ? <Matrix key={selected.id} role={selected} /> : null}
      </div>
      {editing ? <RoleDrawer key={editing.id} role={editing} onClose={() => setEditingId(null)} /> : null}
    </div>
  );
}
