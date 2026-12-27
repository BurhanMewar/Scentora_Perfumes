import { cmsCollectionAPI } from "@/utils/apiService";
import type { CatalogQuery, Collection, CollectionInput, NamedRef } from "@/types/models";
import type { Id } from "@/types/api";
import { createApiThunk, errorMessage } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Catalog › Collections, including which products are in each collection. */
export const fetchCollectionLookup = createApiThunk("collection/fetchLookup", () => cmsCollectionAPI.lookup());
export const saveCollectionProducts = createApiThunk("collection/saveProducts", ({ id, productIds }: { id: Id; productIds: Id[] }) =>
  cmsCollectionAPI.saveProducts(id, productIds),
);

const collection = createCrudSlice<
  "collection",
  Collection,
  Collection,
  CollectionInput,
  CatalogQuery,
  { lookup: NamedRef[]; isSavingProducts: boolean }
>({
  name: "collection",
  api: cmsCollectionAPI,
  defaultQuery: { page: 1, limit: 20 },
  extraState: { lookup: [], isSavingProducts: false },
  extraReducers: (builder, asCrud) => {
    builder
      .addCase(fetchCollectionLookup.fulfilled, (state, action) => {
        asCrud(state).lookup = action.payload.data;
      })
      .addCase(saveCollectionProducts.pending, (state) => {
        const s = asCrud(state);
        s.isSavingProducts = true;
        s.updateError = null;
      })
      .addCase(saveCollectionProducts.fulfilled, (state, action) => {
        const s = asCrud(state);
        s.isSavingProducts = false;
        s.current = action.payload.data;
        s.items = s.items.map((c) => (c.id === action.payload.data.id ? { ...c, product_count: action.payload.data.product_count } : c));
        s.lastMessage = action.payload.message;
      })
      .addCase(saveCollectionProducts.rejected, (state, action) => {
        const s = asCrud(state);
        s.isSavingProducts = false;
        s.updateError = errorMessage(action.payload);
      });
  },
});

export const {
  fetchList: fetchCollections,
  fetchMore: fetchMoreCollections,
  fetchById: fetchCollectionById,
  create: createCollection,
  update: updateCollection,
  remove: deleteCollection,
} = collection.thunks;

export const {
  setQuery: setCollectionQuery,
  clearError: clearCollectionError,
  clearCurrent: clearCurrentCollection,
  clearMessage: clearCollectionMessage,
  reset: resetCollectionState,
} = collection.actions;

export const {
  selectState: selectCollectionState,
  selectItems: selectCollections,
  selectMeta: selectCollectionMeta,
  selectCurrent: selectCurrentCollection,
  selectIsLoading: selectCollectionsIsLoading,
  selectIsDetailLoading: selectCollectionIsDetailLoading,
  selectIsCreating: selectCollectionIsCreating,
  selectIsUpdating: selectCollectionIsUpdating,
  selectIsDeleting: selectCollectionIsDeleting,
  selectError: selectCollectionError,
  selectUpdateError: selectCollectionUpdateError,
  selectById: selectCollectionById,
} = collection.selectors;

export const selectCollectionLookup = (state: { collection: { lookup: NamedRef[] } }) => state.collection.lookup;
export const selectCollectionIsSavingProducts = (state: { collection: { isSavingProducts: boolean } }) =>
  state.collection.isSavingProducts;

export default collection.reducer;
