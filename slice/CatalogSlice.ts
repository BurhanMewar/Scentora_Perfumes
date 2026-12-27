import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { catalogAPI } from "@/utils/apiService";
import type { PaginationMeta } from "@/types/api";
import type { Brand, Category, Collection, ProductCard, ProductDetail, ProductQuery } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/**
 * Storefront catalogue: the product grid (with its filters), best sellers,
 * and the category / brand / collection lists and their landing pages.
 */
export interface CatalogState {
  products: ProductCard[];
  productsMeta: PaginationMeta | null;
  query: ProductQuery;
  bestSellers: ProductCard[];
  /** Home "Signature" spotlight: the first featured product (or the top best seller), with its details. */
  signature: ProductDetail | null;
  isSignatureLoading: boolean;
  categories: Category[];
  brands: Brand[];
  collections: Collection[];
  currentCategory: Category | null;
  currentBrand: Brand | null;
  currentCollection: Collection | null;
  isProductsLoading: boolean;
  /** A next page is being appended (infinite scroll). */
  isLoadingMoreProducts: boolean;
  isBestSellersLoading: boolean;
  isCategoriesLoading: boolean;
  isBrandsLoading: boolean;
  isCollectionsLoading: boolean;
  isLandingLoading: boolean;
  error: string | null;
  /** Header search palette (live results, kept apart from the product grid). */
  quickSearchTerm: string;
  quickSearchResults: ProductCard[];
  isQuickSearching: boolean;
  quickSearchError: string | null;
}

export const DEFAULT_PRODUCT_QUERY: ProductQuery = { page: 1, limit: 12, sort: "newest" };

const initialState: CatalogState = {
  products: [],
  productsMeta: null,
  query: DEFAULT_PRODUCT_QUERY,
  bestSellers: [],
  signature: null,
  isSignatureLoading: false,
  categories: [],
  brands: [],
  collections: [],
  currentCategory: null,
  currentBrand: null,
  currentCollection: null,
  isProductsLoading: false,
  isLoadingMoreProducts: false,
  isBestSellersLoading: false,
  isCategoriesLoading: false,
  isBrandsLoading: false,
  isCollectionsLoading: false,
  isLandingLoading: false,
  error: null,
  quickSearchTerm: "",
  quickSearchResults: [],
  isQuickSearching: false,
  quickSearchError: null,
};

/** Loads a page of products; the query you pass becomes the slice's current filters. */
export const fetchProducts = createApiThunk("catalog/fetchProducts", (query: ProductQuery) => catalogAPI.getProducts(query));
/** True when two queries ask for the same list (ignores the page number). */
export function sameProductFilters(a: ProductQuery, b: ProductQuery) {
  const key = (q: ProductQuery) =>
    JSON.stringify(
      Object.entries(q)
        .filter(([k, v]) => k !== "page" && v !== undefined && v !== "")
        .sort(([x], [y]) => x.localeCompare(y)),
    );
  return key(a) === key(b);
}

/**
 * Appends the next page (infinite scroll). Skipped while any page is loading, and its result is
 * dropped if the shopper changed filters/sort/search meanwhile.
 */
export const fetchMoreProducts = createApiThunk("catalog/fetchMoreProducts", (query: ProductQuery) => catalogAPI.getProducts(query), {
  condition: (_query, { getState }) => {
    const { catalog } = getState() as { catalog: CatalogState };
    return !catalog.isProductsLoading && !catalog.isLoadingMoreProducts;
  },
});
export const fetchBestSellers = createApiThunk("catalog/fetchBestSellers", (query: ProductQuery | void) =>
  catalogAPI.getBestSellers(query ?? { limit: 8 }),
);
export const fetchSignatureProduct = createApiThunk("catalog/fetchSignature", async () => {
  const featured = await catalogAPI.getProducts({ featured: true, limit: 1, sort: "newest" });
  let pick = featured.success ? featured.data[0] : undefined;
  if (!pick) {
    const best = await catalogAPI.getBestSellers({ limit: 1 });
    if (!best.success) return { ...best, data: null };
    pick = best.data[0];
  }
  if (!pick) return { ...featured, success: true, data: null };
  const detail = await catalogAPI.getProduct(pick.slug);
  return detail as typeof detail | (Omit<typeof detail, "data"> & { data: null });
});
export const fetchCategories = createApiThunk("catalog/fetchCategories", () => catalogAPI.getCategories());
export const fetchBrands = createApiThunk("catalog/fetchBrands", () => catalogAPI.getBrands());
export const fetchCollections = createApiThunk("catalog/fetchCollections", () => catalogAPI.getCollections());
export const fetchCategoryBySlug = createApiThunk("catalog/fetchCategory", (slug: string) => catalogAPI.getCategory(slug));
export const fetchBrandBySlug = createApiThunk("catalog/fetchBrand", (slug: string) => catalogAPI.getBrand(slug));
export const fetchCollectionBySlug = createApiThunk("catalog/fetchCollection", (slug: string) => catalogAPI.getCollection(slug));

/** Live results for the header search palette (existing products endpoint with `search=`). */
export const searchQuickProducts = createApiThunk("catalog/searchQuick", (term: string) => catalogAPI.getProducts({ search: term, limit: 6, page: 1 }));

