"use client";

import { useEffect, useMemo, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, FormGrid, RowEditButton, SelectField, TextField, blankToUndefined, toNumberOrUndefined } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, Button, type Column } from "@/components/admin/ui";
import { fetchCurrentStaff } from "@/slice/CmsAuthSlice";
import {
  clearPermissionTaskError,
  createPermissionTask,
  deletePermissionTask,
  fetchMorePermissionTasks,
  fetchPermissionTaskParents,
  fetchPermissionTasks,
  selectPermissionTaskParents,
  selectPermissionTaskState,
  updatePermissionTask,
} from "@/slice/PermissionTaskSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { PermissionTask } from "@/types/models";

const CODE = /^[A-Z][A-Z0-9_]*$/;

/** Menu order: each group (by display_order) followed by its children, depth-first. */
function treeOrder(tasks: PermissionTask[]) {
  const ids = new Set(tasks.map((t) => t.id));
  const byParent = new Map<string | null, PermissionTask[]>();
  for (const t of tasks) {
    const key = t.parent_id && ids.has(t.parent_id) ? t.parent_id : null;
    byParent.set(key, [...(byParent.get(key) ?? []), t]);
  }
  const sort = (list: PermissionTask[]) => [...list].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
  const out: { task: PermissionTask; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const task of sort(byParent.get(parent) ?? [])) {
      out.push({ task, depth });
      walk(task.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

function TaskDrawer({ task, onClose }: { task: PermissionTask | null; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectPermissionTaskState);
  const parents = useAppSelector(selectPermissionTaskParents);
  const isNew = !task;
  const [form, setForm] = useState({
    name: task?.name ?? "",
    code: task?.code ?? "",
    path: task?.path ?? "",
    parent_id: task?.parent_id ?? "",
    icon: task?.icon ?? "",
    display_order: String(task?.display_order ?? 0),
    is_menu: task?.is_menu ?? true,
    is_active: task?.is_active ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearPermissionTaskError());
  }, [dispatch]);

  async function submit() {
    setError(null);
    if (form.code && !CODE.test(form.code)) return setError(t("permission_tasks.error.code", "Code must be UPPER_SNAKE_CASE, e.g. GIFT_CARDS."));
    if (form.path && !form.path.startsWith("/")) return setError(t("permission_tasks.error.path", "Path must start with \"/\", e.g. /gift-cards."));
    const base = {
      name: form.name.trim(),
      parent_id: form.parent_id || null,
      display_order: toNumberOrUndefined(form.display_order),
      is_menu: form.is_menu,
      is_active: form.is_active,
    };
    const result = isNew
      ? await dispatch(createPermissionTask({ ...base, code: blankToUndefined(form.code), path: blankToUndefined(form.path), icon: blankToUndefined(form.icon) }))
      : await dispatch(updatePermissionTask({ id: task.id, input: { ...base, ...(form.code ? { code: form.code } : {}), path: form.path.trim(), icon: form.icon.trim() } }));
    if (createPermissionTask.fulfilled.match(result) || updatePermissionTask.fulfilled.match(result)) {
      void dispatch(fetchPermissionTaskParents());
      // The sidebar is built from the signed-in staff member's permission tree.
      void dispatch(fetchCurrentStaff());
      onClose();
    }
  }

  return (
    <Drawer
      open
      eyebrow={t("nav.task.user_management", "User Management")}
      title={isNew ? t("permission_tasks.new", "New permission task") : t("permission_tasks.edit_title", "Edit {name}", { name: task.name })}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? t("permission_tasks.create", "Create task") : t("common.save_changes", "Save changes")}
      isSubmitting={isCreating || isUpdating}
      submitDisabled={!form.name.trim()}
      error={error ?? updateError}
    >
      <TextField label={t("common.name", "Name")} required value={form.name} onChange={(v) => set({ name: v })} hint={t("permission_tasks.name_hint", "Shown in the sidebar and the role permission matrix.")} />
      <FormGrid>
        <TextField label={t("common.code", "Code")} value={form.code} onChange={(v) => set({ code: v.toUpperCase().replace(/[^A-Z0-9_]/g, "_") })} placeholder="GIFT_CARDS" hint={t("permission_tasks.code_hint", "Used by the API and by buttons to check access.")} />
        <TextField label={t("permission_tasks.path", "Path")} value={form.path} onChange={(v) => set({ path: v })} placeholder="/gift-cards" hint={form.path ? t("permission_tasks.opens", "Opens {url}", { url: `/admin${form.path}` }) : t("permission_tasks.path_hint", "Leave empty for a menu group.")} />
      </FormGrid>
      <SelectField
        label={t("permission_tasks.parent", "Parent group")}
        value={form.parent_id}
        onChange={(v) => set({ parent_id: v })}
        options={parents.filter((p) => p.id !== task?.id).map((p) => ({ value: p.id, label: p.name }))}
        placeholder={t("permission_tasks.parent_none", "None (top-level group)")}
      />
      <FormGrid>
        <TextField label={t("permission_tasks.icon", "Icon")} value={form.icon} onChange={(v) => set({ icon: v })} placeholder="gift" />
        <TextField label={t("common.display_order", "Display order")} type="number" min={0} value={form.display_order} onChange={(v) => set({ display_order: v })} />
      </FormGrid>
      <CheckField label={t("permission_tasks.show_in_menu", "Show in menu")} hint={t("permission_tasks.show_in_menu_hint", "Untick for permission-only tasks that have no sidebar entry.")} checked={form.is_menu} onChange={(v) => set({ is_menu: v })} />
      <CheckField label={t("common.active", "Active")} checked={form.is_active} onChange={(v) => set({ is_active: v })} />
    </Drawer>
  );
}

export default function PermissionTasksPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectPermissionTaskState);
  const can = useCan("PERMISSION_TASKS");
  const { scroll } = useListPage<ListQuery>((q) => fetchPermissionTasks(q), { limit: 100, searchKey: null, more: fetchMorePermissionTasks, meta });
  const [editing, setEditing] = useState<PermissionTask | "new" | null>(null);
  const parents = useAppSelector(selectPermissionTaskParents);
  const nameOf = new Map([...parents, ...items].map((p) => [p.id, p.name]));
  // All tasks fit in one page (API max 100), so the tree can be ordered client-side.
  const ordered = useMemo(() => treeOrder(items), [items]);
  const depthOf = new Map(ordered.map((o) => [o.task.id, o.depth]));
  const rows = ordered.map((o) => o.task);

  useEffect(() => {
    void dispatch(fetchPermissionTaskParents());
  }, [dispatch]);

  const columns: Column<PermissionTask>[] = [
    {
      key: "n",
      header: t("permission_tasks.col.task", "Task"),
      render: (row) => {
        const depth = depthOf.get(row.id) ?? 0;
        return (
          <span className={depth ? "text-[#2A2620]" : "font-semibold"} style={{ paddingInlineStart: depth * 20 }}>
            {depth ? <span className="me-2 inline-block text-[#C9BFAC] rtl:-scale-x-100" aria-hidden="true">└</span> : null}
            {row.name}
          </span>
        );
      },
    },
    { key: "c", header: t("common.code", "Code"), render: (row) => (row.code ? <code className="text-xs">{row.code}</code> : "—") },
    { key: "p", header: t("permission_tasks.path", "Path"), render: (row) => row.path ?? "—" },
    { key: "g", header: t("permission_tasks.col.group", "Group"), render: (row) => (row.parent_id ? nameOf.get(row.parent_id) ?? "—" : <Badge tone="gold">{t("permission_tasks.menu_group", "Menu group")}</Badge>) },
    { key: "o", header: t("common.order", "Order"), render: (row) => row.display_order },
    { key: "m", header: t("permission_tasks.col.menu", "Menu"), render: (row) => (row.is_menu ? t("common.yes", "Yes") : "—") },
    { key: "a", header: t("common.active", "Active"), render: (row) => <Toggle label={t("permission_tasks.active_toggle", "Active: {name}", { name: row.name })} checked={row.is_active} disabled={!can.update} onChange={(v) => dispatch(updatePermissionTask({ id: row.id, input: { is_active: v } }))} /> },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (row) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(row)} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deletePermissionTask(row.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.user_management", "User Management")}
      title={t("permission_tasks.title", "Permission tasks")}
      description={t("permission_tasks.description", "The screens and menu entries that permissions are granted on. Built-in tasks are protected.")}
      rows={rows}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? error : (error ?? updateError)}
      scroll={scroll}
      actions={can.create ? <Button onClick={() => setEditing("new")}>{t("permission_tasks.new_button", "+ New task")}</Button> : null}
    >
      {editing ? <TaskDrawer key={editing === "new" ? "new" : editing.id} task={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
