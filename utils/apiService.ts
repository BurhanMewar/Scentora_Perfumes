import {
  CMS_AUTH_ENDPOINTS,
  CMS_BANNER_ENDPOINTS,
  CMS_BEST_SELLER_ENDPOINTS,
  CMS_BRAND_ENDPOINTS,
  CMS_BULK_UPLOAD_ENDPOINTS,
  CMS_CATEGORY_ENDPOINTS,
  CMS_COLLECTION_ENDPOINTS,
  CMS_COUPON_ENDPOINTS,
  CMS_CUSTOMER_ENDPOINTS,
  CMS_DASHBOARD_ENDPOINTS,
  CMS_FAQ_ENDPOINTS,
  CMS_INQUIRY_ENDPOINTS,
  CMS_INVENTORY_ENDPOINTS,
  CMS_NEWSLETTER_ENDPOINTS,
  CMS_ORDER_ENDPOINTS,
  CMS_PAGE_ENDPOINTS,
  CMS_PAGE_LAYOUT_ENDPOINTS,
  CMS_PERMISSION_TASK_ENDPOINTS,
  CMS_PRODUCT_ENDPOINTS,
  CMS_REVIEW_ENDPOINTS,
  CMS_ROLE_ENDPOINTS,
  CMS_SEARCH_ENDPOINTS,
  CMS_SITE_SETTING_ENDPOINTS,
  CMS_UPLOAD_ENDPOINTS,
  CMS_USER_ENDPOINTS,
  SF_ACCOUNT_ENDPOINTS,
  SF_AUTH_ENDPOINTS,
  SF_CART_ENDPOINTS,
  SF_CATALOG_ENDPOINTS,
  SF_CHECKOUT_ENDPOINTS,
  SF_CONTENT_ENDPOINTS,
  SF_ENGAGEMENT_ENDPOINTS,
  SF_NOTIFICATION_ENDPOINTS,
  SF_ORDER_ENDPOINTS,
  SF_PAGE_LAYOUT_ENDPOINTS,
  SF_REVIEW_ENDPOINTS,
  SF_WISHLIST_ENDPOINTS,
} from "@/constants/apiConstants";
import type { Id, ListQuery } from "@/types/api";
import type * as M from "@/types/models";
import proxyService from "./proxyService";

const p = proxyService;

/** CRUD calls for a standard CMS resource (list/detail/create/update/delete). */
function crud<TRow, TDetail, TInput, TQuery extends ListQuery>(endpoints: { LIST: string; DETAIL: (id: string) => string }) {
  return {
    list: (query?: TQuery) => p.get<TRow[]>(endpoints.LIST, query),
    getById: (id: Id) => p.get<TDetail>(endpoints.DETAIL(id)),
    create: (input: TInput) => p.post<TDetail>(endpoints.LIST, input),
    update: (id: Id, input: Partial<TInput>) => p.patch<TDetail>(endpoints.DETAIL(id), input),
    remove: (id: Id) => p.delete<null>(endpoints.DETAIL(id)),
  };
}

// ================================================================== storefront

export const storefrontAuthAPI = {
  register: (input: M.RegisterInput) => p.post<M.AuthSession>(SF_AUTH_ENDPOINTS.REGISTER, input),
  login: (input: M.LoginInput) => p.post<M.AuthSession>(SF_AUTH_ENDPOINTS.LOGIN, input),
  logout: () => p.post<null>(SF_AUTH_ENDPOINTS.LOGOUT),
  me: () => p.get<M.AuthSession>(SF_AUTH_ENDPOINTS.ME),
  forgotPassword: (input: M.ForgotPasswordInput) => p.post<null>(SF_AUTH_ENDPOINTS.FORGOT_PASSWORD, input),
  resetPassword: (input: M.ResetPasswordInput) => p.post<null>(SF_AUTH_ENDPOINTS.RESET_PASSWORD, input),
  changePassword: (input: M.ChangePasswordInput) => p.post<null>(SF_AUTH_ENDPOINTS.CHANGE_PASSWORD, input),
};

