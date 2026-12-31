"use client";

import { useEffect, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, FormGrid, FormSection, ImagePreview, RowEditButton, TextArea, TextField, blankToNull, blankToUndefined, fromDateTimeInput, isImageUrl, toDateTimeInput, toNumberOrUndefined } from "@/components/admin/form";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { type TFunction, useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, Button, formatDate, type Column } from "@/components/admin/ui";
import { clearBannerError, createBanner, deleteBanner, fetchBanners, fetchMoreBanners, selectBannerState, updateBanner } from "@/slice/BannerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Banner, BannerInput, ContentQuery } from "@/types/models";

/** Live / scheduled / ended, from the active flag and the schedule window. */
function scheduleState(t: TFunction, b: Banner) {
  const now = Date.now();
  if (!b.is_active) return <Badge>{t("banners.state.hidden", "Hidden")}</Badge>;
  if (b.starts_at && new Date(b.starts_at).getTime() > now) return <Badge tone="blue">{t("banners.state.scheduled", "Scheduled")}</Badge>;
  if (b.expires_at && new Date(b.expires_at).getTime() < now) return <Badge tone="neutral">{t("banners.state.ended", "Ended")}</Badge>;
  return <Badge tone="green">{t("banners.state.live", "Live")}</Badge>;
}

function BannerDrawer({ banner, onClose }: { banner: Banner | null; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectBannerState);
  const isNew = !banner;
  const [form, setForm] = useState({
    title: banner?.title ?? "",
    subtitle: banner?.subtitle ?? "",
    image_url: banner?.image_url ?? "",
    mobile_image_url: banner?.mobile_image_url ?? "",
    link_url: banner?.link_url ?? "",
    button_text: banner?.button_text ?? "",
    display_order: String(banner?.display_order ?? 0),
    is_active: banner?.is_active ?? true,
    starts_at: toDateTimeInput(banner?.starts_at),
    expires_at: toDateTimeInput(banner?.expires_at),
  });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    dispatch(clearBannerError());
  }, [dispatch]);

  async function submit() {
    setError(null);
    if (!isImageUrl(form.image_url)) return setError(t("banners.error.image", "Image must be an https:// URL or a site path like /images/…"));
    if (form.mobile_image_url && !isImageUrl(form.mobile_image_url)) return setError(t("banners.error.mobile_image", "Mobile image must be an https:// URL or a site path."));
    if (form.starts_at && form.expires_at && new Date(form.expires_at) <= new Date(form.starts_at)) return setError(t("banners.error.dates", "The end date must be after the start date."));
    const base = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      image_url: form.image_url.trim(),
      link_url: form.link_url.trim(),
      button_text: form.button_text.trim(),
      display_order: toNumberOrUndefined(form.display_order),
      is_active: form.is_active,
    };
    const result = isNew
      ? await dispatch(
          createBanner({
            ...base,
            cloudinary_public_id: "",
            mobile_image_url: blankToUndefined(form.mobile_image_url),
            ...(form.starts_at ? { starts_at: fromDateTimeInput(form.starts_at) } : {}),
            ...(form.expires_at ? { expires_at: fromDateTimeInput(form.expires_at) } : {}),
          }),
        )
      : await dispatch(
          updateBanner({
            id: banner.id,
            input: {
              ...base,
              mobile_image_url: blankToNull(form.mobile_image_url) as BannerInput["mobile_image_url"],
              starts_at: fromDateTimeInput(form.starts_at),
              expires_at: fromDateTimeInput(form.expires_at),
            },
          }),
        );
    if (createBanner.fulfilled.match(result) || updateBanner.fulfilled.match(result)) onClose();
  }

  return (
    <Drawer
      open
      eyebrow={t("nav.task.content", "Content")}
      title={isNew ? t("banners.new", "New banner") : banner.title ? t("banners.edit_named", "Edit {name}", { name: banner.title }) : t("banners.edit", "Edit banner")}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? t("banners.create", "Create banner") : t("common.save_changes", "Save changes")}
      isSubmitting={isCreating || isUpdating}
      submitDisabled={!form.image_url.trim()}
      error={error ?? updateError}
    >
      <ImagePreview src={form.image_url} className="h-40 w-full" />
      <ImageUploadField label={t("common.image", "Image")} required value={form.image_url} onChange={(v) => set({ image_url: v })} placeholder={t("banners.image_placeholder", "/images/banner.webp or https://…")} hint={t("banners.image_hint", "Wide image, about 1920 × 800.")} />
      <ImageUploadField label={t("banners.mobile_image", "Mobile image (optional)")} value={form.mobile_image_url} onChange={(v) => set({ mobile_image_url: v })} hint={t("banners.mobile_image_hint", "Portrait crop for phones; the main image is used when empty.")} />
      <FormGrid>
        <TextField label={t("common.title", "Title")} value={form.title} onChange={(v) => set({ title: v })} maxLength={255} />
        <TextField label={t("banners.button_text", "Button text")} value={form.button_text} onChange={(v) => set({ button_text: v })} maxLength={100} placeholder={t("banners.button_placeholder", "Shop now")} />
      </FormGrid>
      <TextArea label={t("banners.subtitle", "Subtitle")} value={form.subtitle} onChange={(v) => set({ subtitle: v })} rows={2} />
      <TextField label={t("banners.link", "Link")} value={form.link_url} onChange={(v) => set({ link_url: v })} placeholder={t("banners.link_placeholder", "/collections/luxury or https://…")} />
      <FormSection title={t("banners.schedule", "Schedule")} description={t("banners.schedule_hint", "Leave blank to show it as soon as it's active, with no end date.")}>
        <FormGrid>
          <TextField label={t("banners.starts", "Starts")} type="datetime-local" value={form.starts_at} onChange={(v) => set({ starts_at: v })} />
          <TextField label={t("banners.ends", "Ends")} type="datetime-local" value={form.expires_at} onChange={(v) => set({ expires_at: v })} />
        </FormGrid>
      </FormSection>
      <FormGrid>
        <TextField label={t("common.display_order", "Display order")} type="number" min={0} value={form.display_order} onChange={(v) => set({ display_order: v })} />
        <div className="pt-5">
          <CheckField label={t("common.active", "Active")} checked={form.is_active} onChange={(v) => set({ is_active: v })} />
        </div>
      </FormGrid>
    </Drawer>
  );
}

