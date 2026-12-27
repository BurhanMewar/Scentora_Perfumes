import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { checkoutAPI } from "@/utils/apiService";
import { guestCart } from "@/utils/guestStorage";
import type { CheckoutQuote, MyCoupon, OrderDetail, PlaceOrderInput } from "@/types/models";
import { fetchCart } from "./CartSlice";
import { createApiThunk, isCustomerSignedIn } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/**
 * Cash-on-delivery checkout. The quote (subtotal, coupon, shipping, total) always comes from the API;
 * guests send their browser bag, customers use their saved cart.
 */
export interface CheckoutState {
  quote: CheckoutQuote | null;
  couponCode: string;
  myCoupons: MyCoupon[];
  placedOrder: OrderDetail | null;
  isQuoting: boolean;
  isPlacing: boolean;
  isCouponsLoading: boolean;
  error: string | null;
  placeError: string | null;
}

const initialState: CheckoutState = {
  quote: null,
  couponCode: "",
  myCoupons: [],
  placedOrder: null,
  isQuoting: false,
  isPlacing: false,
  isCouponsLoading: false,
  error: null,
  placeError: null,
};

/** Recalculates totals for the current bag; pass a coupon code to try it (an invalid one comes back with `coupon.error`). */
export const fetchCheckoutQuote = createApiThunk("checkout/quote", (couponCode: string | void, { getState }) =>
  checkoutAPI.quote({
    items: isCustomerSignedIn(getState) ? undefined : guestCart.read(),
    coupon_code: couponCode || undefined,
  }),
);

/** Places the order. Guests' bag is sent along and cleared on success; customers' server cart is cleared by the API. */
export const placeOrder = createApiThunk(
  "checkout/placeOrder",
  async (input: Omit<PlaceOrderInput, "items">, { getState, dispatch }) => {
    const signedIn = isCustomerSignedIn(getState);
    const response = await checkoutAPI.placeOrder({ ...input, items: signedIn ? undefined : guestCart.read() });
    if (response.success) {
      if (!signedIn) guestCart.clear();
      dispatch(fetchCart());
    }
    return response;
  },
);

export const fetchMyCoupons = createApiThunk("checkout/myCoupons", () => checkoutAPI.myCoupons());

const checkoutSlice = createSlice({
  name: "checkout",
  initialState,
  reducers: {
    setCouponCode: (state, action: PayloadAction<string>) => {
      state.couponCode = action.payload;
    },
    clearPlacedOrder: (state) => {
      state.placedOrder = null;
    },
    clearCheckoutError: (state) => {
      state.error = null;
      state.placeError = null;
    },
    resetCheckout: () => initialState,
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchCheckoutQuote, {
      flag: "isQuoting",
      onPending: (s, code) => void (s.couponCode = code ?? s.couponCode),
      onFulfilled: (s, p) => void (s.quote = p.data),
    });
    trackAsync(builder, placeOrder, {
      flag: "isPlacing",
      errorKey: "placeError",
      onFulfilled: (s, p) => {
        s.placedOrder = p.data;
        s.quote = null;
        s.couponCode = "";
      },
    });
    trackAsync(builder, fetchMyCoupons, { flag: "isCouponsLoading", onFulfilled: (s, p) => void (s.myCoupons = p.data) });
  },
});

export const { setCouponCode, clearPlacedOrder, clearCheckoutError, resetCheckout } = checkoutSlice.actions;

type Root = { checkout: CheckoutState };
export const selectCheckout = (state: Root) => state.checkout;
export const selectCheckoutQuote = (state: Root) => state.checkout.quote;
export const selectCouponCode = (state: Root) => state.checkout.couponCode;
export const selectAppliedCoupon = (state: Root) => state.checkout.quote?.coupon ?? null;
export const selectMyCoupons = (state: Root) => state.checkout.myCoupons;
export const selectPlacedOrder = (state: Root) => state.checkout.placedOrder;
export const selectIsQuoting = (state: Root) => state.checkout.isQuoting;
export const selectIsPlacingOrder = (state: Root) => state.checkout.isPlacing;
export const selectCheckoutError = (state: Root) => state.checkout.error;
export const selectPlaceOrderError = (state: Root) => state.checkout.placeError;

export default checkoutSlice.reducer;