export const accountAPI = {
  getProfile: () => p.get<M.Profile>(SF_ACCOUNT_ENDPOINTS.PROFILE),
  updateProfile: (input: { name: string }) => p.patch<M.Profile>(SF_ACCOUNT_ENDPOINTS.PROFILE, input),
  getAddresses: () => p.get<M.Address[]>(SF_ACCOUNT_ENDPOINTS.ADDRESSES),
  getAddress: (id: Id) => p.get<M.Address>(SF_ACCOUNT_ENDPOINTS.ADDRESS(id)),
  createAddress: (input: M.AddressInput) => p.post<M.Address>(SF_ACCOUNT_ENDPOINTS.ADDRESSES, input),
  updateAddress: (id: Id, input: Partial<M.AddressInput>) => p.patch<M.Address>(SF_ACCOUNT_ENDPOINTS.ADDRESS(id), input),
  deleteAddress: (id: Id) => p.delete<null>(SF_ACCOUNT_ENDPOINTS.ADDRESS(id)),
};

export const catalogAPI = {
  getProducts: (query?: M.ProductQuery) => p.get<M.ProductCard[]>(SF_CATALOG_ENDPOINTS.PRODUCTS, query),
  getProduct: (idOrSlug: string) => p.get<M.ProductDetail>(SF_CATALOG_ENDPOINTS.PRODUCT(idOrSlug)),
  getBestSellers: (query?: M.ProductQuery) => p.get<M.ProductCard[]>(SF_CATALOG_ENDPOINTS.BEST_SELLERS, query),
  getCategories: () => p.get<M.Category[]>(SF_CATALOG_ENDPOINTS.CATEGORIES),
  getCategory: (slug: string) => p.get<M.Category>(SF_CATALOG_ENDPOINTS.CATEGORY(slug)),
  getBrands: () => p.get<M.Brand[]>(SF_CATALOG_ENDPOINTS.BRANDS),
  getBrand: (slug: string) => p.get<M.Brand>(SF_CATALOG_ENDPOINTS.BRAND(slug)),
  getCollections: () => p.get<M.Collection[]>(SF_CATALOG_ENDPOINTS.COLLECTIONS),
  getCollection: (slug: string) => p.get<M.Collection>(SF_CATALOG_ENDPOINTS.COLLECTION(slug)),
};

export const reviewAPI = {
  list: (productId: Id, query?: ListQuery) => p.get<M.Review[]>(SF_REVIEW_ENDPOINTS.LIST(productId), query),
  summary: (productId: Id) => p.get<M.ReviewSummary>(SF_REVIEW_ENDPOINTS.SUMMARY(productId)),
  saveMine: (productId: Id, input: M.SaveReviewInput) => p.put<unknown>(SF_REVIEW_ENDPOINTS.MINE(productId), input),
  deleteMine: (productId: Id) => p.delete<null>(SF_REVIEW_ENDPOINTS.MINE(productId)),
};

export const cartAPI = {
  get: () => p.get<M.Cart>(SF_CART_ENDPOINTS.CART),
  quote: (items: M.CartLineInput[]) => p.post<M.Cart>(SF_CART_ENDPOINTS.QUOTE, { items }),
  addItem: (input: M.CartLineInput) => p.post<M.Cart>(SF_CART_ENDPOINTS.ITEMS, input),
  updateItem: (variantId: Id, quantity: number) => p.patch<M.Cart>(SF_CART_ENDPOINTS.ITEM(variantId), { quantity }),
  removeItem: (variantId: Id) => p.delete<M.Cart>(SF_CART_ENDPOINTS.ITEM(variantId)),
  clear: () => p.delete<M.Cart>(SF_CART_ENDPOINTS.CART),
  merge: (items: M.CartLineInput[]) => p.post<M.Cart>(SF_CART_ENDPOINTS.MERGE, { items }),
};

export const wishlistAPI = {
  get: () => p.get<M.WishlistState>(SF_WISHLIST_ENDPOINTS.WISHLIST),
  add: (productId: Id) => p.post<M.WishlistState>(SF_WISHLIST_ENDPOINTS.WISHLIST, { product_id: productId }),
  remove: (productId: Id) => p.delete<M.WishlistState>(SF_WISHLIST_ENDPOINTS.ITEM(productId)),
  merge: (productIds: Id[]) => p.post<M.WishlistState>(SF_WISHLIST_ENDPOINTS.MERGE, { product_ids: productIds }),
};

export const checkoutAPI = {
  quote: (input: M.QuoteInput) => p.post<M.CheckoutQuote>(SF_CHECKOUT_ENDPOINTS.QUOTE, input),
  placeOrder: (input: M.PlaceOrderInput) => p.post<M.OrderDetail>(SF_CHECKOUT_ENDPOINTS.PLACE_ORDER, input),
  myCoupons: () => p.get<M.MyCoupon[]>(SF_CHECKOUT_ENDPOINTS.MY_COUPONS),
};

