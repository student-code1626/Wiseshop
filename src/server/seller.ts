import { and, asc, desc, eq, inArray, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, orderItems, orders, productImages, products, productSpecs, productVariants, shipments, stores } from "@/db/schema";

export async function sellerStore(ownerId: string) {
  const [store] = await getDb().select().from(stores).where(eq(stores.ownerId, ownerId));
  return store;
}

export function sellerProducts(storeId: number) {
  return getDb().select().from(products).where(eq(products.storeId, storeId)).orderBy(desc(products.updatedAt), desc(products.id));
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

export async function reservedStock(db: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0], variantIds: number[]) {
  if (!variantIds.length) return new Map<number, number>();
  const reservations = await db.select({ id: orderItems.variantId, quantity: sum(orderItems.quantity) }).from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.status, "pending"), inArray(orderItems.variantId, variantIds))).groupBy(orderItems.variantId);
  return new Map(reservations.map(({ id, quantity }) => [id, Number(quantity)]));
}
