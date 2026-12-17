import { and, avg, desc, eq, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders, payments, products, productVariants, reviews, shipments, stores } from "@/db/schema";

export const orderStatus = {
  pending: "Menunggu pembayaran", paid: "Dibayar", processing: "Sedang diproses", shipped: "Dikirim",
  delivered: "Tiba", completed: "Selesai", cancelled: "Dibatalkan",
} satisfies Record<typeof orders.$inferSelect.status, string>;

export function listOrders(userId: string) {
  return getDb().select({ order: orders, store: stores.name }).from(orders)
    .innerJoin(stores, eq(stores.id, orders.storeId)).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt), desc(orders.id));
}

export async function getOrder(userId: string, id: number) {
  const [row] = await getDb().select({
    order: orders, payment: payments, store: stores.name, shipment: shipments,
  }).from(orders).innerJoin(payments, eq(payments.id, orders.paymentId))
    .innerJoin(stores, eq(stores.id, orders.storeId)).leftJoin(shipments, eq(shipments.orderId, orders.id))
    .where(and(eq(orders.userId, userId), eq(orders.id, id)));
  return row;
}

export function listOrderItems(orderId: number) {
  return getDb().select({ item: orderItems, review: reviews }).from(orderItems)
    .leftJoin(reviews, eq(reviews.orderItemId, orderItems.id)).where(eq(orderItems.orderId, orderId));
}

export async function paymentOrderTotals(paymentId: number) {
  const [totals] = await getDb().select({
    subtotal: sum(orders.subtotal), discount: sum(orders.discount), shipping: sum(orders.shippingFee),
    shippingDiscount: sum(orders.shippingDiscount), cashback: sum(orders.cashback),
  }).from(orders).where(eq(orders.paymentId, paymentId));
  return {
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
    const [score] = await tx.select({ average: avg(reviews.rating) }).from(reviews)
      .innerJoin(orderItems, eq(reviews.orderItemId, orderItems.id))
      .innerJoin(productVariants, eq(orderItems.variantId, productVariants.id)).where(eq(productVariants.productId, item.productId));
    await tx.update(products).set({ rating: Number(score.average) }).where(eq(products.id, item.productId));
  }, { isolationLevel: "read committed" });
}
