"use client";

import { type FormEvent, useEffect, useState } from "react";
import { type Msg, msg, tm, useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { Alert, Button, Card, PageHeader, Spinner, humanize } from "@/components/admin/ui";
import { fetchSiteSettingRows, saveSiteSettings, selectSiteSettingError, selectSiteSettingIsLoading, selectSiteSettingIsSaving, selectSiteSettingRows } from "@/slice/SiteSettingSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { SiteSettingKey } from "@/types/models";

const LABELS: Record<SiteSettingKey, Msg> = {
  promo_banner_text: msg("site_settings.key.promo_banner_text", "Promo banner text"),
  facebook_url: msg("site_settings.key.facebook_url", "Facebook url"),
  x_url: msg("site_settings.key.x_url", "X url"),
  youtube_url: msg("site_settings.key.youtube_url", "Youtube url"),
  instagram_url: msg("site_settings.key.instagram_url", "Instagram url"),
  contact_phone: msg("site_settings.key.contact_phone", "Contact phone"),
  contact_email: msg("site_settings.key.contact_email", "Contact email"),
  whatsapp_number: msg("site_settings.key.whatsapp_number", "Whatsapp number"),
  home2_promo_slides: msg("site_settings.key.home2_promo_slides", "Home2 promo slides"),
  shipping_fee: msg("site_settings.key.shipping_fee", "Shipping fee"),
  free_shipping_threshold: msg("site_settings.key.free_shipping_threshold", "Free shipping threshold"),
};

const HINTS: Partial<Record<SiteSettingKey, Msg>> = {
  promo_banner_text: msg("site_settings.hint.promo_banner_text", "The thin line above the storefront header."),
  shipping_fee: msg("site_settings.hint.shipping_fee", "KWD charged per order. 0 = free delivery."),
  free_shipping_threshold: msg("site_settings.hint.free_shipping_threshold", "Orders at or above this amount ship free. Leave empty for none."),
  home2_promo_slides: msg("site_settings.hint.home2_promo_slides", "JSON list of hero slides."),
};

/** Values typed left-to-right even in Arabic (links, phone numbers, emails, amounts, JSON). */
const LTR_VALUES = /(_url|_phone|_email|_number|_fee|_threshold|_slides)$/;

function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const isSaving = useAppSelector(selectSiteSettingIsSaving);
  const { lastMessage } = useAppSelector((s) => s.siteSetting);
  const can = useCan("SITE_SETTINGS");
  const [values, setValues] = useState(initial);

  function submit(event: FormEvent) {
    event.preventDefault();
    const changed = Object.entries(values).filter(([k, v]) => v !== initial[k]).map(([key, value]) => ({ key: key as SiteSettingKey, value }));
    if (changed.length) void dispatch(saveSiteSettings(changed));
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-5 p-6 md:grid-cols-2">
        {Object.keys(initial).map((key) => (
          <label key={key} className={`text-sm ${key === "home2_promo_slides" || key === "promo_banner_text" ? "md:col-span-2" : ""}`}>
            <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{LABELS[key as SiteSettingKey] ? tm(t, LABELS[key as SiteSettingKey]) : humanize(key)}</span>
            {key === "home2_promo_slides" ? (
              <textarea dir="ltr" rows={5} disabled={!can.update} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} className="w-full rounded-lg border border-[#D9CFBC] p-3 font-mono text-xs" />
            ) : (
              <input dir={LTR_VALUES.test(key) ? "ltr" : undefined} disabled={!can.update} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} className="h-10 w-full rounded-lg border border-[#D9CFBC] px-3" />
            )}
            {HINTS[key as SiteSettingKey] ? <span className="mt-1 block text-xs text-[#8F8676]">{tm(t, HINTS[key as SiteSettingKey]!)}</span> : null}
          </label>
        ))}
        {can.update ? (
          <div className="flex items-center gap-4 md:col-span-2">
            <Button type="submit" disabled={isSaving}>{isSaving ? t("common.saving", "Saving…") : t("site_settings.save", "Save settings")}</Button>
            {lastMessage ? <span className="text-sm text-[#1F6B3A]">{lastMessage}</span> : null}
          </div>
        ) : null}
      </form>
    </Card>
  );
}

export default function SiteSettingsPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectSiteSettingRows);
  const isLoading = useAppSelector(selectSiteSettingIsLoading);
  const error = useAppSelector(selectSiteSettingError);

  useEffect(() => {
    void dispatch(fetchSiteSettingRows());
  }, [dispatch]);

  const initial = Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""]));
  return (
    <>
      <PageHeader eyebrow={t("nav.task.content", "Content")} title={t("site_settings.title", "Site settings")} description={t("site_settings.description", "Promo text, contact details, social links and delivery charges.")} />
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
      {isLoading && !rows.length ? <Spinner /> : rows.length ? <SettingsForm key={rows.map((r) => r.updated_at).join()} initial={initial} /> : null}
    </>
  );
}
