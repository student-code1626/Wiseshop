import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  datetime,
  decimal,
  index,
  int,
  json,
  mediumtext,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  tinyint,
  uniqueIndex,
  varchar,
  type AnyMySqlColumn,
} from "drizzle-orm/mysql-core";

const id = () => int("id", { unsigned: true }).autoincrement().primaryKey();
const uint = (name: string) => int(name, { unsigned: true });
const userId = (name: string) => varchar(name, { length: 36 });
const date = (name: string) => datetime(name, { fsp: 3 });

function timestamps() {
  return {
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  };
}

export const user = mysqlTable("user", {
  id: userId("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 254 }).notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: mysqlEnum("role", ["buyer", "seller", "admin"]).notNull().default("buyer"),
  suspendedAt: date("suspended_at"),
  ...timestamps(),
}, (table) => [uniqueIndex("user_email_uq").on(table.email)]);

export const session = mysqlTable("session", {
  id: userId("id").primaryKey(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 255 }).notNull(),
  expiresAt: date("expires_at").notNull(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  ...timestamps(),
}, (table) => [
  uniqueIndex("session_token_uq").on(table.token),
  index("session_user_expiry_idx").on(table.userId, table.expiresAt),
]);

export const account = mysqlTable("account", {
  id: userId("id").primaryKey(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: varchar("account_id", { length: 255 }).notNull(),
  providerId: varchar("provider_id", { length: 100 }).notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: date("access_token_expires_at"),
  refreshTokenExpiresAt: date("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  ...timestamps(),
}, (table) => [
  uniqueIndex("account_provider_account_uq").on(table.providerId, table.accountId),
  index("account_user_idx").on(table.userId),
]);

export const verification = mysqlTable("verification", {
  id: userId("id").primaryKey(),
  identifier: varchar("identifier", { length: 255 }).notNull(),
  value: text("value").notNull(),
  expiresAt: date("expires_at").notNull(),
  ...timestamps(),
}, (table) => [index("verification_identifier_expiry_idx").on(table.identifier, table.expiresAt)]);

export const stores = mysqlTable("stores", {
  id: id(),
  ownerId: userId("owner_id").notNull().references(() => user.id),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 160 }).notNull(),
  description: text("description").notNull(),
  logoUrl: varchar("logo_url", { length: 2048 }),
  city: varchar("city", { length: 100 }).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "suspended"]).notNull().default("pending"),
  ...timestamps(),
}, (table) => [
  uniqueIndex("stores_owner_uq").on(table.ownerId),
  uniqueIndex("stores_slug_uq").on(table.slug),
  index("stores_status_city_idx").on(table.status, table.city),
]);

type SpecField = {
  key: string;
  label: string;
  type: "text" | "number";
  unit?: string;
};

export const categories = mysqlTable("categories", {
  id: id(),
  parentId: uint("parent_id").references((): AnyMySqlColumn => categories.id),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 160 }).notNull(),
  specFields: json("spec_fields").$type<SpecField[]>(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("categories_slug_uq").on(table.slug),
  index("categories_parent_idx").on(table.parentId),
]);

export const products = mysqlTable("products", {
  id: id(),
  storeId: uint("store_id").notNull().references(() => stores.id),
  categoryId: uint("category_id").notNull().references(() => categories.id),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull(),
  description: text("description").notNull(),
  price: uint("price").notNull(),
  compareAtPrice: uint("compare_at_price"),
  status: mysqlEnum("status", ["draft", "active", "hidden"]).notNull().default("draft"),
  rating: decimal("rating", { precision: 3, scale: 2, mode: "number", unsigned: true }).notNull().default(0),
  soldCount: uint("sold_count").notNull().default(0),
  ...timestamps(),
}, (table) => [
  uniqueIndex("products_slug_uq").on(table.slug),
  index("products_category_status_price_idx").on(table.categoryId, table.status, table.price),
  index("products_store_status_idx").on(table.storeId, table.status),
  index("products_status_created_idx").on(table.status, table.createdAt),
  check("products_rating_range", sql`${table.rating} <= 5`),
  check("products_compare_at_price_range", sql`${table.compareAtPrice} > ${table.price}`),
]);

