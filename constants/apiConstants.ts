/**
 * Every Scentub NestJS endpoint, grouped like the API sections.
 * Paths are relative to the API base URL (SCENTORA_API_URL, server-side only);
 * the browser never calls the API directly, it goes through /api/proxy.
 */

/** Same-origin route that attaches the session token and forwards to the API. */
export const PROXY_ROUTE = "/api/proxy";

export const API_SECTIONS = { STOREFRONT: "/storefront", CMS: "/cms" } as const;

const SF = API_SECTIONS.STOREFRONT;
const CMS = API_SECTIONS.CMS;

// ------------------------------------------------------------------ storefront

export const SF_AUTH_ENDPOINTS = {
  REGISTER: `${SF}/auth/register`,
  LOGIN: `${SF}/auth/login`,
  REFRESH: `${SF}/auth/refresh`,
  LOGOUT: `${SF}/auth/logout`,
  ME: `${SF}/auth/me`,
  FORGOT_PASSWORD: `${SF}/auth/forgot-password`,
  RESET_PASSWORD: `${SF}/auth/reset-password`,
  CHANGE_PASSWORD: `${SF}/auth/change-password`,
} as const;

export const SF_ACCOUNT_ENDPOINTS = {
  PROFILE: `${SF}/account`,
  ADDRESSES: `${SF}/account/addresses`,
  ADDRESS: (id: string) => `${SF}/account/addresses/${id}`,
} as const;

export const SF_CATALOG_ENDPOINTS = {
  PRODUCTS: `${SF}/products`,
  PRODUCT: (idOrSlug: string) => `${SF}/products/${encodeURIComponent(idOrSlug)}`,
  CATEGORIES: `${SF}/categories`,
  CATEGORY: (slug: string) => `${SF}/categories/${encodeURIComponent(slug)}`,
  BRANDS: `${SF}/brands`,
  BRAND: (slug: string) => `${SF}/brands/${encodeURIComponent(slug)}`,
  COLLECTIONS: `${SF}/collections`,
  COLLECTION: (slug: string) => `${SF}/collections/${encodeURIComponent(slug)}`,
  BEST_SELLERS: `${SF}/best-sellers`,
} as const;

export const SF_REVIEW_ENDPOINTS = {
  LIST: (productId: string) => `${SF}/products/${productId}/reviews`,
  SUMMARY: (productId: string) => `${SF}/products/${productId}/reviews/summary`,
  MINE: (productId: string) => `${SF}/products/${productId}/reviews/mine`,
} as const;

export const SF_CART_ENDPOINTS = {
  CART: `${SF}/cart`,
  QUOTE: `${SF}/cart/quote`,
  ITEMS: `${SF}/cart/items`,
  ITEM: (variantId: string) => `${SF}/cart/items/${variantId}`,
  MERGE: `${SF}/cart/merge`,
} as const;

export const SF_WISHLIST_ENDPOINTS = {
  WISHLIST: `${SF}/wishlist`,
  MERGE: `${SF}/wishlist/merge`,
  ITEM: (productId: string) => `${SF}/wishlist/${productId}`,
} as const;

export const SF_CHECKOUT_ENDPOINTS = {
  QUOTE: `${SF}/checkout/quote`,
  PLACE_ORDER: `${SF}/checkout`,
  MY_COUPONS: `${SF}/coupons`,
} as const;

export const SF_ORDER_ENDPOINTS = {
  LIST: `${SF}/orders`,
  TRACK: `${SF}/orders/track`,
  DETAIL: (id: string) => `${SF}/orders/${id}`,
  CANCEL: (id: string) => `${SF}/orders/${id}/cancel`,
  RETURN: (id: string) => `${SF}/orders/${id}/return`,
} as const;

export const SF_NOTIFICATION_ENDPOINTS = {
  LIST: `${SF}/notifications`,
  UNREAD_COUNT: `${SF}/notifications/unread-count`,
  READ_ALL: `${SF}/notifications/read-all`,
  READ: (id: string) => `${SF}/notifications/${id}/read`,
} as const;

export const SF_CONTENT_ENDPOINTS = {
  BANNERS: `${SF}/banners`,
  FAQS: `${SF}/faqs`,
  PAGE: (slug: string) => `${SF}/pages/${encodeURIComponent(slug)}`,
  SITE_SETTINGS: `${SF}/site-settings`,
} as const;

export const SF_PAGE_LAYOUT_ENDPOINTS = {
  /** ?keys=global,home (at most 10). */
  LIST: `${SF}/page-layouts`,
  DETAIL: (key: string) => `${SF}/page-layouts/${encodeURIComponent(key)}`,
} as const;

export const SF_ENGAGEMENT_ENDPOINTS = {
  NEWSLETTER: `${SF}/newsletter`,
  UNSUBSCRIBE: `${SF}/newsletter/unsubscribe`,
  CONTACT: `${SF}/contact`,
} as const;

