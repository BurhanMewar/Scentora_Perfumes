/**
 * Resource shapes returned by the Scentub API (snake_case, ids and money as strings).
 * Request bodies are the *Input types next to each resource.
 */
import type { Id, IsoDate, ListQuery, Money } from "./api";

// ================================================================== auth & access

export interface PermissionNode {
  permission_task_id: Id;
  name: string;
  code: string | null;
  path: string | null;
  parent_id: Id | null;
  is_menu: boolean;
  icon: string | null;
  display_order: number;
  can_view: boolean;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
  children: PermissionNode[];
}

export interface AuthUser {
  id: Id;
  name: string | null;
  email: string;
  email_verified_at: IsoDate | null;
  is_active: boolean;
  last_login_at: IsoDate | null;
  created_at: IsoDate;
  /** Staff profile fields (CMS /auth/me), when provided. */
  phone?: string | null;
  job_title?: string | null;
  about?: string | null;
}

export interface RoleSummary {
  id: Id;
  name: string;
  is_storefront: boolean;
  is_system_role: boolean;
}

/** Login, register and /me responses (tokens are kept server-side by the proxy). */
export interface AuthSession {
  user: AuthUser;
  role: RoleSummary | null;
  permissions: PermissionNode[];
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name?: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  email: string;
  otp: string;
  new_password: string;
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
}

// ================================================================== catalogue

export interface NamedRef {
  id: Id;
  name: string;
  slug: string;
}

export interface Category {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_public_id?: string | null;
  parent_category_id: Id | null;
  is_active?: boolean;
  display_order: number;
  product_count: number;
  children?: Category[];
  created_at?: IsoDate;
  updated_at?: IsoDate;
}

export interface Brand {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  logo_public_id?: string | null;
  website_url: string | null;
  is_active?: boolean;
  display_order: number;
  product_count: number;
  created_at?: IsoDate;
  updated_at?: IsoDate;
}

export interface Collection {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_public_id?: string | null;
  images: string[];
  count_label: string | null;
  is_active?: boolean;
  display_order: number;
  product_count: number;
  product_ids?: Id[];
  created_at?: IsoDate;
  updated_at?: IsoDate;
}

/** Storefront product card. */
export interface ProductCard {
  id: Id;
  name: string;
  slug: string;
  tag: string | null;
  notes: string[];
  is_best_seller: boolean;
  is_featured: boolean;
  created_at: IsoDate;
  brand: NamedRef | null;
  category: NamedRef | null;
  image_url: string | null;
  image_alt: string | null;
  price: Money | null;
  compare_at_price: Money | null;
  size_label: string | null;
  variant_count: number;
  in_stock: boolean;
}

export interface ProductVariant {
  id: Id;
  product_id: Id;
  sku: string;
  name: string;
  size_value: Money;
  size_unit: string;
  price: Money;
  compare_at_price: Money | null;
  display_order: number;
  in_stock?: boolean;
}

export interface ProductImage {
  id: Id;
  product_id: Id;
  image_url: string;
  alt_text: string | null;
  is_primary: boolean;
  display_order: number;
  cloudinary_public_id?: string;
}

export interface RatingSummary {
  average: number | null;
  count: number;
}

/** Storefront product page. */
export interface ProductDetail {
  id: Id;
  model_no: string;
  name: string;
  slug: string;
  description: string;
  detailed_description: string | null;
  product_detail_html: string | null;
  seo_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string[];
  tag: string | null;
  notes: string[];
  scent_options: string[];
  is_best_seller: boolean;
  is_featured: boolean;
  parent_product_id: Id | null;
  brand: NamedRef | null;
  category: NamedRef | null;
  collections: NamedRef[];
  images: ProductImage[];
  variants: ProductVariant[];
  rating: RatingSummary;
  created_at: IsoDate;
  updated_at: IsoDate;
}

export type ProductSort = "newest" | "price_asc" | "price_desc" | "name";

