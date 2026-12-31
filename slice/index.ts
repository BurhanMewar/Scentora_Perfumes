// Reducers from a single file (same convention as the SPB front end).
// Thunks, actions and selectors are imported from each slice file directly to avoid name clashes
// (e.g. catalog `fetchBrands` for the shop vs. CMS `fetchBrands` in BrandSlice).

// Storefront
export { default as authReducer } from "./AuthSlice";
export { default as accountReducer } from "./AccountSlice";
export { default as catalogReducer } from "./CatalogSlice";
export { default as productDetailReducer } from "./ProductDetailSlice";
export { default as cartReducer } from "./CartSlice";
export { default as wishlistReducer } from "./WishlistSlice";
export { default as checkoutReducer } from "./CheckoutSlice";
export { default as orderReducer } from "./OrderSlice";
export { default as notificationReducer } from "./NotificationSlice";
export { default as contentReducer } from "./ContentSlice";
export { default as engagementReducer } from "./EngagementSlice";
export { default as pageLayoutReducer } from "./PageLayoutSlice";

// CMS
export { default as cmsAuthReducer } from "./CmsAuthSlice";
export { default as dashboardReducer } from "./DashboardSlice";
export { default as userReducer } from "./UserSlice";
export { default as roleReducer } from "./RoleSlice";
export { default as permissionTaskReducer } from "./PermissionTaskSlice";
export { default as cmsProductReducer } from "./CmsProductSlice";
export { default as categoryReducer } from "./CategorySlice";
export { default as brandReducer } from "./BrandSlice";
export { default as collectionReducer } from "./CollectionSlice";
export { default as bestSellerReducer } from "./BestSellerSlice";
export { default as inventoryReducer } from "./InventorySlice";
export { default as cmsOrderReducer } from "./CmsOrderSlice";
export { default as customerReducer } from "./CustomerSlice";
export { default as couponReducer } from "./CouponSlice";
export { default as cmsReviewReducer } from "./CmsReviewSlice";
export { default as bannerReducer } from "./BannerSlice";
export { default as pageReducer } from "./PageSlice";
export { default as faqReducer } from "./FaqSlice";
export { default as siteSettingReducer } from "./SiteSettingSlice";
export { default as newsletterReducer } from "./NewsletterSlice";
export { default as inquiryReducer } from "./InquirySlice";
export { default as pageBuilderReducer } from "./PageBuilderSlice";
export { default as bulkUploadReducer } from "./BulkUploadSlice";
export { default as translationReducer } from "./TranslationSlice";