export const orderAPI = {
  list: (query?: ListQuery) => p.get<M.OrderSummary[]>(SF_ORDER_ENDPOINTS.LIST, query),
  getById: (id: Id) => p.get<M.OrderDetail>(SF_ORDER_ENDPOINTS.DETAIL(id)),
  track: (orderNumber: string, email: string) =>
    p.get<M.OrderDetail>(SF_ORDER_ENDPOINTS.TRACK, { order_number: orderNumber, email }),
  cancel: (id: Id, reason?: string) => p.post<M.OrderDetail>(SF_ORDER_ENDPOINTS.CANCEL(id), { reason }),
  requestReturn: (id: Id, reason?: string) => p.post<M.OrderDetail>(SF_ORDER_ENDPOINTS.RETURN(id), { reason }),
};

export const notificationAPI = {
  list: (query?: ListQuery) => p.get<M.Notification[]>(SF_NOTIFICATION_ENDPOINTS.LIST, query),
  unreadCount: () => p.get<{ unread: number }>(SF_NOTIFICATION_ENDPOINTS.UNREAD_COUNT),
  markRead: (id: Id) => p.post<{ unread: number }>(SF_NOTIFICATION_ENDPOINTS.READ(id)),
  markAllRead: () => p.post<{ unread: number }>(SF_NOTIFICATION_ENDPOINTS.READ_ALL),
};

export const contentAPI = {
  banners: () => p.get<M.Banner[]>(SF_CONTENT_ENDPOINTS.BANNERS),
  faqs: () => p.get<M.Faq[]>(SF_CONTENT_ENDPOINTS.FAQS),
  page: (slug: string) => p.get<M.Page>(SF_CONTENT_ENDPOINTS.PAGE(slug)),
  siteSettings: () => p.get<M.SiteSettings>(SF_CONTENT_ENDPOINTS.SITE_SETTINGS),
};

export const pageLayoutAPI = {
  /** Published layouts for several pages; unknown or never-published keys are omitted. */
  getMany: (keys: string[]) => p.get<M.PublishedPageLayouts>(SF_PAGE_LAYOUT_ENDPOINTS.LIST, { keys: keys.join(",") }),
  get: (key: string) => p.get<M.PublishedPageLayout>(SF_PAGE_LAYOUT_ENDPOINTS.DETAIL(key)),
};

export const engagementAPI = {
  subscribe: (email: string) => p.post<null>(SF_ENGAGEMENT_ENDPOINTS.NEWSLETTER, { email }),
  unsubscribe: (email: string) => p.post<null>(SF_ENGAGEMENT_ENDPOINTS.UNSUBSCRIBE, { email }),
  contact: (input: M.ContactInput) => p.post<null>(SF_ENGAGEMENT_ENDPOINTS.CONTACT, input),
};

// ================================================================== cms

export const cmsAuthAPI = {
  login: (input: M.LoginInput) => p.post<M.AuthSession>(CMS_AUTH_ENDPOINTS.LOGIN, input),
  logout: () => p.post<null>(CMS_AUTH_ENDPOINTS.LOGOUT),
  me: () => p.get<M.AuthSession>(CMS_AUTH_ENDPOINTS.ME),
  changePassword: (input: M.ChangePasswordInput) => p.post<{ revoked_sessions: number }>(CMS_AUTH_ENDPOINTS.CHANGE_PASSWORD, input),
  /** PATCH /cms/auth/me: the staff member's own name / phone / job title / about. */
  updateMe: (input: M.StaffProfileInput) => p.patch<M.AuthSession | M.AuthUser>(CMS_AUTH_ENDPOINTS.ME, input),
};

export const dashboardAPI = {
  summary: (days?: number) => p.get<M.Dashboard>(CMS_DASHBOARD_ENDPOINTS.SUMMARY, days ? { days } : undefined),
  search: (q: string) => p.get<M.CmsSearchResults>(CMS_SEARCH_ENDPOINTS.SEARCH, { q }),
};

