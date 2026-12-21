import { and, eq, getTableName, inArray, sql, sum, type AnyColumn } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders, productVariants } from "@/db/schema";

type Database = ReturnType<typeof getDb>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export async function reservedStock(db: Database | Transaction, variantIds: number[]) {
  if (!variantIds.length) return new Map<number, number>();
  const reservations = await db.select({ id: orderItems.variantId, quantity: sum(orderItems.quantity) }).from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.status, "pending"), inArray(orderItems.variantId, variantIds))).groupBy(orderItems.variantId);
  return new Map(reservations.map(({ id, quantity }) => [id, Number(quantity)]));
}

export const availableStock = (stock: number, reserved?: number) => Math.max(0, stock - (reserved ?? 0));

// Drizzle drops column qualifiers in SELECT expressions on a single table.
// Preserve them in the correlated subquery because all three tables have an id.
const qualified = (column: AnyColumn) => sql`${sql.identifier(getTableName(column.table))}.${sql.identifier(column.name)}`;

export const availableStockColumn = sql<number>`greatest(0, cast(${qualified(productVariants.stock)} as signed) - coalesce((
  select sum(${qualified(orderItems.quantity)}) from ${orderItems}
  inner join ${orders} on ${qualified(orders.id)} = ${qualified(orderItems.orderId)}
  where ${qualified(orderItems.variantId)} = ${qualified(productVariants.id)} and ${qualified(orders.status)} = 'pending'
), 0))`.mapWith(Number);
