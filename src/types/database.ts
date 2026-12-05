/**
 * Verified TypeScript types matching the live AAA Mart Supabase PostgreSQL schema.
 * Inspected directly against Supabase PostgREST endpoints (read-only).
 */

export interface ProductPack {
  label: string;
  price: number;
  mrp: number;
}

export interface Product {
  id: string;
  name: string;
  name_te: string | null;
  brand: string | null;
  category_id: string | null;
  category_name: string | null;
  subcategory: string | null;
  subcategory_id: string | null;
  badge: string | null;
  description: string | null;
  shelf_life: string | null;
  storage: string | null;
  source: string | null;
  is_bestseller: boolean | null;
  is_organic: boolean | null;
  packs: ProductPack[] | null;
  created_at: string;
  image_url: string | null;
  shop_type_id: string | null;
  hsn_code: string | null;
  fssai_license: string | null;
  is_veg: boolean | null;
  storage_type: string | null;
  is_active: boolean | null;
  unit: string | null;
  pack_size: string | null;
  price: number;
  mrp: number | null;
  discount_percentage: number | null;
  in_stock: boolean | null;
  stock_count: number | null;
  delivery_time_mins: number | null;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string | null;
  unit_label: string;
  mrp: number | null;
  selling_price: number;
  gst_percent: number | null;
  barcode: string | null;
  stock_qty: number | null;
  image_url: string | null;
  is_default: boolean | null;
  is_available: boolean | null;
  created_at: string;
}

export interface CategorySubcategorySummary {
  id: string;
  name: string;
  name_te: string | null;
  image_url: string | null;
}

export interface Category {
  id: string;
  name: string;
  name_te: string | null;
  section: string | null;
  icon: string | null;
  sort_order: number | null;
  display_order: number | null;
  slug: string | null;
  image_url: string | null;
  icon_url: string | null;
  bg_color: string | null;
  subcategories: CategorySubcategorySummary[] | null;
  is_gated: boolean | null;
  is_active: boolean | null;
  created_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  name_te: string | null;
  slug: string | null;
  display_order: number | null;
  icon_url: string | null;
  is_active: boolean | null;
  created_at: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  tag_text: string | null;
  cta_text: string | null;
  target_category_id: string | null;
  image_url: string | null;
  bg_gradient: string | null;
  display_order: number | null;
  is_active: boolean | null;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  min_order_value: number | null;
  max_discount: number | null;
  expiry_date: string | null;
  usage_limit: number | null;
  usage_count: number | null;
  is_active: boolean | null;
  created_at: string;
}

export interface OrderItemSnapshot {
  product_id: string;
  product_name: string;
  pack_label: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

/**
 * Canonical order status values shared with the Rider App contract.
 * Note: Existing DB rows may also use Title Case (`status`) or `packed` / `out for delivery` in `order_status`.
 */
export type CanonicalOrderStatus =
  | "placed"
  | "confirmed"
  | "packing"
  | "out_for_delivery"
  | "delivered";

export interface Order {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  delivery_address: string | null;
  landmark: string | null;
  delivery_pin: string | null;
  items: OrderItemSnapshot[] | null;
  item_total: number | null;
  delivery_fee: number | null;
  handling_fee: number | null;
  discount: number | null;
  coupon_code: string | null;
  to_pay: number | null;
  payment_mode: string | null;
  status: string | null;
  order_status: string | null;
  user_id: string | null;
  address_id: string | null;
  subtotal: number | null;
  total_amount: number | null;
  payment_method: string | null;
  payment_status: string | null;
  cod_otp: string | null;
  runner_id: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  unit_label: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  created_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string | null;
  area: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean | null;
  created_at: string;
}

export interface CartItemRow {
  id: string;
  user_id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  created_at: string;
  updated_at: string;
}
