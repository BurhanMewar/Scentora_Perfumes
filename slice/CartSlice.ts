import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { cartAPI, catalogAPI } from "@/utils/apiService";
import { guestCart } from "@/utils/guestStorage";
import type { Id } from "@/types/api";
import type { Cart } from "@/types/models";
import { createApiThunk, errorMessage, isCustomerSignedIn, localResponse } from "./utils/createApiThunk";

/**
 * Shopping bag for guests and customers.
 * Signed in: the server cart (cart_items). Guest: variant ids in localStorage, priced by POST /cart/quote.
 * Either way prices and stock always come from the API.
 */
export interface CartState {
  cart: Cart;
  isLoading: boolean;
  /** Variant currently being added/updated/removed (for per-line spinners). */
  pendingVariantId: Id | null;
  isOpen: boolean;
  error: string | null;
  lastMessage: string | null;
  /** Product (slug) being quick-added from a product card. */
  quickAddSlug: string | null;
}

const EMPTY_CART: Cart = { items: [], total_quantity: 0, subtotal: "0.00" };

const initialState: CartState = {
  cart: EMPTY_CART,
  isLoading: false,
  pendingVariantId: null,
  isOpen: false,
  error: null,
  lastMessage: null,
  quickAddSlug: null,
};

const priceGuest = async () => {
  const lines = guestCart.read();
  return lines.length ? cartAPI.quote(lines) : localResponse(EMPTY_CART);
};

export const fetchCart = createApiThunk("cart/fetch", (_: void, { getState }) =>
  isCustomerSignedIn(getState) ? cartAPI.get() : priceGuest(),
);

export const addToCart = createApiThunk("cart/add", async ({ variantId, quantity = 1 }: { variantId: Id; quantity?: number }, { getState }) => {
  if (isCustomerSignedIn(getState)) return cartAPI.addItem({ variant_id: variantId, quantity });
  guestCart.add(variantId, quantity);
  return priceGuest();
});

export const updateCartItem = createApiThunk("cart/update", async ({ variantId, quantity }: { variantId: Id; quantity: number }, { getState }) => {
  if (isCustomerSignedIn(getState)) return cartAPI.updateItem(variantId, quantity);
  guestCart.set(variantId, quantity);
  return priceGuest();
});

export const removeCartItem = createApiThunk("cart/remove", async (variantId: Id, { getState }) => {
  if (isCustomerSignedIn(getState)) return cartAPI.removeItem(variantId);
  guestCart.remove(variantId);
  return priceGuest();
});

export const clearCart = createApiThunk("cart/clear", async (_: void, { getState }) => {
  if (isCustomerSignedIn(getState)) return cartAPI.clear();
  guestCart.clear();
  return localResponse(EMPTY_CART);
});

/**
 * "Add to bag" from a product card (cards carry no variant ids): loads the product, picks its first
 * in-stock size and adds it, which opens the bag drawer as usual.
 */
export const quickAddToCart = createApiThunk("cart/quickAdd", async (slug: string, { dispatch }) => {
  const detail = await catalogAPI.getProduct(slug);
  if (!detail.success) return { ...detail, data: null };
  const variant = detail.data.variants.find((v) => v.in_stock !== false);
  if (!variant) return { ...detail, success: false, message: "This fragrance is sold out.", data: null };
  await dispatch(addToCart({ variantId: variant.id, quantity: 1 }));
  return localResponse(variant.id as Id | null);
});

/** After sign-in: moves the guest bag into the account, then forgets it locally. */
export const mergeGuestCart = createApiThunk("cart/mergeGuest", async () => {
  const lines = guestCart.read();
  if (!lines.length) return cartAPI.get();
  const merged = await cartAPI.merge(lines);
  if (merged.success) guestCart.clear();
  return merged;
});

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    openCart: (state) => {
      state.isOpen = true;
    },
    closeCart: (state) => {
      state.isOpen = false;
    },
    setCartOpen: (state, action: PayloadAction<boolean>) => {
      state.isOpen = action.payload;
    },
    clearCartError: (state) => {
      state.error = null;
    },
    /** Signed out: show the (now empty) guest bag. */
    resetCart: () => initialState,
  },
  extraReducers: (builder) => {
    const lineThunks = [addToCart, updateCartItem, removeCartItem] as const;
    for (const thunk of lineThunks) {
      builder
        .addCase(thunk.pending, (state, action) => {
          const arg = action.meta.arg as { variantId?: Id } | Id;
          state.pendingVariantId = typeof arg === "string" ? arg : (arg.variantId ?? null);
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.pendingVariantId = null;
          state.cart = action.payload.data;
          state.lastMessage = action.payload.message;
          // Adding an item opens the bag drawer (one fulfilled reducer per action: RTK error #29).
          if (thunk === addToCart) state.isOpen = true;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.pendingVariantId = null;
          state.error = errorMessage(action.payload);
        });
    }
    builder
      .addCase(quickAddToCart.pending, (state, action) => {
        state.quickAddSlug = action.meta.arg;
        state.error = null;
      })
      .addCase(quickAddToCart.fulfilled, (state) => {
        state.quickAddSlug = null;
      })
      .addCase(quickAddToCart.rejected, (state, action) => {
        state.quickAddSlug = null;
        state.error = errorMessage(action.payload);
        state.isOpen = true;
      });
    for (const thunk of [fetchCart, clearCart, mergeGuestCart] as const) {
      builder
        .addCase(thunk.pending, (state) => {
          state.isLoading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.isLoading = false;
          state.cart = action.payload.data;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.isLoading = false;
          state.error = errorMessage(action.payload);
        });
    }
  },
});

export const { openCart, closeCart, setCartOpen, clearCartError, resetCart } = cartSlice.actions;

type Root = { cart: CartState };
export const selectCart = (state: Root) => state.cart.cart;
export const selectCartItems = (state: Root) => state.cart.cart.items;
export const selectCartQuantity = (state: Root) => state.cart.cart.total_quantity;
export const selectCartSubtotal = (state: Root) => state.cart.cart.subtotal;
export const selectCartIsLoading = (state: Root) => state.cart.isLoading;
export const selectCartPendingVariantId = (state: Root) => state.cart.pendingVariantId;
export const selectCartIsOpen = (state: Root) => state.cart.isOpen;
export const selectQuickAddSlug = (state: Root) => state.cart.quickAddSlug;
export const selectCartError = (state: Root) => state.cart.error;
/** Lines that can't be bought as-is (removed product or not enough stock). */
export const selectCartProblems = (state: Root) => state.cart.cart.items.filter((l) => !l.purchasable || !l.in_stock);

export default cartSlice.reducer;
