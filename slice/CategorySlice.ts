import { cmsCategoryAPI } from "@/utils/apiService";
import type { CatalogQuery, Category, CategoryInput, NamedRef } from "@/types/models";
import type { Id } from "@/types/api";
import { createApiThunk } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

type CategoryLookup = NamedRef & { parent_category_id: Id | null };

/** CMS › Catalog › Categories (tree through parent_category_id). */
export const fetchCategoryLookup = createApiThunk("category/fetchLookup", () => cmsCategoryAPI.lookup());

const category = createCrudSlice<"category", Category, Category, CategoryInput, CatalogQuery, { lookup: CategoryLookup[] }>({
  name: "category",
  api: cmsCategoryAPI,
  defaultQuery: { page: 1, limit: 20 },
  extraState: { lookup: [] },
  extraReducers: (builder, asCrud) => {
    builder.addCase(fetchCategoryLookup.fulfilled, (state, action) => {
      asCrud(state).lookup = action.payload.data;
    });
  },
});

export const {
  fetchList: fetchCategories,
  fetchMore: fetchMoreCategories,
  fetchById: fetchCategoryById,
  create: createCategory,
  update: updateCategory,
  remove: deleteCategory,
} = category.thunks;

export const {
  setQuery: setCategoryQuery,
  clearError: clearCategoryError,
  clearCurrent: clearCurrentCategory,
  clearMessage: clearCategoryMessage,
  reset: resetCategoryState,
} = category.actions;

export const {
  selectState: selectCategoryState,
  selectItems: selectCategories,
  selectMeta: selectCategoryMeta,
  selectCurrent: selectCurrentCategory,
  selectIsLoading: selectCategoriesIsLoading,
  selectIsDetailLoading: selectCategoryIsDetailLoading,
  selectIsCreating: selectCategoryIsCreating,
  selectIsUpdating: selectCategoryIsUpdating,
  selectIsDeleting: selectCategoryIsDeleting,
  selectError: selectCategoryError,
  selectUpdateError: selectCategoryUpdateError,
  selectById: selectCategoryById,
} = category.selectors;

export const selectCategoryLookup = (state: { category: { lookup: CategoryLookup[] } }) => state.category.lookup;

export default category.reducer;
