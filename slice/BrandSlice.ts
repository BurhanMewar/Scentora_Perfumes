import { cmsBrandAPI } from "@/utils/apiService";
import type { Brand, BrandInput, CatalogQuery, NamedRef } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Catalog › Brands. `lookup` feeds the brand dropdown on the product form. */
export const fetchBrandLookup = createApiThunk("brand/fetchLookup", () => cmsBrandAPI.lookup());

const brand = createCrudSlice<"brand", Brand, Brand, BrandInput, CatalogQuery, { lookup: NamedRef[] }>({
  name: "brand",
  api: cmsBrandAPI,
  defaultQuery: { page: 1, limit: 20 },
  extraState: { lookup: [] },
  extraReducers: (builder, asCrud) => {
    builder.addCase(fetchBrandLookup.fulfilled, (state, action) => {
      asCrud(state).lookup = action.payload.data;
    });
  },
});

export const {
  fetchList: fetchBrands,
  fetchMore: fetchMoreBrands,
  fetchById: fetchBrandById,
  create: createBrand,
  update: updateBrand,
  remove: deleteBrand,
} = brand.thunks;

export const {
  setQuery: setBrandQuery,
  clearError: clearBrandError,
  clearCurrent: clearCurrentBrand,
  clearMessage: clearBrandMessage,
  reset: resetBrandState,
} = brand.actions;

export const {
  selectState: selectBrandState,
  selectItems: selectBrands,
  selectMeta: selectBrandMeta,
  selectCurrent: selectCurrentBrand,
  selectIsLoading: selectBrandsIsLoading,
  selectIsDetailLoading: selectBrandIsDetailLoading,
  selectIsCreating: selectBrandIsCreating,
  selectIsUpdating: selectBrandIsUpdating,
  selectIsDeleting: selectBrandIsDeleting,
  selectError: selectBrandError,
  selectUpdateError: selectBrandUpdateError,
  selectById: selectBrandById,
} = brand.selectors;

export const selectBrandLookup = (state: { brand: { lookup: NamedRef[] } }) => state.brand.lookup;

export default brand.reducer;