export interface ProductQuery extends ListQuery {
  category?: string;
  brand?: string;
  collection?: string;
  search?: string;
  tag?: string;
  best_seller?: boolean;
  featured?: boolean;
  sort?: ProductSort;
  /** Inclusive bounds on the card price (lowest active variant price). */
  min_price?: number;
  max_price?: number;
}

// ================================================================== reviews

export interface Review {
  id: Id;
  rating: number;
  title: string | null;
  comment: string;
  verified_purchase: boolean;
  created_at: IsoDate;
  author: string;
  images: string[];
}

export interface ReviewSummary extends RatingSummary {
  distribution: { rating: number; count: number }[];
}

export interface SaveReviewInput {
  rating: number;
  title?: string;
  comment: string;
  images?: { image_url: string; cloudinary_public_id: string }[];
}

// ================================================================== account

export interface Address {
  id: Id;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string | null;
  postal_code: string | null;
  country: string;
  is_default: boolean;
  created_at: IsoDate;
  updated_at: IsoDate;
}

export type AddressInput = Omit<Address, "id" | "created_at" | "updated_at" | "address_line2" | "state" | "postal_code" | "is_default" | "country"> & {
  address_line2?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  is_default?: boolean;
};

export interface Profile {
  id: Id;
  name: string | null;
  email: string;
  email_verified_at: IsoDate | null;
  created_at: IsoDate;
}

// ================================================================== cart & checkout

export interface CartLineInput {
  variant_id: Id;
  quantity: number;
}

export interface CartLine {
  variant_id: Id;
  product_id: Id;
  product_name: string;
  product_slug: string;
  variant_name: string;
  sku: string;
  image_url: string | null;
  quantity: number;
  unit_price: Money;
  line_total: Money;
  available: number;
  in_stock: boolean;
  purchasable: boolean;
}

export interface Cart {
  items: CartLine[];
  total_quantity: number;
  subtotal: Money;
}

export interface CouponResult {
  code: string;
  valid: boolean;
  discount_amount: Money;
  error: string | null;
}

export interface CheckoutQuote extends Cart {
  discount_amount: Money;
  shipping_fee: Money;
  total_amount: Money;
  coupon: CouponResult | null;
}

export interface ShippingAddressInput {
  full_name?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state?: string;
  postal_code?: string;
  country: string;
}

export interface QuoteInput {
  items?: CartLineInput[];
  coupon_code?: string;
}

export interface PlaceOrderInput extends QuoteInput {
  customer_name: string;
  email?: string;
  phone: string;
  address_id?: Id;
  shipping_address?: ShippingAddressInput;
}

export interface MyCoupon {
  id: Id;
  code: string;
  description: string | null;
  discount_type: "PERCENT" | "FIXED";
  discount_value: Money;
  max_discount_amount: Money | null;
  min_order_amount: Money;
  expires_at: IsoDate | null;
}

export interface WishlistState {
  items: ProductCard[];
  product_ids: Id[];
}

// ================================================================== orders

export type OrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "PROCESSING"
  | "DISPATCHED"
  | "SHIPPED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURN_REQUESTED"
  | "RETURNED"
  | "REFUNDED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface OrderItem {
  id: Id;
  product_id: Id;
  product_variant_id: Id;
  product_name: string;
  variant_name: string | null;
  sku: string | null;
  image_url: string | null;
  unit_price: Money;
  quantity: number;
  total_price: Money;
}

export interface OrderHistoryEntry {
  id?: Id;
  status: OrderStatus;
  note: string | null;
  created_at: IsoDate;
  changed_by_admin_id?: Id | null;
  changed_by?: string | null;
}

