"use client";

import { useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { useAdminT } from "@/components/admin/i18n";
import { CheckField, Drawer, categoryTree, FormGrid, RowEditButton, SelectField, TextArea, TextField, blankToNull, blankToUndefined, isImageUrl, slugify, toNumberOrUndefined } from "@/components/admin/form";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, type Column } from "@/components/admin/ui";
import {
  clearCategoryError,
  createCategory,
  deleteCategory,
  fetchCategories,
  fetchCategoryLookup,
  fetchMoreCategories,
  selectCategoryLookup,
  selectCategoryState,
  updateCategory,
} from "@/slice/CategorySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CatalogQuery, Category, CategoryInput } from "@/types/models";

function CategoryDrawer({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectCategoryState);
  const lookup = useAppSelector(selectCategoryLookup);
  const isNew = !category;
  const [form, setForm] = useState({
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    image_url: category?.image_url ?? "",
    parent_category_id: category?.parent_category_id ?? "",
    display_order: String(category?.display_order ?? 0),
    is_active: category?.is_active ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  useEffect(() => {
    dispatch(clearCategoryError());
  }, [dispatch]);
  // A category can't be its own parent (or a child of its own children).
  const parents = lookup.filter((c) => c.id !== category?.id && c.parent_category_id !== category?.id);

  async function submit() {
    setError(null);
    if (form.image_url && !isImageUrl(form.image_url)) return setError(t("categories.error.image_url", "Image must be an https:// URL or a site path like /images/…"));
    const base = {
      name: form.name.trim(),
      description: form.description.trim(),
      is_active: form.is_active,
      display_order: toNumberOrUndefined(form.display_order),
      parent_category_id: form.parent_category_id || null,
    };
    const result = isNew
      ? await dispatch(createCategory({ ...base, slug: blankToUndefined(form.slug), image_url: blankToUndefined(form.image_url), parent_category_id: form.parent_category_id || undefined }))
      : await dispatch(
          updateCategory({
            id: category.id,
            input: { ...base, ...(form.slug.trim() ? { slug: form.slug.trim() } : {}), image_url: blankToNull(form.image_url) as CategoryInput["image_url"] },
          }),
        );
    if (createCategory.fulfilled.match(result) || updateCategory.fulfilled.match(result)) {
      void dispatch(fetchCategoryLookup());
      onClose();
    }
  }

  return (
    <Drawer
      open
      eyebrow={t("nav.task.catalog", "Catalog")}
      title={isNew ? t("categories.new_title", "New category") : t("common.edit_name", "Edit {name}", { name: category.name })}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? t("categories.create_button", "Create category") : t("common.save_changes", "Save changes")}
      isSubmitting={isCreating || isUpdating}
      submitDisabled={!form.name.trim()}
      error={error ?? updateError}
    >
      <FormGrid>
        <TextField label={t("common.name", "Name")} required value={form.name} onChange={(v) => set({ name: v, ...(isNew ? { slug: slugify(v) } : {}) })} />
        <TextField label={t("common.slug", "Slug")} value={form.slug} onChange={(v) => set({ slug: v })} hint={`/shop/${form.slug || "…"}`} />
      </FormGrid>
      <SelectField
        label={t("categories.parent", "Parent category")}
        value={form.parent_category_id}
        onChange={(v) => set({ parent_category_id: v })}
        options={categoryTree(parents)}
        placeholder={t("categories.parent_none", "None (top level)")}
      />
      <TextArea label={t("common.description", "Description")} value={form.description} onChange={(v) => set({ description: v })} rows={3} />
      <ImageUploadField label={t("common.image", "Image")} value={form.image_url} onChange={(v) => set({ image_url: v })} />
      <FormGrid>
        <TextField label={t("common.display_order", "Display order")} type="number" min={0} value={form.display_order} onChange={(v) => set({ display_order: v })} />
        <div className="pt-5">
          <CheckField label={t("common.active", "Active")} checked={form.is_active} onChange={(v) => set({ is_active: v })} />
        </div>
      </FormGrid>
    </Drawer>
  );
}

export default function CategoriesPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectCategoryState);
  const lookup = useAppSelector(selectCategoryLookup);
  const can = useCan("CATEGORIES");
  const { search, setSearch, scroll } = useListPage<CatalogQuery>((q) => fetchCategories(q), { more: fetchMoreCategories, meta });
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const nameOf = new Map(lookup.map((c) => [c.id, c.name]));

  useEffect(() => {
    void dispatch(fetchCategoryLookup());
  }, [dispatch]);

  const columns: Column<Category>[] = [
    { key: "name", header: t("categories.col.category", "Category"), render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "slug", header: t("common.slug", "Slug"), render: (c) => <code className="text-xs text-[#5E5A52]">/shop/{c.slug}</code> },
    { key: "parent", header: t("categories.col.parent", "Parent"), render: (c) => (c.parent_category_id ? nameOf.get(c.parent_category_id) ?? "—" : t("categories.top_level", "Top level")) },
    { key: "count", header: t("categories.col.products", "Products"), render: (c) => c.product_count },
    { key: "order", header: t("common.order", "Order"), render: (c) => c.display_order },
    {
      key: "active",
      header: t("common.active", "Active"),
      render: (c) => <Toggle label={t("common.active_toggle", "Active: {name}", { name: c.name })} checked={!!c.is_active} disabled={!can.update} onChange={(v) => dispatch(updateCategory({ id: c.id, input: { is_active: v } }))} />,
    },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (c) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(c)} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteCategory(c.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.catalog", "Catalog")}
      title={t("categories.title", "Categories")}
      description={t("categories.description", "Women, Men, Unisex… Categories in use by products can't be deleted.")}
      rows={items}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? error : (error ?? updateError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      actions={can.create ? <Button onClick={() => setEditing("new")}>{t("categories.new_button", "+ New category")}</Button> : null}
    >
      {editing ? <CategoryDrawer key={editing === "new" ? "new" : editing.id} category={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
