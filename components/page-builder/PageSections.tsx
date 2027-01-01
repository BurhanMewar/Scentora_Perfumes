"use client";

import type { ComponentType } from "react";
import type { PageSection, PageSettings } from "@/types/models";
import { defaultPageContent } from "./catalog";
import AnnouncementBar from "./sections/AnnouncementBar";
import {
  BrandGridSection,
  CategoryGridSection,
  CollectionGridSection,
  ProductCarouselSection,
  PromiseStripSection,
  SpotlightSection,
} from "./sections/CatalogSections";
import { FaqListSection, ImageWithTextSection, NewsletterSection, PageHeaderSection, RichTextSection } from "./sections/ContentSections";
import HeroSection from "./sections/HeroSection";
import { CardGridSection, RichTextImageSection, ShopByPriceSection } from "./sections/MerchSections";
import { PageSectionsContext, type PageSectionsContextValue } from "./sections/shared";

export type SectionComponent = ComponentType<{ settings: PageSettings; defaults?: PageSettings }>;

/**
 * Section type → storefront component. `header` and `footer` render nothing here: the site shell draws them
 * from layout "global" (components/store/Header and Footer read it), so they stay sticky and interactive.
 * Unknown types render nothing, so a newer catalog never breaks an older storefront.
 */
export const SECTION_COMPONENTS: Record<string, SectionComponent | null> = {
  announcement_bar: AnnouncementBar,
  header: null,
  footer: null,
  hero: HeroSection,
  promise_strip: PromiseStripSection,
  category_grid: CategoryGridSection,
  product_carousel: ProductCarouselSection,
  brand_grid: BrandGridSection,
  collection_grid: CollectionGridSection,
  spotlight: SpotlightSection,
  image_with_text: ImageWithTextSection,
  rich_text: RichTextSection,
  newsletter: NewsletterSection,
  page_header: PageHeaderSection,
  faq_list: FaqListSection,
  shop_by_price: ShopByPriceSection,
  card_grid: CardGridSection,
  rich_text_image: RichTextImageSection,
};

/** Settings of the same section in the page's catalog default (by id, else the first of its type). */
function defaultSettingsFor(pageKey: string, section: PageSection): PageSettings | undefined {
  const defaults = defaultPageContent(pageKey).sections;
  return (defaults.find((s) => s.id === section.id) ?? defaults.find((s) => s.type === section.type))?.settings;
}

/** Renders a page's sections in order. Hidden sections are skipped. */
export default function PageSections({
  sections,
  pageKey,
  context,
}: {
  sections: PageSection[];
  pageKey: string;
  context?: Omit<PageSectionsContextValue, "pageKey">;
}) {
  return (
    <PageSectionsContext.Provider value={{ pageKey, ...context }}>
      {sections.map((section) => {
        if (!section.enabled) return null;
        const Component = SECTION_COMPONENTS[section.type];
        if (!Component) return null;
        return (
          <div key={section.id} data-section-id={section.id} data-section-type={section.type}>
            <Component settings={section.settings ?? {}} defaults={defaultSettingsFor(pageKey, section)} />
          </div>
        );
      })}
    </PageSectionsContext.Provider>
  );
}
