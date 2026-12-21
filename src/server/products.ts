import { and, asc, desc, eq, exists, gte, inArray, lte, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { calculateStoreRating, isSeedOrder, reviewTotals } from "@/db/product-ratings";
import { categories, demoProductReviews, orderItems, orders, payments, productImages, products, productSpecs, productVariants, reviews, stores, user, wishlists } from "@/db/schema";
import { availableStockColumn } from "./inventory";

const columns = {
  id: products.id, name: products.name, slug: products.slug, price: products.price,
  compareAtPrice: products.compareAtPrice, rating: products.rating, soldCount: products.soldCount,
  city: stores.city, storeName: stores.name,
};
const visible = and(eq(products.status, "active"), eq(stores.status, "approved"));
type Image = Pick<typeof productImages.$inferSelect, "url" | "altText">;
export type ProductSummary = Awaited<ReturnType<typeof productRows>>[number] & { image?: Image };
export const pageSize = 12;

export function productRows(filter: SQL | undefined, order: SQL[], limit = 5, offset = 0) {
  return getDb().select(columns).from(products).innerJoin(stores, eq(stores.id, products.storeId))
    .where(and(visible, filter)).orderBy(...order, desc(products.id)).limit(limit).offset(offset);
}

async function imagesFor(ids: number[]) {
  if (!ids.length) return [];
  const rows = await getDb().select({ productId: productImages.productId, url: productImages.url, altText: productImages.altText })
    .from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.position), asc(productImages.id));
  return rows.filter(({ url }) => url.startsWith("/products/") && !url.includes(".."));
}

export async function withProductImages<T extends Awaited<ReturnType<typeof productRows>>[number]>(rows: T[]) {
  const images = await imagesFor([...new Set(rows.map(({ id }) => id))]);
  const first = new Map<number, Image>();
  for (const image of images) if (!first.has(image.productId)) first.set(image.productId, image);
  return rows.map((row) => ({ ...row, image: first.get(row.id) }));
}

export function getCategories() {
  return getDb().select({ id: categories.id, name: categories.name, slug: categories.slug,
    parentId: categories.parentId, fields: categories.specFields }).from(categories).orderBy(asc(categories.id));
}

export type CatalogCategory = Awaited<ReturnType<typeof getCategories>>[number];
type SpecValue = { key: string; value: string | number };

export function categoryTreeIds(category: CatalogCategory, all: CatalogCategory[]) {
  const ids = new Set([category.id]);
  const queue = [category.id];
  for (const id of queue) {
    for (const child of all) {
      if (child.parentId !== id || ids.has(child.id)) continue;
      ids.add(child.id);
      queue.push(child.id);
    }
  }
  return [...ids];
}

export const sortOptions = {
  terbaru: "Terbaru",
  termurah: "Harga Terendah",
  termahal: "Harga Tertinggi",
  terlaris: "Terlaris",
  rating: "Rating Tertinggi",
} as const;

export async function searchProducts(filters: {
  query?: string; descriptionTerm?: string; categoryIds?: number[]; city?: string; min?: number; max?: number; rating?: number;
  specs?: SpecValue[]; sort?: keyof typeof sortOptions; page?: number; storeId?: number; userId?: string;
} = {}, limit = pageSize) {
  const db = getDb();
  const sort = { terbaru: desc(products.createdAt), termurah: asc(products.price), termahal: desc(products.price),
    terlaris: desc(products.soldCount), rating: desc(products.rating) };
  const words = filters.query?.match(/[\p{L}\p{N}]+/gu) ?? [];
  const matches = words.map(orProductMatch);
  const specs = filters.specs?.map(({ key, value }) => exists(db.select({ id: productSpecs.id }).from(productSpecs)
    .where(and(eq(productSpecs.productId, products.id), eq(productSpecs.specKey, key),
      typeof value === "number" ? gte(productSpecs.specNum, value) : eq(productSpecs.specValue, value))))) ?? [];
  const wishlist = filters.userId ? exists(db.select({ id: wishlists.id }).from(wishlists)
    .where(and(eq(wishlists.productId, products.id), eq(wishlists.userId, filters.userId)))) : undefined;
  const rows = await productRows(and(...matches, ...specs, wishlist,
    filters.query?.trim() && !words.length ? sql`false` : undefined,
    filters.descriptionTerm ? sql`locate(${filters.descriptionTerm}, ${products.description}) > 0` : undefined,
    filters.categoryIds ? filters.categoryIds.length ? inArray(products.categoryId, filters.categoryIds) : sql`false` : undefined,
    filters.city ? eq(stores.city, filters.city) : undefined,
    filters.min === undefined ? undefined : gte(products.price, filters.min),
    filters.max === undefined ? undefined : lte(products.price, filters.max),
    filters.rating === undefined ? undefined : gte(products.rating, filters.rating),
    filters.storeId === undefined ? undefined : eq(products.storeId, filters.storeId),
  ), [sort[filters.sort ?? "terbaru"]], limit + 1, ((filters.page ?? 1) - 1) * limit);
  return { items: await withProductImages(rows.slice(0, limit)), hasNext: rows.length > limit };
}

