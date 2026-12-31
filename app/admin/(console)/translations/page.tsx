"use client";

import { useEffect, useState } from "react";
import { useAdminT } from "@/components/admin/i18n";
import LanguagesTab from "@/components/admin/translations/LanguagesTab";
import TranslationsTab from "@/components/admin/translations/TranslationsTab";
import { EmptyState, ListScreen, PageHeader } from "@/components/admin/ui";
import { useCan } from "@/components/admin/useCan";
import { fetchCmsLanguages, fetchTranslationNamespaces } from "@/slice/TranslationSlice";
import { useAppDispatch } from "@/store/hooks";

type Tab = "languages" | "translations";

/** Admin › Content › Languages & Translations: the languages visitors can choose, and every translated text. */
export default function TranslationsPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const can = useCan("TRANSLATIONS");
  const [tab, setTab] = useState<Tab>("translations");

  useEffect(() => {
    if (!can.view) return;
    void dispatch(fetchCmsLanguages());
    void dispatch(fetchTranslationNamespaces());
  }, [dispatch, can.view]);

  const header = (
    <PageHeader
      eyebrow={t("nav.task.content", "Content")}
      title={t("translations.title", "Languages & Translations")}
      description={t("translations.description", "Choose the languages of the shop and translate the storefront, the admin panel, your catalogue and your pages.")}
    />
  );

  if (!can.view) {
    return (
      <>
        {header}
        <EmptyState title={t("translations.no_access", "No access")} description={t("translations.no_access_desc", "You need the Languages & Translations permission to use this screen.")} />
      </>
    );
  }

  const tabs: { value: Tab; label: string }[] = [
    { value: "translations", label: t("translations.translations_tab", "Translations") },
    { value: "languages", label: t("translations.languages_tab", "Languages") },
  ];

  return (
    <ListScreen>
      {header}
      <div role="tablist" aria-label={t("translations.tabs", "Sections")} className="mb-4 inline-flex shrink-0 self-start rounded-xl border border-[#E2D6BF] bg-white/70 p-1">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={`translations-tab-${item.value}`}
            aria-selected={tab === item.value}
            aria-controls={`translations-panel-${item.value}`}
            onClick={() => setTab(item.value)}
            className={`inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-medium transition ${tab === item.value ? "bg-[#F6EEDD] text-[#8A6A35] shadow-sm" : "text-[#5E5A52] hover:text-[#0B0B0B]"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {/* Both panels stay mounted so unsaved translations survive a look at the Languages tab. */}
      <div role="tabpanel" id="translations-panel-translations" aria-labelledby="translations-tab-translations" hidden={tab !== "translations"} className="flex-col lg:min-h-0 lg:flex-1 [&:not([hidden])]:flex">
        <TranslationsTab can={can} />
      </div>
      <div role="tabpanel" id="translations-panel-languages" aria-labelledby="translations-tab-languages" hidden={tab !== "languages"} className="lg:min-h-0 lg:overflow-y-auto">
        <LanguagesTab can={can} />
      </div>
    </ListScreen>
  );
}