export const userAPI = {
  ...crud<M.CmsUser, M.CmsUser, M.CreateUserInput, M.UserQuery>(CMS_USER_ENDPOINTS),
  update: (id: Id, input: M.UpdateUserInput) => p.patch<M.CmsUser>(CMS_USER_ENDPOINTS.DETAIL(id), input),
  forceLogout: (id: Id) => p.post<null>(CMS_USER_ENDPOINTS.FORCE_LOGOUT(id)),
  forceLogoutAll: () => p.post<null>(CMS_USER_ENDPOINTS.FORCE_LOGOUT_ALL),
  getRole: (id: Id) => p.get<M.RoleSummary | null>(CMS_USER_ENDPOINTS.ROLE(id)),
  setRole: (id: Id, roleId: Id) => p.put<unknown>(CMS_USER_ENDPOINTS.ROLE(id), { role_id: roleId }),
  removeRole: (id: Id) => p.delete<null>(CMS_USER_ENDPOINTS.ROLE(id)),
};

export const roleAPI = {
  ...crud<M.Role, M.Role, M.RoleInput, M.RoleQuery>(CMS_ROLE_ENDPOINTS),
  lookup: (query?: { is_storefront?: boolean }) => p.get<{ id: Id; name: string }[]>(CMS_ROLE_ENDPOINTS.LOOKUP, query),
  getPermissions: (id: Id) => p.get<M.RolePermission[]>(CMS_ROLE_ENDPOINTS.PERMISSIONS(id)),
  savePermissions: (id: Id, permissions: M.PermissionFlagsInput[]) =>
    p.put<M.RolePermission[]>(CMS_ROLE_ENDPOINTS.PERMISSIONS(id), { permissions }),
};

export const permissionTaskAPI = {
  ...crud<M.PermissionTask, M.PermissionTask, M.PermissionTaskInput, ListQuery>(CMS_PERMISSION_TASK_ENDPOINTS),
  parents: () => p.get<M.PermissionTask[]>(CMS_PERMISSION_TASK_ENDPOINTS.PARENTS),
};

export const cmsProductAPI = {
  ...crud<M.CmsProduct, M.CmsProductDetail, M.ProductInput, M.CmsProductQuery>(CMS_PRODUCT_ENDPOINTS),
  saveVariants: (id: Id, variants: M.VariantInput[]) => p.put<M.CmsProductDetail>(CMS_PRODUCT_ENDPOINTS.VARIANTS(id), { variants }),
  saveImages: (id: Id, images: M.ImageInput[]) => p.put<M.CmsProductDetail>(CMS_PRODUCT_ENDPOINTS.IMAGES(id), { images }),
};

export const cmsCategoryAPI = {
  ...crud<M.Category, M.Category, M.CategoryInput, M.CatalogQuery>(CMS_CATEGORY_ENDPOINTS),
  lookup: () => p.get<(M.NamedRef & { parent_category_id: Id | null })[]>(CMS_CATEGORY_ENDPOINTS.LOOKUP),
};

export const cmsBrandAPI = {
  ...crud<M.Brand, M.Brand, M.BrandInput, M.CatalogQuery>(CMS_BRAND_ENDPOINTS),
  lookup: () => p.get<M.NamedRef[]>(CMS_BRAND_ENDPOINTS.LOOKUP),
};

export const cmsCollectionAPI = {
  ...crud<M.Collection, M.Collection, M.CollectionInput, M.CatalogQuery>(CMS_COLLECTION_ENDPOINTS),
  lookup: () => p.get<M.NamedRef[]>(CMS_COLLECTION_ENDPOINTS.LOOKUP),
  saveProducts: (id: Id, productIds: Id[]) => p.put<M.Collection>(CMS_COLLECTION_ENDPOINTS.PRODUCTS(id), { product_ids: productIds }),
};

export const cmsBestSellerAPI = {
  list: (query?: M.CmsProductQuery) => p.get<M.CmsProduct[]>(CMS_BEST_SELLER_ENDPOINTS.LIST, query),
  add: (productId: Id) => p.put<M.CmsProductDetail>(CMS_BEST_SELLER_ENDPOINTS.ITEM(productId)),
  remove: (productId: Id) => p.delete<M.CmsProductDetail>(CMS_BEST_SELLER_ENDPOINTS.ITEM(productId)),
};