function orProductMatch(word: string) {
  return sql`(locate(${word}, concat_ws(' ', ${products.name}, ${stores.name}, ${products.description})) > 0
    or exists (select 1 from ${categories} where ${categories.id} = ${products.categoryId} and locate(${word}, ${categories.name}) > 0))`;
}

export async function storeCities() {
  const rows = await getDb().selectDistinct({ city: stores.city }).from(stores)
    .where(eq(stores.status, "approved")).orderBy(asc(stores.city));
  return rows.map(({ city }) => city);
}

export function approvedStore(slug: string) {
  return getDb().select({ id: stores.id, name: stores.name, city: stores.city, description: stores.description, logoUrl: stores.logoUrl })
    .from(stores).where(and(eq(stores.slug, slug), eq(stores.status, "approved"))).limit(1).then(([store]) => store);
}

export async function getStoreRating(storeId: number) {
  const db = getDb();
  const activeProducts = await db.select({ id: products.id, soldCount: products.soldCount }).from(products)
    .where(and(eq(products.storeId, storeId), eq(products.status, "active")));
  return calculateStoreRating(activeProducts, await reviewTotals(db, activeProducts.map(({ id }) => id)));
}

function getSpecs(ids: number[]) {
  return getDb().select({ productId: productSpecs.productId, key: productSpecs.specKey, value: productSpecs.specValue })
    .from(productSpecs).where(inArray(productSpecs.productId, ids)).orderBy(asc(productSpecs.id));
}

export async function getProduct(slug: string) {
  const db = getDb();
  const [row] = await db.select({ ...columns, description: products.description, storeId: stores.id, storeSlug: stores.slug,
    storeLogo: stores.logoUrl, category: categories.name, categorySlug: categories.slug, fields: categories.specFields })
    .from(products).innerJoin(stores, eq(stores.id, products.storeId)).innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(visible, eq(products.slug, slug))).limit(1);
  if (!row) return null;
  const [images, variants, specs, purchaseReviews, demoReviews] = await Promise.all([
    imagesFor([row.id]),
    db.select({ id: productVariants.id, name: productVariants.name, price: productVariants.price,
      stock: availableStockColumn, sku: productVariants.sku }).from(productVariants)
      .where(and(eq(productVariants.productId, row.id), eq(productVariants.isActive, true))).orderBy(asc(productVariants.price), asc(productVariants.id)),
    getSpecs([row.id]),
    db.select({ id: reviews.id, name: user.name, rating: reviews.rating, body: reviews.body, date: reviews.createdAt,
      demo: sql<boolean>`(${isSeedOrder})`.mapWith(Boolean) })
      .from(reviews).innerJoin(orderItems, eq(reviews.orderItemId, orderItems.id))
      .innerJoin(productVariants, eq(orderItems.variantId, productVariants.id))
      .innerJoin(orders, eq(orderItems.orderId, orders.id)).innerJoin(user, eq(orders.userId, user.id))
      .innerJoin(payments, eq(orders.paymentId, payments.id))
      .where(eq(productVariants.productId, row.id)).orderBy(desc(reviews.createdAt), desc(reviews.id)).limit(20),
    db.select({ id: demoProductReviews.id, name: demoProductReviews.reviewerName,
      rating: demoProductReviews.rating, body: demoProductReviews.body }).from(demoProductReviews)
      .where(eq(demoProductReviews.productId, row.id)).orderBy(asc(demoProductReviews.id)).limit(2),
  ]);
  const feedback = [
    ...purchaseReviews.map((review) => ({ ...review, key: `purchase-${review.id}` })),
    ...demoReviews.map((review) => ({ ...review, date: null, key: `demo-${review.id}`, demo: true })),
  ].slice(0, 20);
  return { ...row, images, variants, specs: labelSpecs(specs, row.fields), feedback };
}

function labelSpecs(specs: Awaited<ReturnType<typeof getSpecs>>, fields: CatalogCategory["fields"]) {
  return specs.map(({ key, value }) => {
    const field = fields?.find((item) => item.key === key);
    const hasNumericValue = field?.type === "number" && value.trim() !== "" && Number.isFinite(Number(value));
    const formatted = hasNumericValue ? Number(value).toLocaleString("id-ID", { maximumFractionDigits: 4 }) : value;

    return {
      key,
      label: field?.label ?? key.replaceAll("_", " "),
      value: hasNumericValue && field.unit ? `${formatted} ${field.unit}` : formatted,
    };
  });
}

export async function compareProducts(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = await getDb().select({ ...columns, fields: categories.specFields }).from(products)
    .innerJoin(stores, eq(stores.id, products.storeId)).innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(visible, inArray(products.slug, slugs))).limit(4);
  if (!rows.length) return [];
  const [items, specs] = await Promise.all([withProductImages(rows), getSpecs(rows.map(({ id }) => id))]);
  return slugs.flatMap((slug) => {
    const item = items.find((row) => row.slug === slug);
    return item ? [{ ...item, specs: labelSpecs(specs.filter(({ productId }) => productId === item.id), item.fields) }] : [];
  });
}
