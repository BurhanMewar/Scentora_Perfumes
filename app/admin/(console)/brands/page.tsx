"use client";

import { useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, FormGrid, ImagePreview, RowEditButton, TextArea, TextField, blankToNull, blankToUndefined, isHttpUrl, isImageUrl, slugify, toNumberOrUndefined } from "@/components/admin/form";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, type Column } from "@/components/admin/ui";
import { clearBrandError, createBrand, deleteBrand, fetchBrands, fetchMoreBrands, selectBrandState, updateBrand } from "@/slice/BrandSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Brand, BrandInput, CatalogQuery } from "@/types/models";

function BrandDrawer({ brand, onClose }: { brand: Brand | null; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectBrandState);
  const isNew = !brand;
  const [form, setForm] = useState({
    name: brand?.name ?? "",
    slug: brand?.slug ?? "",
    description: brand?.description ?? "",
    logo_url: brand?.logo_url ?? "",
    website_url: brand?.website_url ?? "",
    display_order: String(brand?.display_order ?? 0),
    is_active: brand?.is_active ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearBrandError());
  }, [dispatch]);

  async function submit() {
    setError(null);
    if (form.logo_url && !isImageUrl(form.logo_url)) return setError("Logo must be an https:// URL or a site path like /images/…");
    if (form.website_url && !isHttpUrl(form.website_url)) return setError("Website must be a full URL starting with https://");
    const base = { name: form.name.trim(), description: form.description.trim(), is_active: form.is_active, display_order: toNumberOrUndefined(form.display_order) };
    const result = isNew
      ? await dispatch(createBrand({ ...base, slug: blankToUndefined(form.slug), logo_url: blankToUndefined(form.logo_url), website_url: blankToUndefined(form.website_url) }))
      : await dispatch(
          updateBrand({
            id: brand.id,
            input: {
              ...base,
              ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
              logo_url: blankToNull(form.logo_url) as BrandInput["logo_url"],
              website_url: blankToNull(form.website_url) as BrandInput["website_url"],
            },
          }),
        );
    if (createBrand.fulfilled.match(result) || updateBrand.fulfilled.match(result)) onClose();
  }

  return (
    <Drawer
      open
      eyebrow="Catalog"
      title={isNew ? "New brand" : `Edit ${brand.name}`}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? "Create brand" : "Save changes"}
      isSubmitting={isCreating || isUpdating}
      submitDisabled={!form.name.trim()}
      error={error ?? updateError}
    >
      <FormGrid>
        <TextField label="Name" required value={form.name} onChange={(v) => set({ name: v, ...(isNew ? { slug: slugify(v) } : {}) })} />
        <TextField label="Slug" value={form.slug} onChange={(v) => set({ slug: v })} hint={`/brands/${form.slug || "…"}`} />
      </FormGrid>
      <TextArea label="Description" value={form.description} onChange={(v) => set({ description: v })} rows={3} />
      <div className="flex items-end gap-3">
        <TextField className="flex-1" label="Logo URL" value={form.logo_url} onChange={(v) => set({ logo_url: v })} placeholder="/images/… or https://…" invalid={!!form.logo_url && !isImageUrl(form.logo_url)} />
        <ImagePreview src={form.logo_url} className="h-10 w-10" />
      </div>
      <TextField label="Website" type="url" value={form.website_url} onChange={(v) => set({ website_url: v })} placeholder="https://…" />
      <FormGrid>
        <TextField label="Display order" type="number" min={0} value={form.display_order} onChange={(v) => set({ display_order: v })} />
        <div className="pt-5">
          <CheckField label="Active" checked={form.is_active} onChange={(v) => set({ is_active: v })} />
        </div>
      </FormGrid>
    </Drawer>
  );
}

export default function BrandsPage() {
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectBrandState);
  const can = useCan("BRANDS");
  const { search, setSearch, scroll } = useListPage<CatalogQuery>((q) => fetchBrands(q), { more: fetchMoreBrands, meta });
  const [editing, setEditing] = useState<Brand | "new" | null>(null);

  const columns: Column<Brand>[] = [
    {
      key: "name",
      header: "Brand",
      render: (b) => (
        <div className="flex items-center gap-3">
          {b.logo_url ? <ImagePreview src={b.logo_url} className="h-9 w-9" /> : null}
          <span className="font-medium">{b.name}</span>
        </div>
      ),
    },
    { key: "slug", header: "Page", render: (b) => <code className="text-xs text-[#5E5A52]">/brands/{b.slug}</code> },
    { key: "count", header: "Products", render: (b) => b.product_count },
    { key: "order", header: "Order", render: (b) => b.display_order },
    {
      key: "active",
      header: "Active",
      render: (b) => <Toggle label={`Active: ${b.name}`} checked={!!b.is_active} disabled={!can.update} onChange={(v) => dispatch(updateBrand({ id: b.id, input: { is_active: v } }))} />,
    },
    {
      key: "x",
      header: "",
      className: "text-right whitespace-nowrap",
      render: (b) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(b)} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteBrand(b.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow="Catalog"
      title="Brands"
      description="The perfume houses shown on the storefront's Brands page."
      rows={items}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? error : (error ?? updateError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      actions={can.create ? <Button onClick={() => setEditing("new")}>+ New brand</Button> : null}
    >
      {editing ? <BrandDrawer key={editing === "new" ? "new" : editing.id} brand={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