export interface OrderSummary {
  id: Id;
  /** CMS list only: statuses this order may move to next. */
  allowed_statuses?: OrderStatus[];
  order_number: string;
  customer_email: string;
  customer_name: string | null;
  customer_phone: string | null;
  shipping_address: ShippingAddressInput & { phone?: string };
  payment_method: string;
  subtotal: Money;
  discount_amount: Money;
  shipping_fee: Money;
  total_amount: Money;
  coupon_id: Id | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  dispatched_at: IsoDate | null;
  out_for_delivery_at: IsoDate | null;
  delivered_at: IsoDate | null;
  cancelled_at: IsoDate | null;
  created_at: IsoDate;
  updated_at: IsoDate;
  item_count?: number;
  preview_images?: string[];
}

export interface OrderDetail extends OrderSummary {
  coupon_code: string | null;
  items: OrderItem[];
  history: OrderHistoryEntry[];
  can_cancel: boolean;
  can_return: boolean;
}

// ================================================================== notifications & content

export interface Notification {
  id: Id;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  is_read: boolean;
  read_at: IsoDate | null;
  created_at: IsoDate;
}

export interface Banner {
  id: Id;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  mobile_image_url: string | null;
  link_url: string | null;
  button_text: string | null;
  display_order: number;
  cloudinary_public_id?: string;
  is_active?: boolean;
  starts_at?: IsoDate | null;
  expires_at?: IsoDate | null;
  created_at?: IsoDate;
  updated_at?: IsoDate;
}

export interface Faq {
  id: Id;
  question: string;
  answer: string;
  category: string | null;
  display_order: number;
  is_active?: boolean;
  created_at?: IsoDate;
  updated_at?: IsoDate;
}

export interface Page {
  id: Id;
  title: string;
  slug: string;
  content?: string;
  seo_title?: string | null;
  seo_description?: string | null;
  is_published?: boolean;
  published_at: IsoDate | null;
  created_at?: IsoDate;
  updated_at: IsoDate;
}

export type SiteSettingKey =
  | "promo_banner_text"
  | "facebook_url"
  | "x_url"
  | "youtube_url"
  | "instagram_url"
  | "contact_phone"
  | "contact_email"
  | "whatsapp_number"
  | "home2_promo_slides"
  | "shipping_fee"
  | "free_shipping_threshold";

export type SiteSettings = Partial<Record<SiteSettingKey, string>>;