export const productVariants = mysqlTable("product_variants", {
  id: id(),
  productId: uint("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  sku: varchar("sku", { length: 100 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  price: uint("price").notNull(),
  stock: uint("stock").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps(),
}, (table) => [uniqueIndex("product_variants_product_sku_uq").on(table.productId, table.sku)]);

export const productImages = mysqlTable("product_images", {
  id: id(),
  productId: uint("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: varchar("url", { length: 2048 }).notNull(),
  altText: varchar("alt_text", { length: 255 }).notNull(),
  position: uint("position").notNull().default(0),
  ...timestamps(),
}, (table) => [index("product_images_product_position_idx").on(table.productId, table.position)]);

export const productSpecs = mysqlTable("product_specs", {
  id: id(),
  productId: uint("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  specKey: varchar("spec_key", { length: 80 }).notNull(),
  specValue: varchar("spec_value", { length: 255 }).notNull(),
  specNum: decimal("spec_num", { precision: 14, scale: 4, mode: "number" }),
  ...timestamps(),
}, (table) => [
  uniqueIndex("product_specs_product_key_uq").on(table.productId, table.specKey),
  index("product_specs_key_num_idx").on(table.specKey, table.specNum),
  index("product_specs_key_value_idx").on(table.specKey, table.specValue),
]);

type ShippingAddress = {
  recipient: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  village?: string;
  postalCode: string;
  streetAddress: string;
};

export const addresses = mysqlTable("addresses", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 80 }).notNull(),
  recipient: varchar("recipient", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 24 }).notNull(),
  province: varchar("province", { length: 100 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  district: varchar("district", { length: 100 }).notNull(),
  village: varchar("village", { length: 100 }),
  postalCode: varchar("postal_code", { length: 10 }).notNull(),
  streetAddress: text("street_address").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  ...timestamps(),
}, (table) => [index("addresses_user_default_idx").on(table.userId, table.isDefault)]);

export const carts = mysqlTable("carts", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  ...timestamps(),
}, (table) => [uniqueIndex("carts_user_uq").on(table.userId)]);

export const cartItems = mysqlTable("cart_items", {
  id: id(),
  cartId: uint("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  variantId: uint("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  quantity: uint("quantity").notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("cart_items_cart_variant_uq").on(table.cartId, table.variantId),
  index("cart_items_variant_idx").on(table.variantId),
  check("cart_items_quantity_positive", sql`${table.quantity} > 0`),
]);

export const vouchers = mysqlTable("vouchers", {
  id: id(),
  storeId: uint("store_id").references(() => stores.id),
  code: varchar("code", { length: 80 }).notNull(),
  discountType: mysqlEnum("discount_type", ["fixed", "percent"]).notNull(),
  benefit: mysqlEnum("benefit", ["discount", "shipping", "cashback"]).notNull().default("discount"),
  memberTier: tinyint("member_tier", { unsigned: true }).notNull().default(0),
  discountValue: uint("discount_value").notNull(),
  minimumSubtotal: uint("minimum_subtotal").notNull().default(0),
  maximumDiscount: uint("maximum_discount"),
  usageLimit: uint("usage_limit"),
  startsAt: date("starts_at").notNull(),
  endsAt: date("ends_at").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps(),
}, (table) => [
  uniqueIndex("vouchers_code_uq").on(table.code),
  index("vouchers_store_active_idx").on(table.storeId, table.isActive),
  check("vouchers_valid_dates", sql`${table.startsAt} < ${table.endsAt}`),
  check("vouchers_discount_range", sql`${table.discountValue} > 0 and (${table.discountType} = 'fixed' or ${table.discountValue} <= 100)`),
]);

export const shippingRates = mysqlTable("shipping_rates", {
  id: id(),
  courier: varchar("courier", { length: 80 }).notNull(),
  originCity: varchar("origin_city", { length: 100 }).notNull(),
  destinationCity: varchar("destination_city", { length: 100 }).notNull(),
  fee: uint("fee").notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("shipping_rates_route_courier_uq").on(table.originCity, table.destinationCity, table.courier),
]);

export const payments = mysqlTable("payments", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id),
  reference: varchar("reference", { length: 64 }).notNull(),
  environment: mysqlEnum("environment", ["sandbox", "production", "demo"]).notNull().default("sandbox"),
  amount: uint("amount").notNull(),
  status: mysqlEnum("status", ["pending", "paid", "failed", "expired", "cancelled"]).notNull().default("pending"),
  snapToken: varchar("snap_token", { length: 255 }),
  method: mysqlEnum("method", ["bca", "bni", "bri", "local"]),
  paymentCode: varchar("payment_code", { length: 32 }),
  paidAt: date("paid_at"),
  expiresAt: date("expires_at"),
  ...timestamps(),
}, (table) => [
  uniqueIndex("payments_reference_uq").on(table.reference),
  index("payments_user_created_idx").on(table.userId, table.createdAt),
  index("payments_status_expiry_idx").on(table.status, table.expiresAt),
]);