export const inventoryAPI = {
  list: (query?: M.InventoryQuery) => p.get<M.InventoryRow[]>(CMS_INVENTORY_ENDPOINTS.LIST, query),
  /** The filtered list as an .xlsx stock sheet (blank new_available column to fill in). */
  exportSheet: (filters: M.InventoryFilters) => p.download(CMS_INVENTORY_ENDPOINTS.EXPORT, { ...filters }),
  /** Dry run of an edited stock sheet: what would change, and the row errors. */
  checkSheet: (file: File) => p.upload<M.StockSheetReport>(CMS_INVENTORY_ENDPOINTS.IMPORT_VALIDATE, fileForm(file)),
  /** Applies the sheet: every filled new_available becomes that size's available stock. */
  importSheet: (file: File) => p.upload<M.StockSheetResult>(CMS_INVENTORY_ENDPOINTS.IMPORT, fileForm(file)),
  history: (variantId: Id, query?: ListQuery) => p.get<M.StockMovement[]>(CMS_INVENTORY_ENDPOINTS.HISTORY(variantId), query),
  adjust: (variantId: Id, input: M.AdjustStockInput) => p.post<unknown>(CMS_INVENTORY_ENDPOINTS.ADJUST(variantId), input),
  setThreshold: (variantId: Id, threshold: number) =>
    p.patch<unknown>(CMS_INVENTORY_ENDPOINTS.THRESHOLD(variantId), { low_stock_threshold: threshold }),
};

export const cmsOrderAPI = {
  list: (query?: M.CmsOrderQuery) => p.get<M.OrderSummary[]>(CMS_ORDER_ENDPOINTS.LIST, query),
  getById: (id: Id) => p.get<M.CmsOrderDetail>(CMS_ORDER_ENDPOINTS.DETAIL(id)),
  updateStatus: (id: Id, status: M.OrderStatus, note?: string) =>
    p.patch<M.CmsOrderDetail>(CMS_ORDER_ENDPOINTS.STATUS(id), { status, note }),
  updateTracking: (id: Id, input: { courier_name?: string; tracking_number?: string; tracking_url?: string }) =>
    p.patch<M.CmsOrderDetail>(CMS_ORDER_ENDPOINTS.TRACKING(id), input),
};

export const customerAPI = {
  list: (query?: ListQuery & { search?: string }) => p.get<M.Customer[]>(CMS_CUSTOMER_ENDPOINTS.LIST, query),
  getById: (id: Id) => p.get<M.CustomerDetail>(CMS_CUSTOMER_ENDPOINTS.DETAIL(id)),
};

export const couponAPI = {
  ...crud<M.Coupon, M.Coupon, M.CouponInput, M.CatalogQuery>(CMS_COUPON_ENDPOINTS),
  assignUsers: (id: Id, userIds: Id[]) => p.put<M.Coupon>(CMS_COUPON_ENDPOINTS.USERS(id), { user_ids: userIds }),
};

export const cmsReviewAPI = {
  list: (query?: M.CmsReviewQuery) => p.get<M.CmsReview[]>(CMS_REVIEW_ENDPOINTS.LIST, query),
  moderate: (id: Id, isApproved: boolean) => p.patch<M.CmsReview>(CMS_REVIEW_ENDPOINTS.DETAIL(id), { is_approved: isApproved }),
  remove: (id: Id) => p.delete<null>(CMS_REVIEW_ENDPOINTS.DETAIL(id)),
};

export const bannerAPI = crud<M.Banner, M.Banner, M.BannerInput, M.ContentQuery>(CMS_BANNER_ENDPOINTS);
export const pageAPI = crud<M.Page, M.Page, M.PageInput, M.ContentQuery>(CMS_PAGE_ENDPOINTS);
export const faqAPI = crud<M.Faq, M.Faq, M.FaqInput, M.ContentQuery>(CMS_FAQ_ENDPOINTS);

export const siteSettingAPI = {
  list: () => p.get<M.SiteSettingRow[]>(CMS_SITE_SETTING_ENDPOINTS.LIST),
  save: (settings: { key: M.SiteSettingKey; value: string }[]) => p.put<M.SiteSettingRow[]>(CMS_SITE_SETTING_ENDPOINTS.LIST, { settings }),
};

