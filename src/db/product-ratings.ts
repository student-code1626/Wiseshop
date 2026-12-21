import { and, count, eq, inArray, like, sql, sum } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { demoProductReviews, orderItems, orders, payments, productVariants, reviews } from "./schema.ts";

type ReviewTotal = { count: number; points: number; demoCount?: number };

// Historical seeded orders used this reference prefix before the separate demo review table existed.
export const isSeedOrder = and(eq(orders.userId, "demo-user-buyer"), like(payments.reference, "WS-DEMO-%"));

export async function reviewTotals(db: Pick<MySql2Database, "select">, productIds: number[]) {
  const totals = new Map<number, ReviewTotal>();
  if (!productIds.length) return totals;

  const [purchaseReviews, demoReviews] = await Promise.all([
    db.select({ productId: productVariants.productId, count: count(), points: sum(reviews.rating),
      demoCount: sql<number>`sum(case when ${isSeedOrder} then 1 else 0 end)`.mapWith(Number) })
      .from(reviews).innerJoin(orderItems, eq(reviews.orderItemId, orderItems.id))
      .innerJoin(productVariants, eq(orderItems.variantId, productVariants.id))
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(payments, eq(orders.paymentId, payments.id))
      .where(inArray(productVariants.productId, productIds)).groupBy(productVariants.productId),
    db.select({ productId: demoProductReviews.productId, count: count(), points: sum(demoProductReviews.rating) })
      .from(demoProductReviews).where(inArray(demoProductReviews.productId, productIds))
      .groupBy(demoProductReviews.productId),
  ]);

  for (const row of purchaseReviews) {
    totals.set(row.productId, { count: row.count, points: Number(row.points), demoCount: row.demoCount });
  }
  for (const row of demoReviews) {
    const current = totals.get(row.productId);
    totals.set(row.productId, {
      count: (current?.count ?? 0) + row.count,
      points: (current?.points ?? 0) + Number(row.points),
      demoCount: (current?.demoCount ?? 0) + row.count,
    });
  }

  return totals;
}

export function calculateStoreRating(
  products: { id: number; soldCount: number }[],
  totals: ReadonlyMap<number, ReviewTotal>,
) {
  let weightedPoints = 0;
  let weightedCount = 0;
  let reviewCount = 0;
  let demoReviewCount = 0;
  let soldCount = 0;

  for (const product of products) {
    soldCount += product.soldCount;
    const reviews = totals.get(product.id);
    if (!reviews?.count) continue;
    const weight = 1 + product.soldCount / (product.soldCount + 100);
    reviewCount += reviews.count;
    demoReviewCount += reviews.demoCount ?? 0;
    weightedPoints += reviews.points * weight;
    weightedCount += reviews.count * weight;
  }

  return { rating: weightedCount ? weightedPoints / weightedCount : null, reviewCount, demoReviewCount, soldCount };
}
