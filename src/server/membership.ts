import { and, asc, count, eq, gt, inArray, isNull, lte, or, sql, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, vouchers } from "@/db/schema";
import { memberTier } from "@/lib/checkout-offers";

type Transaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
const paidStates = ["paid", "processing", "shipped", "delivered", "completed"] as const;
export const voucherOrderStates = ["pending", ...paidStates] as const;

export async function memberBenefits(userId: string, db: ReturnType<typeof getDb> | Transaction = getDb()) {
  const [totals] = await db.select({ spend: sum(sql`${orders.subtotal} - ${orders.discount}`), cashback: sum(orders.cashback) })
    .from(orders).where(and(eq(orders.userId, userId), inArray(orders.status, paidStates)));
  const spend = Number(totals.spend ?? 0);
  return { spend, cashback: Number(totals.cashback ?? 0), tier: memberTier(spend) };
}

export async function activeOffers(storeIds: number[] = []) {
  const db = getDb();
  const now = new Date();
  const store = isNull(vouchers.storeId);
  const [offers, usage] = await Promise.all([
    db.select().from(vouchers).where(and(
      eq(vouchers.isActive, true), lte(vouchers.startsAt, now), gt(vouchers.endsAt, now),
      storeIds.length ? or(store, inArray(vouchers.storeId, storeIds)) : store,
    )).orderBy(asc(vouchers.memberTier), asc(vouchers.id)),
    db.select({ id: orders.voucherId, total: count() }).from(orders)
      .where(inArray(orders.status, voucherOrderStates)).groupBy(orders.voucherId),
  ]);
  const used = new Map(usage.map(({ id, total }) => [id, total]));
  return offers.filter(({ id, usageLimit }) => usageLimit === null || (used.get(id) ?? 0) < usageLimit);
}
