import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { TestContext } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { addresses, categories, notifications, orderItems, orders, payments, products, productVariants, shipments, shippingRates, stores, user } from "@/db/schema";
import { changeCart } from "@/server/cart";
import { placeOrder } from "@/server/checkout";

export async function createPaymentFixture(test: TestContext) {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Payment tests require a local MySQL database.");
  const db = getDb();
  const label = "payment-qa-" + randomUUID();
  const buyerId = randomUUID();
  const sellerIds = [randomUUID(), randomUUID()];
  const storeIds: number[] = [];
  const productIds: number[] = [];
  const rateIds: number[] = [];
  const categoryIds: number[] = [];

  test.after(async () => {
    await db.transaction(async (tx) => {
      const ids = (await tx.select({ id: orders.id }).from(orders).where(eq(orders.userId, buyerId))).map(({ id }) => id);
      if (ids.length) {
        await tx.delete(shipments).where(inArray(shipments.orderId, ids));
        await tx.delete(orderItems).where(inArray(orderItems.orderId, ids));
        await tx.delete(orders).where(inArray(orders.id, ids));
      }
      await tx.delete(notifications).where(eq(notifications.userId, buyerId));
      await tx.delete(payments).where(eq(payments.userId, buyerId));
      if (productIds.length) await tx.delete(products).where(inArray(products.id, productIds));
      if (rateIds.length) await tx.delete(shippingRates).where(inArray(shippingRates.id, rateIds));
      if (storeIds.length) await tx.delete(stores).where(inArray(stores.id, storeIds));
      if (categoryIds.length) await tx.delete(categories).where(inArray(categories.id, categoryIds));
      await tx.delete(user).where(inArray(user.id, [buyerId, ...sellerIds]));
    });
  });

  await db.insert(user).values([buyerId, ...sellerIds].map((id) => ({ id, email: id + "@example.test", name: label })));
  const [category] = await db.insert(categories).values({ name: label, slug: label }).$returningId();
  categoryIds.push(category.id);
  const [address] = await db.insert(addresses).values({
    userId: buyerId, label, recipient: label, phone: "08000000000", province: label, city: label,
    district: label, postalCode: "00000", streetAddress: label, isDefault: true,
  }).$returningId();

  const lines: { storeId: number; rateId: number; variantId: number }[] = [];
  for (const [index, ownerId] of sellerIds.entries()) {
    const name = `${label}-${index}`;
    const [store] = await db.insert(stores).values({
      ownerId, name, slug: name, description: name, city: name, status: "approved",
    }).$returningId();
    storeIds.push(store.id);
    const [rate] = await db.insert(shippingRates).values({ originCity: name, destinationCity: label, courier: label, fee: 1_000 }).$returningId();
    rateIds.push(rate.id);
    const [product] = await db.insert(products).values({
      storeId: store.id, categoryId: category.id, name, slug: name, description: name, price: 10_000 + index * 5_000, status: "active",
    }).$returningId();
    productIds.push(product.id);
    const [variant] = await db.insert(productVariants).values({
      productId: product.id, sku: name, name, price: 10_000 + index * 5_000, stock: 4,
    }).$returningId();
    assert(await changeCart(buyerId, variant.id, 1, "add"));
    lines.push({ storeId: store.id, rateId: rate.id, variantId: variant.id });
  }

  async function checkout(requestId = randomUUID()) {
    const orderIds = await placeOrder(buyerId, address.id, { kind: "cart", variantIds: lines.map(({ variantId }) => variantId) },
      new Map(lines.map(({ storeId, rateId }) => [storeId, { rateId, voucherCode: "" }])),
      "midtrans", { requestId, quantities: new Map(lines.map(({ variantId }) => [variantId, 1])), total: 27_000, cashback: 0 }, "bni");
    const rows = await db.select({ order: orders, payment: payments }).from(orders)
      .innerJoin(payments, eq(payments.id, orders.paymentId)).where(eq(orders.userId, buyerId));
    assert.equal(rows.length, 2);
    assert.deepEqual([...orderIds].sort((a, b) => a - b), rows.map(({ order }) => order.id).sort((a, b) => a - b));
    assert.notEqual(rows[0].payment.reference, rows[1].payment.reference);
    return lines.map((line) => ({ ...line, ...rows.find(({ order }) => order.storeId === line.storeId)! }));
  }

  async function state(orderId: number, paymentId: number, variantId: number) {
    const [[order], [payment], [variant]] = await Promise.all([
      db.select({ status: orders.status }).from(orders).where(eq(orders.id, orderId)),
      db.select({ status: payments.status }).from(payments).where(eq(payments.id, paymentId)),
      db.select({ stock: productVariants.stock }).from(productVariants).where(eq(productVariants.id, variantId)),
    ]);
    return { order: order.status, payment: payment.status, stock: variant.stock };
  }

  return { buyerId, sellerIds, checkout, state };
}
