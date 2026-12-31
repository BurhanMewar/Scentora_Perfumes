"use client";

import { useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { useAdminT } from "@/components/admin/i18n";
import { CheckField, Drawer, FormGrid, ImagePreview, MultiSelect, RowEditButton, TextArea, TextField, blankToNull, blankToUndefined, isImageUrl, slugify, toNumberOrUndefined } from "@/components/admin/form";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, Spinner, type Column } from "@/components/admin/ui";
import { fetchProductLookup, selectCmsProductLookup } from "@/slice/CmsProductSlice";
import {
  clearCollectionError,
  createCollection,
  deleteCollection,
  fetchCollectionById,
  fetchCollections,
  fetchMoreCollections,
  saveCollectionProducts,
  selectCollectionIsSavingProducts,
  selectCollectionState,
  updateCollection,
} from "@/slice/CollectionSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CatalogQuery, Collection, CollectionInput } from "@/types/models";

const linesOf = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

function CollectionForm({ collection, onClose }: { collection: Collection | null; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectCollectionState);
  const isSavingProducts = useAppSelector(selectCollectionIsSavingProducts);
  const products = useAppSelector(selectCmsProductLookup);
  const isNew = !collection;
  const [form, setForm] = useState({
    name: collection?.name ?? "",
    slug: collection?.slug ?? "",
    description: collection?.description ?? "",
    image_url: collection?.image_url ?? "",
    images: (collection?.images ?? []).join("\n"),
    count_label: collection?.count_label ?? "",
    display_order: String(collection?.display_order ?? 0),
    is_active: collection?.is_active ?? true,
  });
  const [productIds, setProductIds] = useState<string[]>(collection?.product_ids ?? []);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    setError(null);
    const gallery = linesOf(form.images);
    if (form.image_url && !isImageUrl(form.image_url)) return setError(t("collections.error.cover_url", "Cover image must be an https:// URL or a site path like /images/…"));
    const bad = gallery.find((u) => !isImageUrl(u));
    if (bad) return setError(t("collections.error.gallery_url", "Gallery image “{url}” isn’t an https:// URL or site path.", { url: bad }));
    const base = {
      name: form.name.trim(),
      description: form.description.trim(),
      images: gallery,
      count_label: form.count_label.trim(),
      is_active: form.is_active,
      display_order: toNumberOrUndefined(form.display_order),
    };
    const result = isNew
      ? await dispatch(createCollection({ ...base, slug: blankToUndefined(form.slug), image_url: blankToUndefined(form.image_url), count_label: blankToUndefined(form.count_label) }))
      : await dispatch(
          updateCollection({
            id: collection.id,
            input: { ...base, ...(form.slug.trim() ? { slug: form.slug.trim() } : {}), image_url: blankToNull(form.image_url) as CollectionInput["image_url"] },
          }),
        );
    if (!createCollection.fulfilled.match(result) && !updateCollection.fulfilled.match(result)) return;
    const id = result.payload.data.id;
    const before = [...(collection?.product_ids ?? [])].sort().join(",");
    if ([...productIds].sort().join(",") !== before) {
      const saved = await dispatch(saveCollectionProducts({ id, productIds }));
      if (!saveCollectionProducts.fulfilled.match(saved)) return;
    }
    onClose();
  }

  return (
    <Drawer
      open
      wide
      eyebrow={t("nav.task.catalog", "Catalog")}
      title={isNew ? t("collections.new_title", "New collection") : t("common.edit_name", "Edit {name}", { name: collection.name })}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? t("collections.create_button", "Create collection") : t("common.save_changes", "Save changes")}
      isSubmitting={isCreating || isUpdating || isSavingProducts}
      submitDisabled={!form.name.trim()}
      error={error ?? updateError}
    >
      <FormGrid>
        <TextField label={t("common.name", "Name")} required value={form.name} onChange={(v) => set({ name: v, ...(isNew ? { slug: slugify(v) } : {}) })} />
        <TextField label={t("common.slug", "Slug")} value={form.slug} onChange={(v) => set({ slug: v })} hint={`/collections/${form.slug || "…"}`} />
      </FormGrid>
      <TextArea label={t("common.description", "Description")} value={form.description} onChange={(v) => set({ description: v })} rows={3} />
      <ImageUploadField label={t("collections.cover_image", "Cover image")} value={form.image_url} onChange={(v) => set({ image_url: v })} />
      <TextArea label={t("collections.gallery_images", "Gallery images")} value={form.images} onChange={(v) => set({ images: v })} rows={4} mono hint={t("collections.gallery_hint", "One URL or site path per line. Uploads below are added to the list.")} />
      <ImageUploadField
        label={t("collections.add_gallery_image", "Add a gallery image")}
        value=""
        allowUrl={false}
        onChange={(url) => url && setForm((f) => ({ ...f, images: [...linesOf(f.images), url].join("\n") }))}
      />
      {linesOf(form.images).length ? (
        <div className="flex flex-wrap gap-2">
          {linesOf(form.images).map((u, i) => <ImagePreview key={`${u}-${i}`} src={u} className="h-14 w-14" />)}
        </div>
      ) : null}
      <FormGrid cols={3}>
        <TextField label={t("collections.count_label", "Count label")} value={form.count_label} onChange={(v) => set({ count_label: v })} placeholder={t("collections.count_label_placeholder", "120+ Products")} />
        <TextField label={t("common.display_order", "Display order")} type="number" min={0} value={form.display_order} onChange={(v) => set({ display_order: v })} />
        <div className="pt-5">
          <CheckField label={t("common.active", "Active")} checked={form.is_active} onChange={(v) => set({ is_active: v })} />
        </div>
      </FormGrid>
      <MultiSelect
        label={t("collections.products_in", "Products in this collection")}
        options={products.map((p) => ({ value: p.id, label: p.name, sub: p.is_active ? p.model_no : t("collections.product_inactive", "{model} · inactive", { model: p.model_no }) }))}
        selected={productIds}
        onChange={setProductIds}
        maxHeight={300}
      />
    </Drawer>
  );
}

