import { bannerAPI } from "@/utils/apiService";
import type { Banner, BannerInput, ContentQuery } from "@/types/models";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Content › Banners (home page slides with optional schedule). */
const banner = createCrudSlice<"banner", Banner, Banner, BannerInput, ContentQuery>({
  name: "banner",
  api: bannerAPI,
  defaultQuery: { page: 1, limit: 20 },
});

export const {
  fetchList: fetchBanners,
  fetchMore: fetchMoreBanners,
  fetchById: fetchBannerById,
  create: createBanner,
  update: updateBanner,
  remove: deleteBanner,
} = banner.thunks;

export const {
  setQuery: setBannerQuery,
  clearError: clearBannerError,
  clearCurrent: clearCurrentBanner,
  clearMessage: clearBannerMessage,
  reset: resetBannerState,
} = banner.actions;

export const {
  selectState: selectBannerState,
  selectItems: selectBanners,
  selectMeta: selectBannerMeta,
  selectCurrent: selectCurrentBanner,
  selectIsLoading: selectBannersIsLoading,
  selectIsDetailLoading: selectBannerIsDetailLoading,
  selectIsCreating: selectBannerIsCreating,
  selectIsUpdating: selectBannerIsUpdating,
  selectIsDeleting: selectBannerIsDeleting,
  selectError: selectBannerError,
  selectUpdateError: selectBannerUpdateError,
  selectById: selectBannerById,
} = banner.selectors;

export default banner.reducer;
