import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { notifications, orderReturns, orders, payments, sellerPayouts, stores } from "@/db/schema";

type Database = ReturnType<typeof getDb>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Payout = typeof sellerPayouts.$inferSelect;
export const payoutLabels = { requested: "Menunggu persetujuan", processing: "Sedang diproses", paid: "Ditransfer", rejected: "Ditolak" } as const;

export async function payoutBalance(storeId: number, db: Database | Transaction = getDb()) {
  const [sales, history] = await Promise.all([
    db.select({ id: orders.id, subtotal: orders.subtotal, discount: orders.discount, returned: orderReturns.status,
      environment: payments.environment }).from(orders).innerJoin(payments, eq(payments.id, orders.paymentId))
      .leftJoin(orderReturns, eq(orderReturns.orderId, orders.id))
      .where(and(eq(orders.storeId, storeId), eq(orders.status, "completed"), eq(payments.status, "paid")))
      .orderBy(desc(orders.id)),
    db.select().from(sellerPayouts).where(eq(sellerPayouts.storeId, storeId)).orderBy(desc(sellerPayouts.id)),
  ]);
  const eligible = sales.filter(({ environment }) => environment === "production");
  const paid = history.filter(({ status }) => status === "paid").reduce((total, entry) => total + entry.amount, 0);
  const held = history.filter(({ status }) => status === "requested" || status === "processing")
    .reduce((total, entry) => total + entry.amount, 0);
  const net = eligible.filter(({ returned }) => !returned || returned === "rejected").reduce((total, entry) => total + entry.subtotal - entry.discount, 0);
  return { sales, history, paid, held, net, available: net - paid - held };
}

export function requestPayout(ownerId: string, input: Pick<Payout, "amount" | "bank" | "accountNumber" | "accountHolder">) {
  return getDb().transaction(async (tx) => {
    const [store] = await tx.select().from(stores).where(and(eq(stores.ownerId, ownerId), eq(stores.status, "approved"))).for("update");
    if (!store) return false;
    const balance = await payoutBalance(store.id, tx);
    if (input.amount < 1 || input.amount > balance.available || balance.held > 0) return false;
    await tx.insert(sellerPayouts).values({ storeId: store.id, ...input });
    return true;
  }, { isolationLevel: "read committed" });
}

export function listPayouts() {
  return getDb().select({ payout: sellerPayouts, store: stores.name }).from(sellerPayouts)
    .innerJoin(stores, eq(stores.id, sellerPayouts.storeId))
    .orderBy(sql`case when ${sellerPayouts.status} in ('requested', 'processing') then 0 else 1 end`, desc(sellerPayouts.id)).limit(100);
}

export function updatePayout(id: number, action: "approve" | "paid" | "reject", detail = "") {
  return getDb().transaction(async (tx) => {
    const [existing] = await tx.select({ storeId: sellerPayouts.storeId }).from(sellerPayouts).where(eq(sellerPayouts.id, id));
    if (!existing) return false;
    const [store] = await tx.select().from(stores).where(eq(stores.id, existing.storeId)).for("update");
    const allowed: Payout["status"][] = action === "approve" ? ["requested"] : action === "paid" ? ["processing"] : ["requested", "processing"];
    const [payout] = await tx.select().from(sellerPayouts).where(and(eq(sellerPayouts.id, id), inArray(sellerPayouts.status, allowed))).for("update");
    if (!store || !payout) return false;
    if (action === "approve" && (await payoutBalance(store.id, tx)).available < 0) return false;
    const status = action === "approve" ? "processing" : action === "paid" ? "paid" : "rejected";
    await tx.update(sellerPayouts).set({
      status, transferReference: action === "paid" ? detail : null, note: action === "reject" ? detail : null,
    }).where(eq(sellerPayouts.id, id));
    await tx.insert(notifications).values({
      userId: store.ownerId, title: `Pencairan #${id}`, body: payoutLabels[status], href: "/penjual/saldo",
    });
    return true;
  }, { isolationLevel: "read committed" });
}
