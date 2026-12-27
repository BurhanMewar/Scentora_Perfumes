import { createSlice } from "@reduxjs/toolkit";
import type { IsoDate } from "@/types/api";
import type { PageProductSource, PageContent, ProductCard, ProductDetail } from "@/types/models";
import { catalogAPI, pageLayoutAPI } from "@/utils/apiService";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/**
 * Published page-builder layouts for the storefront (GET /storefront/page-layouts?keys=…).
 * Each key is fetched once per session; `usePageLayout` (components/page-builder) falls back to the
 * catalog default while a key loads, when it was never published, or when the API fails.
 */
export type PageLayoutStatus = "loading" | "loaded" | "missing" | "error";

export interface PageLayoutState {
  layouts: Record<string, { content: PageContent; published_at: IsoDate | null }>;
  status: Record<string, PageLayoutStatus>;
  /** Products of product_carousel sections, by `productSourceKey()`. */
  sectionProducts: Record<string, ProductCard[]>;
  /** Spotlight products by slug ("featured" = the signature product); null = not found. */
  spotlights: Record<string, ProductDetail | null>;
  isLoading: boolean;
  isSectionLoading: boolean;
  error: string | null;
  sectionError: string | null;
}

const initialState: PageLayoutState = {
  layouts: {},
  status: {},
  sectionProducts: {},
  spotlights: {},
  isLoading: false,
  isSectionLoading: false,
  error: null,
  sectionError: null,
};

/** At most this many keys per request (API limit). */
const MAX_KEYS = 10;

type Root = { pageLayout: PageLayoutState };

/** Keys not requested yet this session (pass `force` to re-fetch them, e.g. after a failure). */
function pendingKeys(state: PageLayoutState, keys: string[], force?: boolean) {
  return [...new Set(keys)].filter((key) => force || !state.status[key]).slice(0, MAX_KEYS);
}

export const fetchPageLayouts = createApiThunk(
  "pageLayout/fetchMany",
  async (arg: { keys: string[]; force?: boolean }) => {
    // onPending has already marked this request's keys "loading", so they are resolved from the argument.
    const keys = [...new Set(arg.keys)].slice(0, MAX_KEYS);
    const response = await pageLayoutAPI.getMany(keys);
    return { ...response, data: { found: response.success ? response.data : {}, keys } };
  },
  { condition: (arg, { getState }) => pendingKeys((getState() as Root).pageLayout, arg.keys, arg.force).length > 0 },
);

/** Context a product source may need: the product being viewed (for "related"). */
export interface ProductSourceContext {
  productId?: string | null;
  categorySlug?: string | null;
}

export function productSourceKey(source: PageProductSource, context?: ProductSourceContext) {
  const related = source.source === "related" ? `:${context?.productId ?? ""}:${context?.categorySlug ?? ""}` : "";
  return `${source.source}:${source.slug ?? ""}:${source.limit}${related}`;
}

/** Products for a product_carousel section. "related" = the same category as the product, without it. */
export const fetchSectionProducts = createApiThunk(
  "pageLayout/sectionProducts",
  async ({ source, context }: { source: PageProductSource; context?: ProductSourceContext }) => {
    const limit = source.limit;
    switch (source.source) {
      case "best_sellers":
        return catalogAPI.getBestSellers({ limit });
      case "featured":
        return catalogAPI.getProducts({ featured: true, limit, sort: "newest" });
      case "category":
      case "brand":
      case "collection":
        return catalogAPI.getProducts({ [source.source]: source.slug ?? "", limit, sort: "newest" });
      case "related": {
        const response = context?.categorySlug
          ? await catalogAPI.getProducts({ category: context.categorySlug, limit: limit + 1, sort: "newest" })
          : await catalogAPI.getBestSellers({ limit: limit + 1 });
        return response.success ? { ...response, data: response.data.filter((p) => p.id !== context?.productId).slice(0, limit) } : response;
      }
      default:
        return catalogAPI.getProducts({ limit, sort: "newest" });
    }
  },
  { condition: (arg, { getState }) => !(productSourceKey(arg.source, arg.context) in (getState() as Root).pageLayout.sectionProducts) },
);

/** The product of a spotlight section: a slug, or "featured" (first featured product, else the top best seller). */
export const fetchSpotlightProduct = createApiThunk(
  "pageLayout/spotlight",
  async (slug: string) => {
    let target = slug;
    if (slug === "featured") {
      const featured = await catalogAPI.getProducts({ featured: true, limit: 1, sort: "newest" });
      let pick = featured.success ? featured.data[0] : undefined;
      if (!pick) {
        const best = await catalogAPI.getBestSellers({ limit: 1 });
        pick = best.success ? best.data[0] : undefined;
      }
      if (!pick) return { ...featured, success: true, data: null };
      target = pick.slug;
    }
    const detail = await catalogAPI.getProduct(target);
    // A missing product is not an error for the page: the section falls back to its own settings.
    return detail.success ? detail : { ...detail, success: true, data: null };
  },
  { condition: (slug, { getState }) => !(slug in (getState() as Root).pageLayout.spotlights) },
);

const pageLayoutSlice = createSlice({
  name: "pageLayout",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    trackAsync(builder, fetchPageLayouts, {
      flag: "isLoading",
      onPending: (s, arg) => {
        for (const key of [...new Set(arg.keys)].slice(0, MAX_KEYS)) s.status[key] = "loading";
      },
      onFulfilled: (s, payload) => {
        for (const key of payload.data.keys) {
          const found = payload.data.found[key];
          if (found) {
            s.layouts[key] = found;
            s.status[key] = "loaded";
          } else {
            s.status[key] = "missing";
          }
        }
      },
      onRejected: (s, arg) => {
        for (const key of arg.keys) if (s.status[key] === "loading") s.status[key] = "error";
      },
    });
    trackAsync(builder, fetchSectionProducts, {
      flag: "isSectionLoading",
      errorKey: "sectionError",
      onFulfilled: (s, p, arg) => void (s.sectionProducts[productSourceKey(arg.source, arg.context)] = p.data),
    });
    trackAsync(builder, fetchSpotlightProduct, {
      flag: "isSectionLoading",
      errorKey: "sectionError",
      onFulfilled: (s, p, slug) => void (s.spotlights[slug] = p.data),
    });
  },
});

export const selectPageLayout = (state: Root, key: string) => state.pageLayout.layouts[key] ?? null;
export const selectPageLayoutStatus = (state: Root, key: string) => state.pageLayout.status[key] ?? null;

export const selectSectionProducts = (state: Root, source: PageProductSource, context?: ProductSourceContext) =>
  state.pageLayout.sectionProducts[productSourceKey(source, context)];
export const selectSpotlightProduct = (state: Root, slug: string) => state.pageLayout.spotlights[slug];

export default pageLayoutSlice.reducer;
