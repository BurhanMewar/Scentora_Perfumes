import { createSlice } from "@reduxjs/toolkit";
import { wishlistAPI } from "@/utils/apiService";
import { guestWishlist } from "@/utils/guestStorage";
import type { Id } from "@/types/api";
import type { ProductCard, WishlistState as WishlistData } from "@/types/models";
import { createApiThunk, errorMessage, isCustomerSignedIn, localResponse } from "./utils/createApiThunk";

/** Saved products. Signed in: server wishlist. Guest: product card snapshots in localStorage. */
export interface WishlistState {
  items: ProductCard[];
  productIds: Id[];
  isLoading: boolean;
  pendingProductId: Id | null;
  error: string | null;
}

const initialState: WishlistState = { items: [], productIds: [], isLoading: false, pendingProductId: null, error: null };

const guestData = (items: ProductCard[]): WishlistData => ({ items, product_ids: items.map((p) => p.id) });

export const fetchWishlist = createApiThunk("wishlist/fetch", async (_: void, { getState }) =>
  isCustomerSignedIn(getState) ? wishlistAPI.get() : localResponse(guestData(guestWishlist.read())),
);

export const addToWishlist = createApiThunk("wishlist/add", async (product: ProductCard, { getState }) =>
  isCustomerSignedIn(getState) ? wishlistAPI.add(product.id) : localResponse(guestData(guestWishlist.add(product))),
);

export const removeFromWishlist = createApiThunk("wishlist/remove", async (productId: Id, { getState }) =>
  isCustomerSignedIn(getState) ? wishlistAPI.remove(productId) : localResponse(guestData(guestWishlist.remove(productId))),
);

/** After sign-in: saves the guest wishlist to the account, then clears it locally. */
export const mergeGuestWishlist = createApiThunk("wishlist/mergeGuest", async () => {
  const ids = guestWishlist.read().map((p) => p.id);
  if (!ids.length) return wishlistAPI.get();
  const merged = await wishlistAPI.merge(ids);
  if (merged.success) guestWishlist.clear();
  return merged;
});

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    clearWishlistError: (state) => {
      state.error = null;
    },
    resetWishlist: () => initialState,
  },
  extraReducers: (builder) => {
    for (const thunk of [fetchWishlist, mergeGuestWishlist] as const) {
      builder
        .addCase(thunk.pending, (state) => {
          state.isLoading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.isLoading = false;
          state.items = action.payload.data.items;
          state.productIds = action.payload.data.product_ids;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.isLoading = false;
          state.error = errorMessage(action.payload);
        });
    }
    builder
      .addCase(addToWishlist.pending, (state, action) => {
        state.pendingProductId = action.meta.arg.id;
      })
      .addCase(removeFromWishlist.pending, (state, action) => {
        state.pendingProductId = action.meta.arg;
      });
    for (const thunk of [addToWishlist, removeFromWishlist] as const) {
      builder
        .addCase(thunk.fulfilled, (state, action) => {
          state.pendingProductId = null;
          state.items = action.payload.data.items;
          state.productIds = action.payload.data.product_ids;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.pendingProductId = null;
          state.error = errorMessage(action.payload);
        });
    }
  },
});

export const { clearWishlistError, resetWishlist } = wishlistSlice.actions;

type Root = { wishlist: WishlistState };
export const selectWishlistItems = (state: Root) => state.wishlist.items;
export const selectWishlistCount = (state: Root) => state.wishlist.productIds.length;
export const selectIsInWishlist = (state: Root, productId: Id) => state.wishlist.productIds.includes(productId);
export const selectWishlistIsLoading = (state: Root) => state.wishlist.isLoading;
export const selectWishlistPendingProductId = (state: Root) => state.wishlist.pendingProductId;
export const selectWishlistError = (state: Root) => state.wishlist.error;

export default wishlistSlice.reducer;