// ------------------------------------------------------------------ cms

export const CMS_AUTH_ENDPOINTS = {
  LOGIN: `${CMS}/auth/login`,
  REFRESH: `${CMS}/auth/refresh`,
  LOGOUT: `${CMS}/auth/logout`,
  ME: `${CMS}/auth/me`,
  CHANGE_PASSWORD: `${CMS}/auth/change-password`,
} as const;

/** Standard REST resource: list/create on the base path, get/update/delete on /:id. */
const resource = (base: string) => ({
  LIST: base,
  DETAIL: (id: string) => `${base}/${id}`,
});

export const CMS_DASHBOARD_ENDPOINTS = { SUMMARY: `${CMS}/dashboard` } as const;
export const CMS_SEARCH_ENDPOINTS = { SEARCH: `${CMS}/search` } as const;

export const CMS_USER_ENDPOINTS = {
  ...resource(`${CMS}/users`),
  FORCE_LOGOUT: (id: string) => `${CMS}/users/${id}/force-logout`,
  FORCE_LOGOUT_ALL: `${CMS}/users/force-logout-all`,
  ROLE: (id: string) => `${CMS}/users/${id}/role`,
} as const;

export const CMS_ROLE_ENDPOINTS = {
  ...resource(`${CMS}/roles`),
  LOOKUP: `${CMS}/roles/lookup`,
  PERMISSIONS: (id: string) => `${CMS}/roles/${id}/permissions`,
} as const;

export const CMS_PERMISSION_TASK_ENDPOINTS = {
  ...resource(`${CMS}/permission-tasks`),
  PARENTS: `${CMS}/permission-tasks/parents`,
} as const;

export const CMS_PRODUCT_ENDPOINTS = {
  ...resource(`${CMS}/products`),
  VARIANTS: (id: string) => `${CMS}/products/${id}/variants`,
  IMAGES: (id: string) => `${CMS}/products/${id}/images`,
} as const;

export const CMS_CATEGORY_ENDPOINTS = { ...resource(`${CMS}/categories`), LOOKUP: `${CMS}/categories/lookup` } as const;
export const CMS_BRAND_ENDPOINTS = { ...resource(`${CMS}/brands`), LOOKUP: `${CMS}/brands/lookup` } as const;
export const CMS_COLLECTION_ENDPOINTS = {
  ...resource(`${CMS}/collections`),
  LOOKUP: `${CMS}/collections/lookup`,
  PRODUCTS: (id: string) => `${CMS}/collections/${id}/products`,
} as const;

export const CMS_BEST_SELLER_ENDPOINTS = {
  LIST: `${CMS}/best-sellers`,
  ITEM: (productId: string) => `${CMS}/best-sellers/${productId}`,
} as const;

export const CMS_INVENTORY_ENDPOINTS = {
  LIST: `${CMS}/inventory`,
  HISTORY: (variantId: string) => `${CMS}/inventory/${variantId}/history`,
  ADJUST: (variantId: string) => `${CMS}/inventory/${variantId}/adjust`,
  THRESHOLD: (variantId: string) => `${CMS}/inventory/${variantId}/threshold`,
  /** Stock sheet: export the filtered list (.xlsx), then validate / import the edited file (multipart). */
  EXPORT: `${CMS}/inventory/export`,
  IMPORT_VALIDATE: `${CMS}/inventory/import/validate`,
  IMPORT: `${CMS}/inventory/import`,
} as const;

export const CMS_ORDER_ENDPOINTS = {
  ...resource(`${CMS}/orders`),
  STATUS: (id: string) => `${CMS}/orders/${id}/status`,
  TRACKING: (id: string) => `${CMS}/orders/${id}/tracking`,
} as const;

export const CMS_CUSTOMER_ENDPOINTS = resource(`${CMS}/customers`);

export const CMS_COUPON_ENDPOINTS = {
  ...resource(`${CMS}/coupons`),
  USERS: (id: string) => `${CMS}/coupons/${id}/users`,
} as const;