export const orders = mysqlTable("orders", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id),
  storeId: uint("store_id").notNull().references(() => stores.id),
  paymentId: uint("payment_id").notNull().references(() => payments.id),
  checkoutRequestId: varchar("checkout_request_id", { length: 36 }),
  voucherId: uint("voucher_id").references(() => vouchers.id),
  status: mysqlEnum("status", ["pending", "paid", "processing", "shipped", "delivered", "completed", "cancelled"]).notNull().default("pending"),
  subtotal: uint("subtotal").notNull(),
  discount: uint("discount").notNull().default(0),
  shippingFee: uint("shipping_fee").notNull().default(0),
  shippingDiscount: uint("shipping_discount").notNull().default(0),
  cashback: uint("cashback").notNull().default(0),
  total: uint("total").notNull(),
  shippingAddress: json("shipping_address").$type<ShippingAddress>().notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("orders_payment_store_uq").on(table.paymentId, table.storeId),
  uniqueIndex("orders_checkout_store_uq").on(table.userId, table.checkoutRequestId, table.storeId),
  index("orders_user_created_idx").on(table.userId, table.createdAt),
  index("orders_store_status_created_idx").on(table.storeId, table.status, table.createdAt),
  index("orders_voucher_status_idx").on(table.voucherId, table.status),
  check("orders_discount_range", sql`${table.discount} <= ${table.subtotal}`),
  check("orders_total_matches", sql`${table.total} + ${table.discount} = ${table.subtotal} + ${table.shippingFee}`),
]);

export const orderItems = mysqlTable("order_items", {
  id: id(),
  orderId: uint("order_id").notNull().references(() => orders.id),
  variantId: uint("variant_id").notNull().references(() => productVariants.id),
  productName: varchar("product_name", { length: 255 }).notNull(),
  variantName: varchar("variant_name", { length: 160 }).notNull(),
  unitPrice: uint("unit_price").notNull(),
  quantity: uint("quantity").notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("order_items_order_variant_uq").on(table.orderId, table.variantId),
  index("order_items_variant_idx").on(table.variantId),
  check("order_items_quantity_positive", sql`${table.quantity} > 0`),
]);

export const shipments = mysqlTable("shipments", {
  id: id(),
  orderId: uint("order_id").notNull().references(() => orders.id),
  courier: varchar("courier", { length: 80 }).notNull(),
  trackingNumber: varchar("tracking_number", { length: 100 }),
  status: mysqlEnum("status", ["pending", "shipped", "delivered"]).notNull().default("pending"),
  shippedAt: date("shipped_at"),
  deliveredAt: date("delivered_at"),
  trackingCheckedAt: date("tracking_checked_at"),
  courierHistory: json("courier_history").$type<{ note: string; at: string }[]>(),
  ...timestamps(),
}, (table) => [uniqueIndex("shipments_order_uq").on(table.orderId)]);

