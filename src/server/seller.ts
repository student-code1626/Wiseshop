import { and, asc, desc, eq, inArray, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, orderItems, orders, productImages, products, productSpecs, productVariants, shipments, stores } from "@/db/schema";
import { availableStockColumn } from "./inventory";

export async function sellerStore(ownerId: string) {
  const [store] = await getDb().select().from(stores).where(eq(stores.ownerId, ownerId));
  return store;
}

export async function sellerProducts(storeId: number) {
  const db = getDb();
  const entries = await db.select({ product: products, category: categories.name }).from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.storeId, storeId)).orderBy(desc(products.updatedAt), desc(products.id));
  if (!entries.length) return [];
  const ids = entries.map(({ product }) => product.id);
  const [stocks, imageByProduct] = await Promise.all([
    db.select({ id: productVariants.productId, stock: sum(availableStockColumn) }).from(productVariants)
      .where(and(inArray(productVariants.productId, ids), eq(productVariants.isActive, true))).groupBy(productVariants.productId),
    sellerProductImages(ids),
  ]);
  const stockByProduct = new Map(stocks.map(({ id, stock }) => [id, Number(stock)]));
  return entries.map(({ product, category }) => ({
    ...product, category, stock: stockByProduct.get(product.id) ?? 0, image: imageByProduct.get(product.id),
  }));
}

export async function sellerProductImages(ids: number[]) {
  const imageByProduct = new Map<number, string>();
  if (!ids.length) return imageByProduct;
  const images = await getDb().select({ id: productImages.productId, url: productImages.url }).from(productImages)
    .where(inArray(productImages.productId, ids)).orderBy(asc(productImages.position), asc(productImages.id));
  for (const { id, url } of images) {
    if (!imageByProduct.has(id) && url.startsWith("/products/") && !url.includes("..")) imageByProduct.set(id, url);
  }
  return imageByProduct;
}

export async function sellerProduct(storeId: number, id: number) {
  const db = getDb();
  const [product] = await db.select().from(products).where(and(eq(products.id, id), eq(products.storeId, storeId)));
  if (!product) return;
  const [variants, specs, images] = await Promise.all([
    db.select().from(productVariants).where(and(eq(productVariants.productId, id), eq(productVariants.isActive, true))).orderBy(productVariants.id),
    db.select().from(productSpecs).where(eq(productSpecs.productId, id)),
    db.select().from(productImages).where(eq(productImages.productId, id)).orderBy(productImages.position, productImages.id),
  ]);
  return { ...product, variants, specs, images };
}

export function sellerCategories() {
  return getDb().select().from(categories).orderBy(asc(categories.name));
}

export async function sellerOrders(storeId: number, balance = false) {
  const db = getDb();
  const entries = await db.select({ order: orders, shipment: shipments }).from(orders)
    .leftJoin(shipments, eq(shipments.orderId, orders.id)).where(and(eq(orders.storeId, storeId),
      inArray(orders.status, balance ? ["completed"] : ["paid", "processing", "shipped", "delivered", "completed", "cancelled"])))
    .orderBy(desc(orders.createdAt), desc(orders.id));
  if (!entries.length || balance) return entries.map((row) => ({ ...row, items: [] }));
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, entries.map(({ order }) => order.id)));
  return entries.map((row) => ({ ...row, items: items.filter((item) => item.orderId === row.order.id) }));
}