export const CMS_REVIEW_ENDPOINTS = resource(`${CMS}/reviews`);
export const CMS_BANNER_ENDPOINTS = resource(`${CMS}/banners`);
export const CMS_PAGE_ENDPOINTS = resource(`${CMS}/pages`);
export const CMS_FAQ_ENDPOINTS = resource(`${CMS}/faqs`);
export const CMS_SITE_SETTING_ENDPOINTS = { LIST: `${CMS}/site-settings` } as const;
/** In-memory API cache (SITE_SETTINGS view / update). The proxy also expires the web server's own cached data on CLEAR. */
export const CMS_CACHE_ENDPOINTS = { STATS: `${CMS}/cache/stats`, CLEAR: `${CMS}/cache/clear` } as const;
export const CMS_PAGE_LAYOUT_ENDPOINTS = {
  LIST: `${CMS}/page-layouts`,
  CATALOG: `${CMS}/page-layouts/catalog`,
  DETAIL: (key: string) => `${CMS}/page-layouts/${encodeURIComponent(key)}`,
  DRAFT: (key: string) => `${CMS}/page-layouts/${encodeURIComponent(key)}/draft`,
  PUBLISH: (key: string) => `${CMS}/page-layouts/${encodeURIComponent(key)}/publish`,
  DISCARD: (key: string) => `${CMS}/page-layouts/${encodeURIComponent(key)}/discard`,
  VERSIONS: (key: string) => `${CMS}/page-layouts/${encodeURIComponent(key)}/versions`,
  VERSION: (key: string, version: number) => `${CMS}/page-layouts/${encodeURIComponent(key)}/versions/${version}`,
  RESTORE: (key: string, version: number) => `${CMS}/page-layouts/${encodeURIComponent(key)}/versions/${version}/restore`,
} as const;
export const CMS_BULK_UPLOAD_ENDPOINTS = {
  TEMPLATE: `${CMS}/bulk-upload/template`,
  EXPORT: `${CMS}/bulk-upload/export`,
  VALIDATE: `${CMS}/bulk-upload/validate`,
  IMPORT: `${CMS}/bulk-upload/import`,
} as const;
/** Signed direct-to-Cloudinary image uploads (503 while UPLOADS_ENABLED=false on the API). */
export const CMS_UPLOAD_ENDPOINTS = { SIGN: `${CMS}/uploads/sign` } as const;
/** Image files the admin uploader accepts (checked in the browser before uploading). */
export const IMAGE_UPLOAD_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp", "image/avif"];
/** Largest image the admin uploader sends (the API's max_file_bytes; the signed value is checked again after signing). */
export const IMAGE_UPLOAD_MAX_MB = 10;
export const CMS_NEWSLETTER_ENDPOINTS = resource(`${CMS}/newsletter-subscribers`);
export const CMS_INQUIRY_ENDPOINTS = resource(`${CMS}/contact-inquiries`);
/** Languages & Translations (permission task TRANSLATIONS). */
export const CMS_I18N_ENDPOINTS = {
  LANGUAGES: `${CMS}/languages`,
  LANGUAGE: (id: string) => `${CMS}/languages/${id}`,
  NAMESPACES: `${CMS}/translations/namespaces`,
  TRANSLATIONS: `${CMS}/translations`,
  IMPORT: `${CMS}/translations/import`,
  EXPORT: `${CMS}/translations/export`,
} as const;

/**
 * Responses from these endpoints carry tokens. The proxy stores them in httpOnly cookies
 * and strips them before the response reaches the browser.
 */
export const TOKEN_ISSUING_ENDPOINTS: readonly string[] = [SF_AUTH_ENDPOINTS.LOGIN, SF_AUTH_ENDPOINTS.REGISTER, CMS_AUTH_ENDPOINTS.LOGIN];
export const LOGOUT_ENDPOINTS: readonly string[] = [SF_AUTH_ENDPOINTS.LOGOUT, CMS_AUTH_ENDPOINTS.LOGOUT];
export const REFRESH_ENDPOINTS = { storefront: SF_AUTH_ENDPOINTS.REFRESH, cms: CMS_AUTH_ENDPOINTS.REFRESH } as const;

/** Workbook size accepted by the API (BULK_UPLOAD_MAX_FILE_MB on the server); shown in the UI and enforced by the proxy. */
export const BULK_UPLOAD_MAX_FILE_MB = 10;
/** multipart/form-data bodies the proxy streams through (only these paths). */
export const PROXY_UPLOAD_ENDPOINTS: readonly string[] = [
  CMS_BULK_UPLOAD_ENDPOINTS.VALIDATE,
  CMS_BULK_UPLOAD_ENDPOINTS.IMPORT,
  CMS_INVENTORY_ENDPOINTS.IMPORT_VALIDATE,
  CMS_INVENTORY_ENDPOINTS.IMPORT,
];
/** Largest multipart body the proxy forwards: the file limit plus room for the form fields and boundaries. */
export const PROXY_UPLOAD_MAX_BYTES = (BULK_UPLOAD_MAX_FILE_MB + 1) * 1024 * 1024;
/** File downloads (GET /api/proxy?path=…) the proxy passes through with content-type / content-disposition. */
export const PROXY_DOWNLOAD_ENDPOINTS: readonly string[] = [CMS_BULK_UPLOAD_ENDPOINTS.TEMPLATE, CMS_BULK_UPLOAD_ENDPOINTS.EXPORT, CMS_INVENTORY_ENDPOINTS.EXPORT];
