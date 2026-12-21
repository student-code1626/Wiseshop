import { and, count, countDistinct, desc, eq, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { reviewTotals } from "@/db/product-ratings";
import { orderItems, orders, payments, products, productVariants, reviews, shipments, stores } from "@/db/schema";
import { syncPayment } from "./payment";

export const orderStatus = {
  pending: "Menunggu pembayaran", paid: "Dibayar", processing: "Sedang diproses", shipped: "Dikirim",
  delivered: "Tiba", completed: "Selesai", cancelled: "Dibatalkan",
} satisfies Record<typeof orders.$inferSelect.status, string>;

export async function buyerOrderCounts(userId: string) {
  const rows = await getDb().select({
    status: orders.status, orderCount: count(), paymentCount: countDistinct(orders.paymentId),
  }).from(orders).where(eq(orders.userId, userId)).groupBy(orders.status);
  return new Map(rows.map(({ status, orderCount, paymentCount }) =>
    [status, status === "pending" ? paymentCount : orderCount]));
}

export async function listOrders(userId: string) {
  const rows = await getDb().select({ order: orders, store: stores.name, expiresAt: payments.expiresAt }).from(orders)
    .innerJoin(stores, eq(stores.id, orders.storeId)).innerJoin(payments, eq(payments.id, orders.paymentId))
    .where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt), desc(orders.id));
  const now = Date.now();
  return rows.map(({ order, store, expiresAt }) => ({
    order, store, checkingPayment: order.status === "pending" && expiresAt !== null && expiresAt.getTime() <= now,
  }));
}

export async function getOrder(userId: string, id: number) {
  const [row] = await getDb().select({
    order: orders, payment: payments, store: stores.name, shipment: shipments,
  }).from(orders).innerJoin(payments, eq(payments.id, orders.paymentId))
    .innerJoin(stores, eq(stores.id, orders.storeId)).leftJoin(shipments, eq(shipments.orderId, orders.id))
    .where(and(eq(orders.userId, userId), eq(orders.id, id)));
  return row;
}

export async function getPaymentOrder(userId: string, id: number) {
  const row = await getOrder(userId, id);
  if (!row) return;
  const active = !row.payment.expiresAt || row.payment.expiresAt.getTime() > Date.now();
  if (active || row.payment.status !== "pending") return { ...row, active };
  await syncPayment(row.payment.reference).catch(() => {});
  return { ...(await getOrder(userId, id) ?? row), active };
}

export function listOrderItems(orderId: number) {
  return getDb().select({ item: orderItems, review: reviews }).from(orderItems)
    .leftJoin(reviews, eq(reviews.orderItemId, orderItems.id)).where(eq(orderItems.orderId, orderId));
}

export async function paymentOrderTotals(paymentId: number) {
  const [totals] = await getDb().select({
    orderCount: count(),
    subtotal: sum(orders.subtotal), discount: sum(orders.discount), shipping: sum(orders.shippingFee),
    shippingDiscount: sum(orders.shippingDiscount), cashback: sum(orders.cashback),
  }).from(orders).where(eq(orders.paymentId, paymentId));
  return {
    orderCount: totals.orderCount,
    subtotal: Number(totals.subtotal), discount: Number(totals.discount), shipping: Number(totals.shipping),
    shippingDiscount: Number(totals.shippingDiscount), cashback: Number(totals.cashback),
  };
}

export function reviewOrderItem(userId: string, orderId: number, itemId: number, rating: number, body: string) {
  return getDb().transaction(async (tx) => {
    const [item] = await tx.select({ productId: productVariants.productId }).from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(productVariants, eq(productVariants.id, orderItems.variantId))
      .where(and(eq(orderItems.id, itemId), eq(orders.id, orderId), eq(orders.userId, userId), eq(orders.status, "completed")));
    if (!item) return;
    await tx.select({ id: products.id }).from(products).where(eq(products.id, item.productId)).for("update");
    await tx.insert(reviews).values({ orderItemId: itemId, rating, body })
      .onDuplicateKeyUpdate({ set: { orderItemId: itemId } });
    const score = (await reviewTotals(tx, [item.productId])).get(item.productId);
    if (score?.count) {
      await tx.update(products).set({ rating: score.points / score.count }).where(eq(products.id, item.productId));
    }
  }, { isolationLevel: "read committed" });
}