export default function BannersPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectBannerState);
  const can = useCan("BANNERS");
  const { scroll } = useListPage<ContentQuery>((q) => fetchBanners(q), { searchKey: null, more: fetchMoreBanners, meta });
  const [editing, setEditing] = useState<Banner | "new" | null>(null);

  const columns: Column<Banner>[] = [
    { key: "i", header: t("common.image", "Image"), render: (b) => <ImagePreview src={b.image_url} className="h-12 w-20" /> },
    { key: "t", header: t("common.title", "Title"), render: (b) => <div><p className="font-medium">{b.title || t("banners.untitled", "Untitled")}</p><p className="text-xs text-[#8F8676]">{b.link_url}</p></div> },
    { key: "s", header: t("banners.schedule", "Schedule"), render: (b) => <div className="space-y-1">{scheduleState(t, b)}<p className="text-xs text-[#8F8676]">{formatDate(b.starts_at)} <span className="inline-block rtl:-scale-x-100" aria-hidden="true">→</span> {formatDate(b.expires_at)}</p></div> },
    { key: "o", header: t("common.order", "Order"), render: (b) => b.display_order },
    { key: "a", header: t("common.active", "Active"), render: (b) => <Toggle label={t("banners.active_label", "Active: {name}", { name: b.title ?? b.id })} checked={!!b.is_active} disabled={!can.update} onChange={(v) => dispatch(updateBanner({ id: b.id, input: { is_active: v } }))} /> },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (b) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => setEditing(b)} /> : null}
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteBanner(b.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.content", "Content")}
      title={t("banners.title", "Banners")}
      description={t("banners.description", "Home page slides, shown in order while active and in date.")}
      rows={items}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? error : (error ?? updateError)}
      scroll={scroll}
      empty={t("banners.empty", "No banners yet")}
      actions={can.create ? <Button onClick={() => setEditing("new")}>{t("banners.add", "+ New banner")}</Button> : null}
    >
      {editing ? <BannerDrawer key={editing === "new" ? "new" : editing.id} banner={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
