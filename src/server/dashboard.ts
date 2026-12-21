import { and, count, desc, eq, gte, inArray, lte, sql, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { aiConversations, orderItems, orders, payments, products, productVariants, stores, user } from "@/db/schema";
import { availableStockColumn } from "./inventory";
import { getStoreRating } from "./products";
import { sellerProductImages } from "./seller";

const day = 86_400_000;
const jakartaOffset = 7 * 3_600_000;
const soldStatuses = ["paid", "processing", "shipped", "delivered", "completed"] as const;

export async function getSellerDashboard(ownerId: string) {
  const db = getDb();
  const [store] = await db.select({ id: stores.id, name: stores.name, status: stores.status, slug: stores.slug })
    .from(stores).where(eq(stores.ownerId, ownerId)).limit(1);
  if (!store) return null;
  const now = new Date();
  const startOfToday = Math.floor((now.getTime() + jakartaOffset) / day) * day - jakartaOffset;
  const start = new Date(startOfToday - 6 * day);
  const paidAt = sql<Date>`coalesce(${payments.paidAt}, ${orders.createdAt})`.mapWith(payments.paidAt);
  const paid = and(eq(orders.storeId, store.id), inArray(orders.status, soldStatuses),
    gte(paidAt, sql.param(start, payments.paidAt)), lte(paidAt, sql.param(now, payments.paidAt)));
  const activeProducts = and(eq(products.storeId, store.id), eq(products.status, "active"));

  const [[units], rating, counts, stock, best, salesRows] = await Promise.all([
    db.select({ total: sum(orderItems.quantity) }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId))
      .innerJoin(payments, eq(orders.paymentId, payments.id)).where(paid),
    getStoreRating(store.id),
    db.select({ status: orders.status, total: count() }).from(orders)
      .where(and(eq(orders.storeId, store.id), inArray(orders.status, ["paid", "processing", "cancelled"]))).groupBy(orders.status),
    db.select({ id: products.id, total: sql<number>`coalesce(sum(${availableStockColumn}), 0)` }).from(products)
      .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isActive, true)))
      .where(activeProducts).groupBy(products.id).having(({ total }) => eq(total, 0)),
    db.select({ id: products.id, name: products.name, price: products.price, sold: products.soldCount })
      .from(products).where(activeProducts).orderBy(desc(products.soldCount), desc(products.id)).limit(4),
    db.select({ subtotal: orders.subtotal, discount: orders.discount, paidAt }).from(orders)
      .innerJoin(payments, eq(orders.paymentId, payments.id)).where(paid),
  ]);
  const date = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
  const salesByDay = Array.from({ length: 7 }, (_, index) => {
    const label = date.format(new Date(start.getTime() + index * day));
    return { label, total: salesRows.filter(({ paidAt }) => date.format(paidAt) === label)
      .reduce((total, row) => total + row.subtotal - row.discount, 0) };
  });
  const photos = await sellerProductImages(best.map(({ id }) => id));
  return {
    store, best: best.map((product) => ({ ...product, image: photos.get(product.id) })), salesByDay,
    sales: salesByDay.reduce((total, row) => total + row.total, 0), orderCount: salesRows.length, units: Number(units.total),
    rating: rating.rating, reviewCount: rating.reviewCount, outOfStock: stock.length,
    toShip: counts.filter(({ status }) => status !== "cancelled").reduce((total, row) => total + row.total, 0),
    cancelled: counts.find(({ status }) => status === "cancelled")?.total ?? 0,
  };
}

export async function getAdminDashboard() {
  const db = getDb();
  const start = new Date(Date.now() - 30 * day);
  const [[gmv], [orderCount], [newStores], [newUsers], [pendingStores], [ai], latest] = await Promise.all([
    db.select({ total: sum(payments.amount) }).from(payments).where(and(eq(payments.status, "paid"), gte(payments.paidAt, start))),
    db.select({ total: count() }).from(orders).where(gte(orders.createdAt, start)),
    db.select({ total: count() }).from(stores).where(gte(stores.createdAt, start)),
    db.select({ total: count() }).from(user).where(gte(user.createdAt, start)),
    db.select({ total: count() }).from(stores).where(eq(stores.status, "pending")),
    db.select({ total: count() }).from(aiConversations).where(gte(aiConversations.createdAt, new Date(Date.now() - day))),
    db.select({ id: orders.id, reference: payments.reference, store: stores.name, buyer: user.name, total: orders.total, status: orders.status })
      .from(orders).innerJoin(stores, eq(orders.storeId, stores.id)).innerJoin(user, eq(orders.userId, user.id))
      .innerJoin(payments, eq(orders.paymentId, payments.id)).orderBy(desc(orders.createdAt), desc(orders.id)).limit(4),
  ]);
  return { gmv: Number(gmv.total), orderCount: orderCount.total, newStores: newStores.total, newUsers: newUsers.total,
    pendingStores: pendingStores.total, ai: ai.total, latest };
}