const catalogSlice = createSlice({
  name: "catalog",
  initialState,
  reducers: {
    setProductQuery: (state, action: PayloadAction<Partial<ProductQuery>>) => {
      state.query = { ...state.query, ...action.payload };
    },
    resetProductQuery: (state) => {
      state.query = DEFAULT_PRODUCT_QUERY;
    },
    clearQuickSearch: (state) => {
      state.quickSearchTerm = "";
      state.quickSearchResults = [];
      state.isQuickSearching = false;
      state.quickSearchError = null;
    },
    clearCatalogError: (state) => {
      state.error = null;
    },
    /** Server components can pass already-fetched data in (avoids a second request on hydration). */
    hydrateCatalog: (state, action: PayloadAction<Partial<CatalogState>>) => ({ ...state, ...action.payload }),
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchProducts, {
      flag: "isProductsLoading",
      onPending: (s, query) => void (s.query = query),
      onFulfilled: (s, p, query) => {
        // A newer request replaced the filters while this one was in flight: keep the newer list.
        if (!sameProductFilters(query, s.query) || (query.page ?? 1) !== (s.query.page ?? 1)) return;
        s.products = p.data;
        s.productsMeta = p.meta;
      },
    });
    trackAsync(builder, fetchMoreProducts, {
      flag: "isLoadingMoreProducts",
      onFulfilled: (s, p, query) => {
        if (!sameProductFilters(query, s.query)) return;
        const seen = new Set(s.products.map((product) => product.id));
        s.products.push(...p.data.filter((product) => !seen.has(product.id)));
        s.productsMeta = p.meta;
        s.query = { ...s.query, page: query.page };
      },
    });
    trackAsync(builder, fetchSignatureProduct, { flag: "isSignatureLoading", onFulfilled: (s, p) => void (s.signature = p.data) });
    trackAsync(builder, fetchBestSellers, { flag: "isBestSellersLoading", onFulfilled: (s, p) => void (s.bestSellers = p.data) });
    trackAsync(builder, fetchCategories, { flag: "isCategoriesLoading", onFulfilled: (s, p) => void (s.categories = p.data) });
    trackAsync(builder, fetchBrands, { flag: "isBrandsLoading", onFulfilled: (s, p) => void (s.brands = p.data) });
    trackAsync(builder, fetchCollections, { flag: "isCollectionsLoading", onFulfilled: (s, p) => void (s.collections = p.data) });
    trackAsync(builder, searchQuickProducts, {
      flag: "isQuickSearching",
      errorKey: "quickSearchError",
      onPending: (s, term) => void (s.quickSearchTerm = term),
      // Only the latest term's answer is kept (typing fires several requests).
      onFulfilled: (s, p, term) => void (term === s.quickSearchTerm && (s.quickSearchResults = p.data)),
    });
    trackAsync(builder, fetchCategoryBySlug, { flag: "isLandingLoading", onFulfilled: (s, p) => void (s.currentCategory = p.data) });
    trackAsync(builder, fetchBrandBySlug, { flag: "isLandingLoading", onFulfilled: (s, p) => void (s.currentBrand = p.data) });
    trackAsync(builder, fetchCollectionBySlug, { flag: "isLandingLoading", onFulfilled: (s, p) => void (s.currentCollection = p.data) });
  },
});

export const { setProductQuery, resetProductQuery, clearCatalogError, clearQuickSearch, hydrateCatalog } = catalogSlice.actions;

type Root = { catalog: CatalogState };
export const selectCatalog = (state: Root) => state.catalog;
export const selectProducts = (state: Root) => state.catalog.products;
export const selectProductsMeta = (state: Root) => state.catalog.productsMeta;
export const selectProductQuery = (state: Root) => state.catalog.query;
export const selectProductsIsLoading = (state: Root) => state.catalog.isProductsLoading;
export const selectProductsIsLoadingMore = (state: Root) => state.catalog.isLoadingMoreProducts;
export const selectBestSellers = (state: Root) => state.catalog.bestSellers;
export const selectSignatureProduct = (state: Root) => state.catalog.signature;
export const selectCategories = (state: Root) => state.catalog.categories;
/** Memoised: a fresh array on every call makes react-redux warn and re-render. */
export const selectTopCategories = createSelector([selectCategories], (categories) => categories.filter((c) => !c.parent_category_id));
export const selectBrands = (state: Root) => state.catalog.brands;
export const selectCollections = (state: Root) => state.catalog.collections;
export const selectCurrentCategory = (state: Root) => state.catalog.currentCategory;
export const selectCurrentBrand = (state: Root) => state.catalog.currentBrand;
export const selectCurrentCollection = (state: Root) => state.catalog.currentCollection;
export const selectQuickSearch = (state: Root) => state.catalog.quickSearchResults;
export const selectQuickSearchTerm = (state: Root) => state.catalog.quickSearchTerm;
export const selectIsQuickSearching = (state: Root) => state.catalog.isQuickSearching;
export const selectQuickSearchError = (state: Root) => state.catalog.quickSearchError;
export const selectCatalogError = (state: Root) => state.catalog.error;

export default catalogSlice.reducer;