export const pageBuilderAPI = {
  list: () => p.get<M.PageLayoutSummary[]>(CMS_PAGE_LAYOUT_ENDPOINTS.LIST),
  catalog: () => p.get<M.PageBuilderCatalog>(CMS_PAGE_LAYOUT_ENDPOINTS.CATALOG),
  get: (key: string) => p.get<M.PageLayoutDetail>(CMS_PAGE_LAYOUT_ENDPOINTS.DETAIL(key)),
  saveDraft: (key: string, content: M.PageContent) => p.put<M.PageLayoutDetail>(CMS_PAGE_LAYOUT_ENDPOINTS.DRAFT(key), { content }),
  // Fastify rejects an empty JSON body, so the body-less POSTs send {}.
  publish: (key: string, note?: string) => p.post<M.PageLayoutDetail>(CMS_PAGE_LAYOUT_ENDPOINTS.PUBLISH(key), note ? { note } : {}),
  discard: (key: string) => p.post<M.PageLayoutDetail>(CMS_PAGE_LAYOUT_ENDPOINTS.DISCARD(key), {}),
  versions: (key: string, query?: ListQuery) => p.get<M.PageLayoutVersionSummary[]>(CMS_PAGE_LAYOUT_ENDPOINTS.VERSIONS(key), query),
  version: (key: string, version: number) => p.get<M.PageLayoutVersion>(CMS_PAGE_LAYOUT_ENDPOINTS.VERSION(key, version)),
  restore: (key: string, version: number) => p.post<M.PageLayoutDetail>(CMS_PAGE_LAYOUT_ENDPOINTS.RESTORE(key, version), {}),
};

export const newsletterAPI = {
  list: (query?: ListQuery & { search?: string; is_active?: boolean }) =>
    p.get<M.NewsletterSubscriber[]>(CMS_NEWSLETTER_ENDPOINTS.LIST, query),
  remove: (id: Id) => p.delete<null>(CMS_NEWSLETTER_ENDPOINTS.DETAIL(id)),
};

export const inquiryAPI = {
  list: (query?: ListQuery & { search?: string; status?: M.InquiryStatus }) =>
    p.get<M.ContactInquiry[]>(CMS_INQUIRY_ENDPOINTS.LIST, query),
  getById: (id: Id) => p.get<M.ContactInquiry>(CMS_INQUIRY_ENDPOINTS.DETAIL(id)),
  update: (id: Id, input: { status?: M.InquiryStatus; admin_note?: string }) =>
    p.patch<M.ContactInquiry>(CMS_INQUIRY_ENDPOINTS.DETAIL(id), input),
};

export const bulkUploadAPI = {
  template: () => p.download(CMS_BULK_UPLOAD_ENDPOINTS.TEMPLATE),
  exportCatalog: () => p.download(CMS_BULK_UPLOAD_ENDPOINTS.EXPORT),
  validate: (file: File, mode: M.BulkImportMode) => p.upload<M.BulkValidationReport>(CMS_BULK_UPLOAD_ENDPOINTS.VALIDATE, bulkForm(file, mode)),
  import: (file: File, mode: M.BulkImportMode) => p.upload<M.BulkImportResult>(CMS_BULK_UPLOAD_ENDPOINTS.IMPORT, bulkForm(file, mode)),
};

export const uploadAPI = {
  /** Cloudinary signed-upload params; the browser then posts the file to `upload_url` itself. */
  sign: () => p.post<M.UploadSignature>(CMS_UPLOAD_ENDPOINTS.SIGN),
};

function fileForm(file: File) {
  const form = new FormData();
  form.append("file", file);
  return form;
}

/** The API reads `mode` from the form; it goes before the file so the server sees it first. */
function bulkForm(file: File, mode: M.BulkImportMode) {
  const form = new FormData();
  form.append("mode", mode);
  form.append("file", file, file.name);
  return form;
}

const apiService = {
  storefrontAuth: storefrontAuthAPI,
  account: accountAPI,
  catalog: catalogAPI,
  review: reviewAPI,
  cart: cartAPI,
  wishlist: wishlistAPI,
  checkout: checkoutAPI,
  order: orderAPI,
  notification: notificationAPI,
  content: contentAPI,
  engagement: engagementAPI,
  pageLayout: pageLayoutAPI,
  cmsAuth: cmsAuthAPI,
  dashboard: dashboardAPI,
  user: userAPI,
  role: roleAPI,
  permissionTask: permissionTaskAPI,
  cmsProduct: cmsProductAPI,
  cmsCategory: cmsCategoryAPI,
  cmsBrand: cmsBrandAPI,
  cmsCollection: cmsCollectionAPI,
  cmsBestSeller: cmsBestSellerAPI,
  inventory: inventoryAPI,
  cmsOrder: cmsOrderAPI,
  customer: customerAPI,
  coupon: couponAPI,
  cmsReview: cmsReviewAPI,
  banner: bannerAPI,
  page: pageAPI,
  faq: faqAPI,
  siteSetting: siteSettingAPI,
  pageBuilder: pageBuilderAPI,
  newsletter: newsletterAPI,
  inquiry: inquiryAPI,
  bulkUpload: bulkUploadAPI,
  upload: uploadAPI,
};

export default apiService;
