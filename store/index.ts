import { configureStore } from "@reduxjs/toolkit";
// Storefront
import authReducer from "../slice/AuthSlice";
import accountReducer from "../slice/AccountSlice";
import catalogReducer from "../slice/CatalogSlice";
import productDetailReducer from "../slice/ProductDetailSlice";
import cartReducer from "../slice/CartSlice";
import wishlistReducer from "../slice/WishlistSlice";
import checkoutReducer from "../slice/CheckoutSlice";
import orderReducer from "../slice/OrderSlice";
import notificationReducer from "../slice/NotificationSlice";
import contentReducer from "../slice/ContentSlice";
import engagementReducer from "../slice/EngagementSlice";
import pageLayoutReducer from "../slice/PageLayoutSlice";
// CMS
import cmsAuthReducer from "../slice/CmsAuthSlice";
import dashboardReducer from "../slice/DashboardSlice";
import userReducer from "../slice/UserSlice";
import roleReducer from "../slice/RoleSlice";
import permissionTaskReducer from "../slice/PermissionTaskSlice";
import cmsProductReducer from "../slice/CmsProductSlice";
import categoryReducer from "../slice/CategorySlice";
import brandReducer from "../slice/BrandSlice";
import collectionReducer from "../slice/CollectionSlice";
import bestSellerReducer from "../slice/BestSellerSlice";
import inventoryReducer from "../slice/InventorySlice";
import cmsOrderReducer from "../slice/CmsOrderSlice";
import customerReducer from "../slice/CustomerSlice";
import couponReducer from "../slice/CouponSlice";
import cmsReviewReducer from "../slice/CmsReviewSlice";
import bannerReducer from "../slice/BannerSlice";
import pageReducer from "../slice/PageSlice";
import faqReducer from "../slice/FaqSlice";
import siteSettingReducer from "../slice/SiteSettingSlice";
import newsletterReducer from "../slice/NewsletterSlice";
import inquiryReducer from "../slice/InquirySlice";
import pageBuilderReducer from "../slice/PageBuilderSlice";
import bulkUploadReducer from "../slice/BulkUploadSlice";
import translationReducer from "../slice/TranslationSlice";

export const makeStore = () =>
  configureStore({
    reducer: {
      // storefront
      auth: authReducer,
      account: accountReducer,
      catalog: catalogReducer,
      productDetail: productDetailReducer,
      cart: cartReducer,
      wishlist: wishlistReducer,
      checkout: checkoutReducer,
      order: orderReducer,
      notification: notificationReducer,
      content: contentReducer,
      engagement: engagementReducer,
      pageLayout: pageLayoutReducer,
      // cms
      cmsAuth: cmsAuthReducer,
      dashboard: dashboardReducer,
      user: userReducer,
      role: roleReducer,
      permissionTask: permissionTaskReducer,
      cmsProduct: cmsProductReducer,
      category: categoryReducer,
      brand: brandReducer,
      collection: collectionReducer,
      bestSeller: bestSellerReducer,
      inventory: inventoryReducer,
      cmsOrder: cmsOrderReducer,
      customer: customerReducer,
      coupon: couponReducer,
      cmsReview: cmsReviewReducer,
      banner: bannerReducer,
      page: pageReducer,
      faq: faqReducer,
      siteSetting: siteSettingReducer,
      newsletter: newsletterReducer,
      inquiry: inquiryReducer,
      pageBuilder: pageBuilderReducer,
      bulkUpload: bulkUploadReducer,
      translation: translationReducer,
    },
    devTools: process.env.NODE_ENV !== "production",
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