export const orderReturns = mysqlTable("order_returns", {
  orderId: uint("order_id").primaryKey().references(() => orders.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  evidence: mediumtext("evidence"),
  status: mysqlEnum("status", ["requested", "approved", "rejected", "refunded"]).notNull().default("requested"),
  sellerNote: text("seller_note"),
  adminNote: text("admin_note"),
  refundStartedAt: date("refund_started_at"),
  refundReference: varchar("refund_reference", { length: 120 }),
  refundedAt: date("refunded_at"),
  ...timestamps(),
}, (table) => [
  index("order_returns_status_idx").on(table.status),
  uniqueIndex("order_returns_refund_reference_uq").on(table.refundReference),
]);

export const sellerPayouts = mysqlTable("seller_payouts", {
  id: id(),
  storeId: uint("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  amount: uint("amount").notNull(),
  status: mysqlEnum("status", ["requested", "processing", "paid", "rejected"]).notNull().default("requested"),
  bank: varchar("bank", { length: 80 }).notNull(),
  accountNumber: varchar("account_number", { length: 32 }).notNull(),
  accountHolder: varchar("account_holder", { length: 120 }).notNull(),
  transferReference: varchar("transfer_reference", { length: 120 }),
  note: varchar("note", { length: 500 }),
  ...timestamps(),
}, (table) => [
  index("seller_payouts_store_status_idx").on(table.storeId, table.status),
  uniqueIndex("seller_payouts_transfer_uq").on(table.transferReference),
  check("seller_payouts_amount_positive", sql`${table.amount} > 0`),
]);

export const reviews = mysqlTable("reviews", {
  id: id(),
  orderItemId: uint("order_item_id").notNull().references(() => orderItems.id),
  rating: tinyint("rating", { unsigned: true }).notNull(),
  body: text("body").notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("reviews_order_item_uq").on(table.orderItemId),
  check("reviews_rating_range", sql`${table.rating} between 1 and 5`),
]);

export const demoProductReviews = mysqlTable("demo_product_reviews", {
  id: id(),
  productId: uint("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  position: tinyint("position", { unsigned: true }).notNull(),
  reviewerName: varchar("reviewer_name", { length: 100 }).notNull(),
  rating: tinyint("rating", { unsigned: true }).notNull(),
  body: text("body").notNull(),
}, (table) => [
  uniqueIndex("demo_product_reviews_position_uq").on(table.productId, table.position),
  check("demo_product_reviews_rating_range", sql`${table.rating} between 1 and 5`),
]);

export const wishlists = mysqlTable("wishlists", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  productId: uint("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  ...timestamps(),
}, (table) => [
  uniqueIndex("wishlists_user_product_uq").on(table.userId, table.productId),
  index("wishlists_product_idx").on(table.productId),
]);

export const notifications = mysqlTable("notifications", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  href: varchar("href", { length: 512 }),
  readAt: date("read_at"),
  ...timestamps(),
}, (table) => [index("notifications_user_read_created_idx").on(table.userId, table.readAt, table.createdAt)]);

export const aiConversations = mysqlTable("ai_conversations", {
  id: id(),
  userId: userId("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }),
  deletedAt: date("deleted_at"),
  ...timestamps(),
}, (table) => [index("ai_conversations_user_updated_idx").on(table.userId, table.updatedAt)]);

export const aiMessages = mysqlTable("ai_messages", {
  id: id(),
  conversationId: uint("conversation_id").notNull().references(() => aiConversations.id, { onDelete: "cascade" }),
  role: mysqlEnum("role", ["user", "assistant", "tool"]).notNull(),
  content: json("content").$type<unknown>().notNull(),
  ...timestamps(),
}, (table) => [index("ai_messages_conversation_id_idx").on(table.conversationId, table.id)]);
