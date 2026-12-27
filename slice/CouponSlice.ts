import { couponAPI } from "@/utils/apiService";
import type { CatalogQuery, Coupon, CouponInput } from "@/types/models";
import type { Id } from "@/types/api";
import { createApiThunk, errorMessage } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Sales › Coupons, including private assignment to customers. */
export const assignCouponUsers = createApiThunk("coupon/assignUsers", ({ id, userIds }: { id: Id; userIds: Id[] }) =>
  couponAPI.assignUsers(id, userIds),
);

const coupon = createCrudSlice<"coupon", Coupon, Coupon, CouponInput, CatalogQuery, { isAssigning: boolean }>({
  name: "coupon",
  api: couponAPI,
  defaultQuery: { page: 1, limit: 20 },
  extraState: { isAssigning: false },
  extraReducers: (builder, asCrud) => {
    builder
      .addCase(assignCouponUsers.pending, (state) => {
        asCrud(state).isAssigning = true;
        asCrud(state).updateError = null;
      })
      .addCase(assignCouponUsers.fulfilled, (state, action) => {
        const s = asCrud(state);
        s.isAssigning = false;
        s.current = action.payload.data;
        s.items = s.items.map((c) =>
          c.id === action.payload.data.id
            ? { ...c, assigned_users: action.payload.data.assignments?.length ?? 0, is_private: !!action.payload.data.assignments?.length }
            : c,
        );
        s.lastMessage = action.payload.message;
      })
      .addCase(assignCouponUsers.rejected, (state, action) => {
        asCrud(state).isAssigning = false;
        asCrud(state).updateError = errorMessage(action.payload);
      });
  },
});

export const {
  fetchList: fetchCoupons,
  fetchMore: fetchMoreCoupons,
  fetchById: fetchCouponById,
  create: createCoupon,
  update: updateCoupon,
  remove: deleteCoupon,
} = coupon.thunks;

export const {
  setQuery: setCouponQuery,
  clearError: clearCouponError,
  clearCurrent: clearCurrentCoupon,
  clearMessage: clearCouponMessage,
  reset: resetCouponState,
} = coupon.actions;

export const {
  selectState: selectCouponState,
  selectItems: selectCoupons,
  selectMeta: selectCouponMeta,
  selectCurrent: selectCurrentCoupon,
  selectIsLoading: selectCouponsIsLoading,
  selectIsDetailLoading: selectCouponIsDetailLoading,
  selectIsCreating: selectCouponIsCreating,
  selectIsUpdating: selectCouponIsUpdating,
  selectIsDeleting: selectCouponIsDeleting,
  selectError: selectCouponError,
  selectUpdateError: selectCouponUpdateError,
  selectById: selectCouponById,
} = coupon.selectors;

export const selectCouponIsAssigning = (state: { coupon: { isAssigning: boolean } }) => state.coupon.isAssigning;

export default coupon.reducer;