export interface ContactInput {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

// ================================================================== cms: users, roles, tasks

export interface CmsUser {
  id: Id;
  name: string | null;
  email: string;
  is_active: boolean;
  email_verified_at: IsoDate | null;
  last_login_at: IsoDate | null;
  created_by: Id | null;
  updated_by: Id | null;
  created_at: IsoDate;
  updated_at: IsoDate;
  role?: RoleSummary | null;
}

export interface CreateUserInput {
  name?: string;
  email: string;
  password: string;
  role_id?: Id;
  is_active?: boolean;
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, "role_id">> & { role_id?: Id | null };

export interface UserQuery extends ListQuery {
  role_id?: Id;
  search?: string;
  is_active?: boolean;
}

export interface Role {
  id: Id;
  name: string;
  description: string | null;
  is_active: boolean;
  is_system_role: boolean;
  is_storefront: boolean;
  is_super_admin?: boolean;
  created_by: Id | null;
  updated_by: Id | null;
  created_at: IsoDate;
  updated_at: IsoDate;
}

export interface RoleInput {
  name: string;
  description?: string;
  is_storefront?: boolean;
  is_system_role?: boolean;
  is_active?: boolean;
}

export interface RoleQuery extends ListQuery {
  name?: string;
  is_storefront?: boolean;
}

/** One row of the role permission matrix (flat; parent_id builds the tree). */
export type RolePermission = Omit<PermissionNode, "children">;

export interface PermissionFlagsInput {
  permission_task_id: Id;
  can_view: boolean;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
}

export interface PermissionTask {
  id: Id;
  name: string;
  code: string | null;
  path: string | null;
  parent_id: Id | null;
  is_menu: boolean;
  icon: string | null;
  display_order: number;
  is_storefront: boolean;
  is_active: boolean;
  created_at?: IsoDate;
  updated_at?: IsoDate;
}

export interface PermissionTaskInput {
  name: string;
  code?: string;
  path?: string;
  parent_id?: Id | null;
  is_menu?: boolean;
  icon?: string;
  display_order?: number;
  is_storefront?: boolean;
  is_active?: boolean;
}

// ================================================================== cms: catalogue

export interface CategoryInput {
  name: string;
  slug?: string;
  description?: string;
  image_url?: string;
  image_public_id?: string;
  parent_category_id?: Id | null;
  is_active?: boolean;
  display_order?: number;
}

export interface BrandInput {
  name: string;
  slug?: string;
  description?: string;
  logo_url?: string;
  logo_public_id?: string;
  website_url?: string;
  is_active?: boolean;
  display_order?: number;
}

export interface CollectionInput {
  name: string;
  slug?: string;
  description?: string;
  image_url?: string;
  image_public_id?: string;
  images?: string[];
  count_label?: string;
  is_active?: boolean;
  display_order?: number;
}

export interface CatalogQuery extends ListQuery {
  search?: string;
  is_active?: boolean;
}

export interface CmsVariant extends ProductVariant {
  purchase_price: Money;
  is_active: boolean;
  stock: number;
  low_stock_threshold: number;
}

export interface VariantInput {
  id?: Id;
  sku: string;
  name: string;
  size_value: Money;
  size_unit: string;
  price: Money;
  compare_at_price?: Money;
  purchase_price?: Money;
  is_active?: boolean;
  display_order?: number;
  stock?: number;
  low_stock_threshold?: number;
}

export interface ImageInput {
  image_url: string;
  cloudinary_public_id: string;
  alt_text?: string;
  is_primary?: boolean;
  display_order?: number;
}

/** CMS product list row. */
export interface CmsProduct {
  id: Id;
  model_no: string;
  name: string;
  slug: string;
  description: string;
  brand_id: Id;
  category_id: Id;
  purchase_price: Money;
  tag: string | null;
  notes: string[];
  scent_options: string[];
  is_best_seller: boolean;
  is_featured: boolean;
  is_active: boolean;
  parent_product_id: Id | null;
  created_at: IsoDate;
  updated_at: IsoDate;
  brand_name?: string | null;
  category_name?: string | null;
  image_url?: string | null;
  variant_count?: number;
  min_price?: Money | null;
  max_price?: Money | null;
  total_stock?: number;
}

export interface CmsProductDetail extends CmsProduct {
  detailed_description: string | null;
  product_detail_html: string | null;
  seo_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string[];
  google_shopping_description: string | null;
  brand: NamedRef | null;
  category: NamedRef | null;
  collection_ids: Id[];
  variants: CmsVariant[];
  images: ProductImage[];
}

export interface ProductInput {
  model_no: string;
  name: string;
  slug?: string;
  description: string;
  detailed_description?: string;
  product_detail_html?: string;
  seo_url?: string;
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string[];
  google_shopping_description?: string;
  brand_id: Id;
  category_id: Id;
  purchase_price?: Money;
  tag?: string;
  notes?: string[];
  scent_options?: string[];
  is_best_seller?: boolean;
  is_featured?: boolean;
  is_active?: boolean;
  parent_product_id?: Id | null;
  collection_ids?: Id[];
  variants?: VariantInput[];
  images?: ImageInput[];
}

export interface CmsProductQuery extends CatalogQuery {
  brand_id?: Id;
  category_id?: Id;
  collection_id?: Id;
  is_best_seller?: boolean;
  is_featured?: boolean;
}

export interface InventoryRow {
  variant_id: Id;
  product: { id: Id; name: string; model_no: string; is_active: boolean } | null;
  sku: string;
  variant_name: string;
  price: Money;
  quantity: number;
  reserved_quantity: number;
  available: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  /** Available ≤ 0. */
  is_out_of_stock?: boolean;
  updated_at: IsoDate | null;
}

/** Stock bands: out = available ≤ 0, low = up to the alert level, in = above it. */
export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";
export interface InventoryFilters {
  search?: string;
  low_stock?: boolean;
  stock_status?: StockStatus;
}
export type InventoryQuery = ListQuery & InventoryFilters;

/** One change found in an uploaded stock sheet. */
export interface StockSheetChange {
  row: number;
  sku: string;
  product: string;
  size: string;
  available: number;
  new_available: number;
  change: number;
}
export interface StockSheetReport {
  rows: number;
  changes: number;
  unchanged: number;
  blank: number;
  preview: StockSheetChange[];
  errors: { row: number; sku: string | null; message: string }[];
  total_errors: number;
  valid: boolean;
}
export interface StockSheetResult {
  rows: number;
  updated: number;
  unchanged: number;
  blank: number;
}

export interface StockMovement {
  id: Id;
  product_variant_id: Id;
  type: string;
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  reference_type: string | null;
  reference_id: Id | null;
  note: string | null;
  created_by: string | null;
  created_at: IsoDate;
}

export interface AdjustStockInput {
  change: number;
  type: "RESTOCK" | "ADJUSTMENT";
  note: string;
}

// ================================================================== cms: sales

export interface CmsOrderDetail extends OrderSummary {
  user_id: Id | null;
  billing_address: unknown;
  cod_amount_due: Money | null;
  cod_collected_at: IsoDate | null;
  coupon: { id: Id; code: string } | null;
  items: OrderItem[];
  payments: { id: Id; provider: string; status: PaymentStatus; amount: Money; currency: string; created_at: IsoDate }[];
  history: OrderHistoryEntry[];
  allowed_statuses: OrderStatus[];
}

export interface CmsOrderQuery extends ListQuery {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  search?: string;
  from?: string;
  to?: string;
}

export interface Customer {
  id: Id;
  name: string | null;
  email: string;
  is_active: boolean;
  email_verified_at: IsoDate | null;
  last_login_at: IsoDate | null;
  created_at: IsoDate;
  order_count: number;
  total_spent: Money;
  last_order_at: IsoDate | null;
}

export interface CustomerDetail extends Customer {
  addresses: Address[];
  recent_orders: { id: Id; order_number: string; status: OrderStatus; payment_status: PaymentStatus; total_amount: Money; created_at: IsoDate }[];
  wishlist_count: number;
  cart_quantity: number;
}

export interface Coupon {
  id: Id;
  code: string;
  description: string | null;
  discount_type: "PERCENT" | "FIXED";
  discount_value: Money;
  max_discount_amount: Money | null;
  min_order_amount: Money;
  starts_at: IsoDate | null;
  expires_at: IsoDate | null;
  max_redemptions: number | null;
  redemption_count: number;
  is_active: boolean;
  created_at: IsoDate;
  updated_at: IsoDate;
  assigned_users?: number;
  is_private?: boolean;
  product_ids?: Id[];
  category_ids?: Id[];
  assignments?: { user_id: Id; is_active: boolean; used_at: IsoDate | null; used_order_id: Id | null; user: { id: Id; name: string | null; email: string } | null }[];
}

export interface CouponInput {
  code: string;
  description?: string;
  discount_type: "PERCENT" | "FIXED";
  discount_value: Money;
  max_discount_amount?: Money | null;
  min_order_amount?: Money;
  starts_at?: IsoDate | null;
  expires_at?: IsoDate | null;
  max_redemptions?: number | null;
  is_active?: boolean;
  product_ids?: Id[];
  category_ids?: Id[];
}

export interface CmsReview {
  id: Id;
  product_id: Id;
  user_id: Id;
  rating: number;
  title: string | null;
  comment: string;
  verified_purchase: boolean;
  is_approved: boolean;
  created_at: IsoDate;
  updated_at: IsoDate;
  product: NamedRef | null;
  author: { id: Id; name: string | null; email: string } | null;
  images: string[];
}

export interface CmsReviewQuery extends ListQuery {
  product_id?: Id;
  is_approved?: boolean;
  rating?: number;
}

export interface Dashboard {
  period_days: number;
  revenue: Money;
  revenue_change_pct: number | null;
  orders: number;
  orders_change_pct: number | null;
  average_order_value: Money;
  new_customers: number;
  awaiting_action: number;
  return_requests: number;
  new_inquiries: number;
  pending_reviews: number;
  active_products: number;
  inactive_products: number;
  low_stock: { variant_id: Id; product_name: string | null; variant_name: string; sku: string; available: number }[];
  top_products: { product_id: Id; product_name: string; units: number; revenue: Money }[];
  recent_orders: { id: Id; order_number: string; customer_name: string | null; customer_email: string; total_amount: Money; status: OrderStatus; created_at: IsoDate }[];
  /** Per-day series for the period (oldest first), when the API provides it. */
  daily?: DashboardDay[];
  // ---- extended dashboard (GET /cms/dashboard?days=7|30|90); every field optional until the API provides it
  period?: { days: number; from?: string; to?: string; previous_from?: string; previous_to?: string };
  sales?: { total: Money; previous_total?: Money; change_pct?: number | null; orders?: number; orders_change_pct?: number | null; avg_order_value?: Money; items_sold?: number };
  trend?: { date: string; previous_date?: string; total: Money; previous_total?: Money; orders?: number; previous_orders?: number }[];
  fulfilment?: Partial<Record<OrderStatus, number>>;
  shipments?: DashboardShipment[];
  top_areas?: { name: string; orders: number; total?: Money; share_pct: number }[];
  inventory?: { in_stock: number; low_stock: number; out_of_stock: number; total_variants?: number; total_units?: number };
  payment_methods?: { method: string; label?: string; orders: number; total?: Money; share_pct?: number }[];
  kpis?: {
    products?: number;
    products_change_pct?: number | null;
    customers?: number;
    customers_change_pct?: number | null;
    returning_customers_pct?: number | null;
    returning_customers_change_pct?: number | null;
    avg_delivery_days?: number | null;
    avg_delivery_days_change_pct?: number | null;
  };
  alerts?: { pending_orders?: number; low_stock?: number; pending_reviews?: number; new_inquiries?: number };
}

export interface DashboardShipment {
  id: Id;
  order_number: string;
  status: OrderStatus;
  customer_name?: string | null;
  city?: string | null;
  area?: string | null;
  courier?: string | null;
  /** Older name for `courier`. */
  courier_name?: string | null;
  dispatched_at?: IsoDate | null;
  out_for_delivery_at?: IsoDate | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  updated_at?: IsoDate;
  shipped_at?: IsoDate | null;
  total_amount?: Money;
}

/** Recent-order row as the extended dashboard returns it (extra fields optional). */
export interface DashboardRecentOrder {
  id: Id;
  order_number: string;
  customer_name: string | null;
  customer_email: string;
  total_amount: Money;
  status: OrderStatus;
  created_at: IsoDate;
  payment_status?: PaymentStatus;
  items_count?: number;
  /** Older name for `items_count`. */
  item_count?: number;
  total?: Money;
}

/** GET /cms/search?q= — each group already filtered by the staff member's permissions. */
export interface CmsSearchResults {
  /** Each group is omitted when the staff member can't view it. */
  orders?: { id: Id; order_number: string; customer_name?: string | null; customer_email?: string | null; status?: OrderStatus; payment_status?: PaymentStatus; total?: Money; total_amount?: Money; created_at?: IsoDate }[];
  products?: { id: Id; name: string; slug?: string; model_no?: string | null; is_active?: boolean; matched_sku?: string | null; image_url?: string | null; price?: Money | null }[];
  customers?: { id: Id; name: string | null; email: string; is_active?: boolean; created_at?: IsoDate }[];
}

/** Staff member's own profile (GET/PATCH /cms/auth/me); email and role are read-only. */
export interface StaffProfileInput {
  name?: string;
  phone?: string | null;
  job_title?: string | null;
  about?: string | null;
}

export interface DashboardDay {
  date: string;
  revenue: Money;
  orders: number;
}

// ================================================================== cms: content & engagement

export type BannerInput = Omit<Banner, "id" | "created_at" | "updated_at" | "title" | "subtitle" | "mobile_image_url" | "link_url" | "button_text" | "display_order"> & {
  title?: string;
  subtitle?: string;
  mobile_image_url?: string;
  link_url?: string;
  button_text?: string;
  display_order?: number;
};

export interface PageInput {
  title: string;
  slug?: string;
  content: string;
  seo_title?: string;
  seo_description?: string;
  is_published?: boolean;
}

export interface FaqInput {
  question: string;
  answer: string;
  category?: string;
  display_order?: number;
  is_active?: boolean;
}

export interface SiteSettingRow {
  key: SiteSettingKey;
  value: string | null;
  updated_at: IsoDate | null;
}

export interface ContentQuery extends ListQuery {
  is_active?: boolean;
  is_published?: boolean;
  search?: string;
}

export interface NewsletterSubscriber {
  id: Id;
  email: string;
  is_active: boolean;
  subscribed_at: IsoDate;
  unsubscribed_at: IsoDate | null;
}

export type InquiryStatus = "NEW" | "IN_PROGRESS" | "RESOLVED" | "SPAM";

export interface ContactInquiry {
  id: Id;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  admin_note: string | null;
  created_at: IsoDate;
  updated_at: IsoDate;
}

// ================================================================== page builder

/** Field kinds of the page-builder catalog (GET /cms/page-layouts/catalog). */
export type PageFieldKind =
  | "text"
  | "textarea"
  | "richtext"
  | "image"
  | "url"
  | "link"
  | "link_list"
  | "select"
  | "number"
  | "boolean"
  | "product_source"
  | "color"
  | "list";

export interface PageFieldDefinition {
  key: string;
  label: string;
  kind: PageFieldKind;
  required?: boolean;
  max_length?: number;
  max_items?: number;
  /** list / link_list: fewest items (the editor won't remove the last ones). */
  min_items?: number;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
  item_fields?: PageFieldDefinition[];
  help?: string;
}

export interface PageLink {
  label: string;
  href: string;
}

export type PageProductSourceType = "best_sellers" | "featured" | "newest" | "category" | "brand" | "collection" | "related";

export interface PageProductSource {
  source: PageProductSourceType;
  slug?: string | null;
  limit: number;
}

export type PageSettingValue =
  | string
  | number
  | boolean
  | null
  | PageLink
  | PageLink[]
  | PageProductSource
  | PageSettings[];
export type PageSettings = { [key: string]: PageSettingValue };

export interface PageSection {
  id: string;
  type: string;
  enabled: boolean;
  settings: PageSettings;
}

/** Stored in page_layouts.draft / published and in each version. */
export interface PageContent {
  sections: PageSection[];
  texts: Record<string, string>;
}

export interface PageSectionType {
  type: string;
  label: string;
  description: string;
  fields: PageFieldDefinition[];
  defaults: PageSettings;
}

export interface PageAllowedSection {
  type: string;
  fixed?: boolean;
  max_instances?: number;
}

export interface PageTextKey {
  label: string;
  default: string;
  max_length?: number;
  help?: string;
}

export interface PageDefinition {
  key: string;
  name: string;
  description: string;
  route: string;
  allowed_sections: PageAllowedSection[];
  text_keys: Record<string, PageTextKey>;
  default_content: PageContent;
}

export interface PageBuilderCatalog {
  field_kinds: PageFieldKind[];
  product_sources: { value: PageProductSourceType; needs_slug: boolean; pages: string[] | null }[];
  limits: {
    MAX_SECTIONS_PER_PAGE: number;
    LINK_LABEL_MAX_LENGTH: number;
    LINK_LIST_MAX_ITEMS: number;
    LIST_MAX_ITEMS: number;
    TEXT_VALUE_MAX_LENGTH: number;
    PRODUCT_LIMIT_MIN: number;
    PRODUCT_LIMIT_MAX: number;
    VERSION_NOTE_MAX_LENGTH: number;
    STRING_MAX_LENGTH: Partial<Record<PageFieldKind, number>>;
  };
  sections: PageSectionType[];
  pages: PageDefinition[];
}

/** GET /cms/page-layouts row. */
export interface PageLayoutSummary {
  key: string;
  name: string;
  description: string | null;
  section_count: number;
  published_at: IsoDate | null;
  published_by_name: string | null;
  has_unpublished_changes: boolean;
  draft_updated_at: IsoDate | null;
}

/** GET /cms/page-layouts/:key (and the result of save / publish / discard / restore). */
export interface PageLayoutDetail {
  key: string;
  name: string;
  description: string | null;
  draft: PageContent;
  published: PageContent | null;
  published_at: IsoDate | null;
  published_by_name: string | null;
  draft_updated_at: IsoDate | null;
  draft_updated_by_name: string | null;
  has_unpublished_changes: boolean;
}

export interface PageLayoutVersionSummary {
  version: number;
  note: string | null;
  published_at: IsoDate;
  published_by_name: string | null;
}

export interface PageLayoutVersion extends PageLayoutVersionSummary {
  key: string;
  content: PageContent;
}

/** GET /storefront/page-layouts/:key. */
export interface PublishedPageLayout {
  key: string;
  content: PageContent;
  published_at: IsoDate | null;
}

/** GET /storefront/page-layouts?keys=… */
export type PublishedPageLayouts = Record<string, { content: PageContent; published_at: IsoDate | null }>;

// ------------------------------------------------------------------ cms bulk upload

/** POST /cms/uploads/sign: params for one signed browser upload straight to Cloudinary (the secret stays on the API). */
export interface UploadSignature {
  cloud_name: string;
  api_key: string;
  /** Unix seconds; Cloudinary rejects signatures older than an hour. */
  timestamp: number;
  folder: string;
  /** Comma-separated, e.g. "jpg,jpeg,png,webp,avif". Signed: send it back unchanged. */
  allowed_formats: string;
  signature: string;
  upload_url: string;
  /** Largest file Cloudinary should receive (10 MB). */
  max_file_bytes: number;
}

/** The parts of Cloudinary's upload response the admin keeps. */
export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width?: number;
  height?: number;
  bytes?: number;
  format?: string;
}

export type BulkImportMode = "upsert" | "create_only";
export type BulkSheetKey = "categories" | "brands" | "collections" | "products" | "variants";
export type BulkRowAction = "create" | "update" | "skip" | "error";

export interface BulkUploadError {
  sheet: string;
  row: number | null;
  column: string | null;
  message: string;
}

export interface BulkSheetReport {
  title: string;
  columns: string[];
  rows: number;
  create: number;
  update: number;
  skip: number;
  errors: number;
  preview: { row: number; action: BulkRowAction; values: Record<string, string> }[];
}

export interface BulkValidationReport {
  mode: BulkImportMode;
  valid: boolean;
  sheets: Record<BulkSheetKey, BulkSheetReport>;
  errors: BulkUploadError[];
  total_errors: number;
  warnings: string[];
}

export interface BulkSheetImportResult {
  create: number;
  update: number;
  skip: number;
  created_ids: Id[];
  updated_ids: Id[];
}

export interface BulkImportResult {
  mode: BulkImportMode;
  imported_by: Id;
  sheets: Record<BulkSheetKey, BulkSheetImportResult>;
  stock_movements: number;
  /** External image URLs copied into Cloudinary; failed ones were left out of their rows. */
  images?: { copied: number; failed: { sheet: BulkSheetKey; row: number; url: string; error: string }[] };
}
