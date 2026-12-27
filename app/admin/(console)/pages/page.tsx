"use client";

import { useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, FormGrid, FormSection, RowEditButton, TextArea, TextField, blankToUndefined, slugify } from "@/components/admin/form";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, Button, Spinner, formatDate, type Column } from "@/components/admin/ui";
import { clearPageError, createPage, deletePage, fetchMorePages, fetchPageById, fetchPages, selectPageState, updatePage } from "@/slice/PageSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ContentQuery, Page } from "@/types/models";

function PageForm({ page, onClose }: { page: Page | null; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectPageState);
  const isNew = !page;
  const [form, setForm] = useState({
    title: page?.title ?? "",
    slug: page?.slug ?? "",
    content: page?.content ?? "",
    seo_title: page?.seo_title ?? "",
    seo_description: page?.seo_description ?? "",
    is_published: page?.is_published ?? false,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    const base = { title: form.title.trim(), content: form.content, seo_title: form.seo_title.trim(), seo_description: form.seo_description.trim(), is_published: form.is_published };
    const result = isNew
      ? await dispatch(createPage({ ...base, slug: blankToUndefined(form.slug), seo_title: blankToUndefined(form.seo_title), seo_description: blankToUndefined(form.seo_description) }))
      : await dispatch(updatePage({ id: page.id, input: { ...base, ...(form.slug.trim() ? { slug: form.slug.trim() } : {}) } }));
    if (createPage.fulfilled.match(result) || updatePage.fulfilled.match(result)) onClose();
  }

  return (
    <Drawer
      open
      wide
      eyebrow="Content"
      title={isNew ? "New page" : `Edit ${page.title}`}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? "Create page" : "Save changes"}
      isSubmitting={isCreating || isUpdating}
      submitDisabled={!form.title.trim() || !form.content.trim()}
      error={updateError}
      footerExtra={page?.published_at ? <span className="text-xs text-[#8F8676]">Published {formatDate(page.published_at)}</span> : null}
    >
      <FormGrid>
        <TextField label="Title" required value={form.title} onChange={(v) => set({ title: v, ...(isNew ? { slug: slugify(v) } : {}) })} />
        <TextField label="Slug" value={form.slug} onChange={(v) => set({ slug: v })} hint={`Storefront: /${form.slug || "…"}`} />
      </FormGrid>
      <TextArea label="Content" required value={form.content} onChange={(v) => set({ content: v })} rows={16} hint="Plain text or HTML, as rendered by the storefront page." />
      <FormSection title="Search engines">
        <TextField label="SEO title" value={form.seo_title} onChange={(v) => set({ seo_title: v })} hint={`${form.seo_title.length}/60 recommended`} />
        <TextArea label="SEO description" value={form.seo_description} onChange={(v) => set({ seo_description: v })} rows={2} hint={`${form.seo_description.length}/160 recommended`} />
      </FormSection>
      <CheckField label="Published" hint="Unpublished pages return 404 on the storefront." checked={form.is_published} onChange={(v) => set({ is_published: v })} />
    </Drawer>
  );
}

function PageDrawer({ editing, onClose }: { editing: Page | "new"; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { current, isDetailLoading, error } = useAppSelector(selectPageState);
  const id = editing === "new" ? null : editing.id;

  useEffect(() => {
    dispatch(clearPageError());
    if (id) void dispatch(fetchPageById(id));
  }, [dispatch, id]);

  if (!id) return <PageForm page={null} onClose={onClose} />;
  if (isDetailLoading || current?.id !== id) {
    return (
      <Drawer open title="Edit page" onClose={onClose} error={isDetailLoading ? null : error}>
        {isDetailLoading || !error ? <Spinner /> : null}
      </Drawer>
    );
  }
  return <PageForm key={current.id} page={current} onClose={onClose} />;
}

export default function PagesPage() {
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectPageState);
  const can = useCan("PAGES");
  const { search, setSearch, scroll } = useListPage<ContentQuery>((q) => fetchPages(q), { more: fetchMorePages, meta });
  const [editing, setEditing] = useState<Page | "new" | null>(null);

  const columns: Column<Page>[] = [
    { key: "t", header: "Page", render: (p) => <span className="font-medium">{p.title}</span> },
    { key: "s", header: "Slug", render: (p) => <code className="text-xs">/{p.slug}</code> },
    { key: "u", header: "Updated", render: (p) => formatDate(p.updated_at) },
    { key: "st", header: "Status", render: (p) => (p.is_published ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>) },
    { key: "p", header: "Published", render: (p) => <Toggle label={`Published: ${p.title}`} checked={!!p.is_published} disabled={!can.update} onChange={(v) => dispatch(updatePage({ id: p.id, input: { is_published: v } }))} /> },
    {
      key: "x",
      header: "",
      className: "text-right whitespace-nowrap",
      render: (p) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(p)} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deletePage(p.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow="Content"
      title="Pages"
      description="About, privacy, terms and other content pages."
      rows={items}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? null : (error ?? updateError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      empty="No pages yet"
      actions={can.create ? <Button onClick={() => setEditing("new")}>+ New page</Button> : null}
    >
      {editing ? <PageDrawer key={editing === "new" ? "new" : editing.id} editing={editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
