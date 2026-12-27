"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useCan } from "@/components/admin/useCan";
import { Alert, Button, Card, PageHeader, Spinner, humanize } from "@/components/admin/ui";
import { fetchSiteSettingRows, saveSiteSettings, selectSiteSettingError, selectSiteSettingIsLoading, selectSiteSettingIsSaving, selectSiteSettingRows } from "@/slice/SiteSettingSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { SiteSettingKey } from "@/types/models";

const HINTS: Partial<Record<SiteSettingKey, string>> = {
  promo_banner_text: "The thin line above the storefront header.",
  shipping_fee: "KWD charged per order. 0 = free delivery.",
  free_shipping_threshold: "Orders at or above this amount ship free. Leave empty for none.",
  home2_promo_slides: "JSON list of hero slides.",
};

function SettingsForm({ initial }: { initial: Record<string, string> }) {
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
            <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{humanize(key)}</span>
            {key === "home2_promo_slides" ? (
              <textarea rows={5} disabled={!can.update} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} className="w-full rounded-lg border border-[#D9CFBC] p-3 font-mono text-xs" />
            ) : (
              <input disabled={!can.update} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} className="h-10 w-full rounded-lg border border-[#D9CFBC] px-3" />
            )}
            {HINTS[key as SiteSettingKey] ? <span className="mt-1 block text-xs text-[#8F8676]">{HINTS[key as SiteSettingKey]}</span> : null}
          </label>
        ))}
        {can.update ? (
          <div className="flex items-center gap-4 md:col-span-2">
            <Button type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save settings"}</Button>
            {lastMessage ? <span className="text-sm text-[#1F6B3A]">{lastMessage}</span> : null}
          </div>
        ) : null}
      </form>
    </Card>
  );
}

export default function SiteSettingsPage() {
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
      <PageHeader eyebrow="Content" title="Site settings" description="Promo text, contact details, social links and delivery charges." />
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
      {isLoading && !rows.length ? <Spinner /> : rows.length ? <SettingsForm key={rows.map((r) => r.updated_at).join()} initial={initial} /> : null}
    </>
  );
}
