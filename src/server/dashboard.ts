import { and, avg, count, desc, eq, gte, inArray, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { aiConversations, orderItems, orders, payments, products, productVariants, stores, user } from "@/db/schema";

const day = 86_400_000;
const soldStatuses = ["paid", "processing", "shipped", "delivered", "completed"] as const;

export async function getSellerDashboard(ownerId: string) {
  const db = getDb();
  const [store] = await db.select({ id: stores.id, name: stores.name, status: stores.status })
    .from(stores).where(eq(stores.ownerId, ownerId)).limit(1);
  if (!store) return null;
  const recent = and(eq(orders.storeId, store.id), gte(orders.createdAt, new Date(Date.now() - 7 * day)));
  const paid = and(recent, inArray(orders.status, soldStatuses));
  const activeProducts = and(eq(products.storeId, store.id), eq(products.status, "active"));

  const [[performance], [units], [rating], counts, stock, best, salesRows] = await Promise.all([
    db.select({ sales: sum(orders.subtotal), orderCount: count() }).from(orders).where(paid),
    db.select({ total: sum(orderItems.quantity) }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(paid),
    db.select({ value: avg(products.rating) }).from(products).where(and(activeProducts, gte(products.rating, 1))),
    db.select({ status: orders.status, total: count() }).from(orders)
      .where(and(eq(orders.storeId, store.id), inArray(orders.status, ["paid", "processing", "cancelled"]))).groupBy(orders.status),
    db.select({ id: products.id, total: sum(productVariants.stock) }).from(products)
      .innerJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isActive, true)))
      .where(activeProducts).groupBy(products.id).having(({ total }) => eq(total, "0")),
    db.select({ id: products.id, name: products.name, price: products.price, sold: products.soldCount })
      .from(products).where(activeProducts).orderBy(desc(products.soldCount), desc(products.id)).limit(4),
    db.select({ subtotal: orders.subtotal, created: orders.createdAt }).from(orders).where(paid),
  ]);
  const date = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
  const salesByDay = Array.from({ length: 7 }, (_, index) => {
    const label = date.format(new Date(Date.now() - (6 - index) * day));
    return { label, total: salesRows.filter(({ created }) => date.format(created) === label).reduce((total, row) => total + row.subtotal, 0) };
  });
  return {
    store, best, salesByDay, sales: Number(performance.sales), orderCount: performance.orderCount, units: Number(units.total),
    rating: Number(rating.value), outOfStock: stock.length,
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
