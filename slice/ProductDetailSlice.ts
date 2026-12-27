import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { catalogAPI, reviewAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type { ProductCard, ProductDetail, Review, ReviewSummary, SaveReviewInput } from "@/types/models";
import { andThen, createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** Storefront product page: the product, the chosen size, reviews and related products. */
export interface ProductDetailState {
  product: ProductDetail | null;
  selectedVariantId: Id | null;
  reviews: Review[];
  reviewsMeta: PaginationMeta | null;
  reviewSummary: ReviewSummary | null;
  related: ProductCard[];
  isLoading: boolean;
  isReviewsLoading: boolean;
  isSavingReview: boolean;
  error: string | null;
  reviewError: string | null;
  lastMessage: string | null;
}

const initialState: ProductDetailState = {
  product: null,
  selectedVariantId: null,
  reviews: [],
  reviewsMeta: null,
  reviewSummary: null,
  related: [],
  isLoading: false,
  isReviewsLoading: false,
  isSavingReview: false,
  error: null,
  reviewError: null,
  lastMessage: null,
};

const RELATED_LIMIT = 12;

export const fetchProduct = createApiThunk("productDetail/fetch", (idOrSlug: string) => catalogAPI.getProduct(idOrSlug));
export const fetchReviews = createApiThunk("productDetail/fetchReviews", ({ productId, query }: { productId: Id; query?: ListQuery }) =>
  reviewAPI.list(productId, query),
);
export const fetchReviewSummary = createApiThunk("productDetail/fetchReviewSummary", (productId: Id) => reviewAPI.summary(productId));
/** Same category, excluding the product itself. */
export const fetchRelatedProducts = createApiThunk(
  "productDetail/fetchRelated",
  async ({ productId, categorySlug }: { productId: Id; categorySlug: string }) => {
    const response = await catalogAPI.getProducts({ category: categorySlug, limit: RELATED_LIMIT + 1 });
    return response.success ? { ...response, data: response.data.filter((p) => p.id !== productId).slice(0, RELATED_LIMIT) } : response;
  },
);
/** Creates or replaces the customer's review, then refreshes the list and summary. */
export const saveMyReview = createApiThunk("productDetail/saveReview", ({ productId, input }: { productId: Id; input: SaveReviewInput }) =>
  andThen(reviewAPI.saveMine(productId, input), () => reviewAPI.list(productId, { page: 1 })),
);
export const deleteMyReview = createApiThunk("productDetail/deleteReview", (productId: Id) =>
  andThen(reviewAPI.deleteMine(productId), () => reviewAPI.list(productId, { page: 1 })),
);

const productDetailSlice = createSlice({
  name: "productDetail",
  initialState,
  reducers: {
    selectVariant: (state, action: PayloadAction<Id>) => {
      state.selectedVariantId = action.payload;
    },
    clearProductDetail: () => initialState,
    clearReviewError: (state) => {
      state.reviewError = null;
    },
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchProduct, {
      flag: "isLoading",
      onFulfilled: (s, p) => {
        s.product = p.data;
        // Default to the first size that's in stock.
        s.selectedVariantId = (p.data.variants.find((v) => v.in_stock) ?? p.data.variants[0])?.id ?? null;
      },
    });
    trackAsync(builder, fetchReviews, {
      flag: "isReviewsLoading",
      // Page 1 replaces; later pages append ("more reviews" on scroll). Results for a product the
      // shopper already left are ignored.
      onFulfilled: (s, p, { productId, query }) => {
        if (s.product && String(s.product.id) !== String(productId)) return;
        if ((query?.page ?? 1) > 1) {
          const seen = new Set(s.reviews.map((r) => r.id));
          s.reviews.push(...p.data.filter((r) => !seen.has(r.id)));
        } else {
          s.reviews = p.data;
        }
        s.reviewsMeta = p.meta;
      },
    });
    builder.addCase(fetchReviewSummary.fulfilled, (state, action) => {
      state.reviewSummary = action.payload.data;
    });
    builder.addCase(fetchRelatedProducts.fulfilled, (state, action) => {
      state.related = action.payload.data;
    });
    const reviewSaved = {
      flag: "isSavingReview",
      errorKey: "reviewError",
      onFulfilled: (s: ProductDetailState, p: { data: Review[]; meta: PaginationMeta | null; message: string }) => {
        s.reviews = p.data;
        s.reviewsMeta = p.meta;
        s.lastMessage = p.message;
      },
    } as const;
    trackAsync(builder, saveMyReview, reviewSaved);
    trackAsync(builder, deleteMyReview, reviewSaved);
  },
});

export const { selectVariant, clearProductDetail, clearReviewError } = productDetailSlice.actions;

type Root = { productDetail: ProductDetailState };
export const selectProductDetail = (state: Root) => state.productDetail.product;
export const selectSelectedVariant = (state: Root) =>
  state.productDetail.product?.variants.find((v) => v.id === state.productDetail.selectedVariantId) ?? null;
export const selectProductReviews = (state: Root) => state.productDetail.reviews;
export const selectReviewsIsLoading = (state: Root) => state.productDetail.isReviewsLoading;
export const selectProductReviewsMeta = (state: Root) => state.productDetail.reviewsMeta;
export const selectReviewSummary = (state: Root) => state.productDetail.reviewSummary;
export const selectRelatedProducts = (state: Root) => state.productDetail.related;
export const selectProductIsLoading = (state: Root) => state.productDetail.isLoading;
export const selectProductError = (state: Root) => state.productDetail.error;
export const selectReviewError = (state: Root) => state.productDetail.reviewError;
export const selectIsSavingReview = (state: Root) => state.productDetail.isSavingReview;

export default productDetailSlice.reducer;
