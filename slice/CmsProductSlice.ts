import { cmsProductAPI } from "@/utils/apiService";
import type { CmsProduct, CmsProductDetail, CmsProductQuery, ImageInput, ProductInput, VariantInput } from "@/types/models";
import type { Id } from "@/types/api";
import { createApiThunk, errorMessage } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Catalog › Products, with variants (price + stock) and images saved separately. */
export const saveProductVariants = createApiThunk("cmsProduct/saveVariants", ({ id, variants }: { id: Id; variants: VariantInput[] }) =>
  cmsProductAPI.saveVariants(id, variants),
);
export const saveProductImages = createApiThunk("cmsProduct/saveImages", ({ id, images }: { id: Id; images: ImageInput[] }) =>
  cmsProductAPI.saveImages(id, images),
);

/** Up to 100 products (id, name, model no…) for pickers: parent product, collection products, coupon restrictions. */
export const fetchProductLookup = createApiThunk("cmsProduct/fetchLookup", () => cmsProductAPI.list({ page: 1, limit: 100 }));

const toRow = (detail: CmsProductDetail): CmsProduct => {
  const prices = detail.variants.filter((v) => v.is_active).map((v) => Number(v.price));
  return {
    ...detail,
    brand_name: detail.brand?.name ?? null,
    category_name: detail.category?.name ?? null,
    image_url: detail.images[0]?.image_url ?? null,
    variant_count: detail.variants.filter((v) => v.is_active).length,
    min_price: prices.length ? Math.min(...prices).toFixed(2) : null,
    max_price: prices.length ? Math.max(...prices).toFixed(2) : null,
    total_stock: detail.variants.filter((v) => v.is_active).reduce((sum, v) => sum + v.stock, 0),
  };
};

const cmsProduct = createCrudSlice<
  "cmsProduct",
  CmsProduct,
  CmsProductDetail,
  ProductInput,
  CmsProductQuery,
  { isSavingVariants: boolean; isSavingImages: boolean; lookup: CmsProduct[] }
>({
  name: "cmsProduct",
  api: cmsProductAPI,
  defaultQuery: { page: 1, limit: 20 },
  toRow,
  extraState: { isSavingVariants: false, isSavingImages: false, lookup: [] },
  extraReducers: (builder, asCrud) => {
    const onSaved = (state: unknown, detail: CmsProductDetail, message: string) => {
      const s = asCrud(state);
      s.current = detail;
      s.items = s.items.map((row) => (row.id === detail.id ? toRow(detail) : row));
      s.lastMessage = message;
    };
    builder
      .addCase(fetchProductLookup.fulfilled, (state, action) => {
        asCrud(state).lookup = action.payload.data;
      })
      .addCase(saveProductVariants.pending, (state) => {
        asCrud(state).isSavingVariants = true;
        asCrud(state).updateError = null;
      })
      .addCase(saveProductVariants.fulfilled, (state, action) => {
        asCrud(state).isSavingVariants = false;
        onSaved(state, action.payload.data, action.payload.message);
      })
      .addCase(saveProductVariants.rejected, (state, action) => {
        asCrud(state).isSavingVariants = false;
        asCrud(state).updateError = errorMessage(action.payload);
      })
      .addCase(saveProductImages.pending, (state) => {
        asCrud(state).isSavingImages = true;
        asCrud(state).updateError = null;
      })
      .addCase(saveProductImages.fulfilled, (state, action) => {
        asCrud(state).isSavingImages = false;
        onSaved(state, action.payload.data, action.payload.message);
      })
      .addCase(saveProductImages.rejected, (state, action) => {
        asCrud(state).isSavingImages = false;
        asCrud(state).updateError = errorMessage(action.payload);
      });
  },
});

export const {
  fetchList: fetchCmsProducts,
  fetchMore: fetchMoreCmsProducts,
  fetchById: fetchCmsProductById,
  create: createCmsProduct,
  update: updateCmsProduct,
  remove: deleteCmsProduct,
} = cmsProduct.thunks;

export const {
  setQuery: setCmsProductQuery,
  clearError: clearCmsProductError,
  clearCurrent: clearCurrentCmsProduct,
  clearMessage: clearCmsProductMessage,
  reset: resetCmsProductState,
} = cmsProduct.actions;

export const {
  selectState: selectCmsProductState,
  selectItems: selectCmsProducts,
  selectMeta: selectCmsProductMeta,
  selectCurrent: selectCurrentCmsProduct,
  selectIsLoading: selectCmsProductsIsLoading,
  selectIsDetailLoading: selectCmsProductIsDetailLoading,
  selectIsCreating: selectCmsProductIsCreating,
  selectIsUpdating: selectCmsProductIsUpdating,
  selectIsDeleting: selectCmsProductIsDeleting,
  selectError: selectCmsProductError,
  selectUpdateError: selectCmsProductUpdateError,
  selectById: selectCmsProductById,
} = cmsProduct.selectors;

export const selectCmsProductIsSavingVariants = (state: { cmsProduct: { isSavingVariants: boolean } }) =>
  state.cmsProduct.isSavingVariants;
export const selectCmsProductIsSavingImages = (state: { cmsProduct: { isSavingImages: boolean } }) => state.cmsProduct.isSavingImages;

export const selectCmsProductLookup = (state: { cmsProduct: { lookup: CmsProduct[] } }) => state.cmsProduct.lookup;

export default cmsProduct.reducer;