/** Loads the collection (with its product ids) before showing the form. */
function CollectionDrawer({ editing, onClose }: { editing: Collection | "new"; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { current, isDetailLoading, error } = useAppSelector(selectCollectionState);
  const id = editing === "new" ? null : editing.id;

  useEffect(() => {
    dispatch(clearCollectionError());
    void dispatch(fetchProductLookup());
    if (id) void dispatch(fetchCollectionById(id));
  }, [dispatch, id]);

  if (!id) return <CollectionForm collection={null} onClose={onClose} />;
  if (isDetailLoading || current?.id !== id) {
    return (
      <Drawer open title={t("collections.edit_title", "Edit collection")} onClose={onClose} error={isDetailLoading ? null : error}>
        {isDetailLoading || !error ? <Spinner /> : null}
      </Drawer>
    );
  }
  return <CollectionForm key={current.id} collection={current} onClose={onClose} />;
}

export default function CollectionsPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectCollectionState);
  const can = useCan("COLLECTIONS");
  const { search, setSearch, scroll } = useListPage<CatalogQuery>((q) => fetchCollections(q), { more: fetchMoreCollections, meta });
  const [editing, setEditing] = useState<Collection | "new" | null>(null);

  const columns: Column<Collection>[] = [
    {
      key: "name",
      header: t("collections.col.collection", "Collection"),
      render: (c) => (
        <div className="flex items-center gap-3">
          {c.image_url ? <ImagePreview src={c.image_url} className="h-10 w-10" /> : null}
          <span className="font-medium">{c.name}</span>
        </div>
      ),
    },
    { key: "slug", header: t("collections.col.page", "Page"), render: (c) => <code className="text-xs text-[#5E5A52]">/collections/{c.slug}</code> },
    { key: "count", header: t("collections.col.products", "Products"), render: (c) => c.product_count },
    { key: "order", header: t("common.order", "Order"), render: (c) => c.display_order },
    {
      key: "active",
      header: t("common.active", "Active"),
      render: (c) => <Toggle label={t("common.active_toggle", "Active: {name}", { name: c.name })} checked={!!c.is_active} disabled={!can.update} onChange={(v) => dispatch(updateCollection({ id: c.id, input: { is_active: v } }))} />,
    },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (c) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(c)} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteCollection(c.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.catalog", "Catalog")}
      title={t("collections.title", "Collections")}
      description={t("collections.description", "Curated groups of products. Deleting a collection keeps its products.")}
      rows={items}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? null : (error ?? updateError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      actions={can.create ? <Button onClick={() => setEditing("new")}>{t("collections.new_button", "+ New collection")}</Button> : null}
    >
      {editing ? <CollectionDrawer key={editing === "new" ? "new" : editing.id} editing={editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
