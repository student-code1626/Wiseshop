import { and, count, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "@/db";
import { notifications, orderReturns, orders, payments, stores, user } from "@/db/schema";
import { canRequestMidtransRefund, confirmedRefund, readRefundStatus, sendMidtransRefund } from "./payment";
import { isDemoPayment } from "./payment-mode";

export const returnLabels = {
  requested: "Menunggu pemeriksaan", approved: "Disetujui · refund belum dikonfirmasi",
  rejected: "Ditolak", refunded: "Dana dikembalikan",
} as const;

type Database = ReturnType<typeof getDb>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
const returnable = ["shipped", "delivered", "completed"] as const;

export async function encodeReturnEvidence(file: File) {
  if (file.size > 500_000) throw new Error("Image is too large.");
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16_000_000 });
  const metadata = await image.metadata();
  if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format)) throw new Error("Unsupported image.");
  return (await image.rotate().resize(960, 960, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()).toString("base64");
}

const fields = {
  orderId: orderReturns.orderId, reason: orderReturns.reason, hasEvidence: isNotNull(orderReturns.evidence).mapWith(Boolean),
  status: orderReturns.status, sellerNote: orderReturns.sellerNote, adminNote: orderReturns.adminNote,
  refundStartedAt: orderReturns.refundStartedAt, refundReference: orderReturns.refundReference,
};

export async function readOrderReturn(orderId: number) {
  const [entry] = await getDb().select(fields).from(orderReturns).where(eq(orderReturns.orderId, orderId));
  return entry;
}

export function listReturns(storeId?: number) {
  return getDb().select({ ...fields, store: stores.name, total: orders.total, buyer: user.name })
    .from(orderReturns).innerJoin(orders, eq(orders.id, orderReturns.orderId))
    .innerJoin(stores, eq(stores.id, orders.storeId)).innerJoin(user, eq(user.id, orders.userId))
    .where(storeId === undefined ? undefined : eq(orders.storeId, storeId)).orderBy(desc(orderReturns.updatedAt)).limit(100);
}

async function notify(tx: Transaction, order: Pick<typeof orders.$inferSelect, "id" | "userId">, body: string) {
  await tx.insert(notifications).values({ userId: order.userId, title: `Retur pesanan #${order.id}`, body, href: `/pesanan/${order.id}` });
}

export function requestReturn(buyerId: string, id: number, reason: string, evidence: string | null) {
  return getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(and(
      eq(orders.id, id), eq(orders.userId, buyerId), inArray(orders.status, returnable),
    ));
    if (!order) return false;
    await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, order.storeId)).for("update");
    await tx.select({ id: orders.id }).from(orders).where(eq(orders.id, id)).for("update");
    const [existing] = await tx.select({ id: orderReturns.orderId }).from(orderReturns).where(eq(orderReturns.orderId, id)).for("update");
    if (existing) return false;
    const [payment] = await tx.select({ status: payments.status }).from(payments).where(eq(payments.id, order.paymentId));
    if (payment?.status !== "paid") return false;
    await tx.insert(orderReturns).values({ orderId: id, reason, evidence });
    await notify(tx, order, "Pengajuan retur diterima untuk diperiksa.");
    return true;
  }, { isolationLevel: "read committed" });
}

export function respondToReturn(sellerId: string, id: number, sellerNote: string) {
  return getDb().transaction(async (tx) => {
    const [store] = await tx.select({ id: stores.id }).from(stores)
      .where(and(eq(stores.ownerId, sellerId), eq(stores.status, "approved"))).for("update");
    if (!store) return false;
    const [order] = await tx.select({ id: orders.id }).from(orders).where(and(eq(orders.id, id), eq(orders.storeId, store.id)));
    if (!order) return false;
    const [result] = await tx.update(orderReturns).set({ sellerNote }).where(and(
      eq(orderReturns.orderId, id), eq(orderReturns.status, "requested"),
    ));
    return result.affectedRows === 1;
  });
}

export function decideReturn(id: number, status: "approved" | "rejected", adminNote: string) {
  return getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id));
    if (!order) return false;
    await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, order.storeId)).for("update");
    const [result] = await tx.update(orderReturns).set({ status, adminNote }).where(and(
      eq(orderReturns.orderId, id), eq(orderReturns.status, "requested"),
    ));
    if (result.affectedRows !== 1) return false;
    await notify(tx, order, status === "approved" ? "Retur disetujui. Pengembalian dana menunggu konfirmasi." : "Pengajuan retur ditolak. Lihat catatan admin pada detail pesanan.");
    return true;
  }, { isolationLevel: "read committed" });
}

async function refundCandidate(id: number) {
  const [row] = await getDb().select({ order: orders, payment: payments, started: orderReturns.refundStartedAt })
    .from(orderReturns).innerJoin(orders, eq(orders.id, orderReturns.orderId)).innerJoin(payments, eq(payments.id, orders.paymentId))
    .where(and(eq(orderReturns.orderId, id), eq(orderReturns.status, "approved"), eq(payments.status, "paid")));
  return row;
}

const refundKey = (id: number) => `wiseshop-return-${id}`;

async function recordRefund(id: number, reference: string, online: boolean) {
  return getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id));
    if (!order) return false;
    await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, order.storeId)).for("update");
    const [entry] = await tx.select().from(orderReturns).where(eq(orderReturns.orderId, id)).for("update");
    if (entry?.status !== "approved" || Boolean(entry.refundStartedAt) !== online) return false;
    await tx.update(orderReturns).set({ status: "refunded", refundReference: reference, refundedAt: new Date() })
      .where(eq(orderReturns.orderId, id));
    await notify(tx, order, "Pengembalian dana pesanan sudah dikonfirmasi.");
    return true;
  }, { isolationLevel: "read committed" });
}

export async function confirmManualRefund(id: number, reference: string) {
  const candidate = await refundCandidate(id);
  if (!candidate || candidate.started || candidate.payment.environment !== "production") return false;
  return recordRefund(id, "transfer:" + reference, false);
}

export async function attemptOnlineRefund(id: number) {
  const candidate = await refundCandidate(id);
  if (!candidate || isDemoPayment(candidate.payment.reference)) return "unsupported";
  const { order, payment } = candidate;
  const [{ total }] = await getDb().select({ total: count() }).from(orders).where(eq(orders.paymentId, payment.id));
  if (total !== 1 || payment.amount !== order.total) return "unsupported";
  const key = refundKey(id);
  const current = await readRefundStatus(payment);
  if (candidate.started && confirmedRefund(current, key, payment.amount)) {
    return await recordRefund(id, key, true) ? "refunded" : "waiting";
  }
  if (!canRequestMidtransRefund(current) || current.refunds?.length) return candidate.started ? "waiting" : "unsupported";
  if (candidate.started && Date.now() - candidate.started.getTime() >= 7 * 24 * 60 * 60_000) return "waiting";
  const [updated] = await getDb().update(orderReturns).set({ refundStartedAt: new Date() }).where(and(
    eq(orderReturns.orderId, id), eq(orderReturns.status, "approved"), isNull(orderReturns.refundStartedAt),
  ));
  if (!candidate.started && updated.affectedRows !== 1) return "waiting";
  await sendMidtransRefund(current.transaction_id || payment.reference, payment.amount, key);
  return await reconcileOnlineRefund(payment.reference) ? "refunded" : "waiting";
}

export async function reconcileOnlineRefund(reference: string) {
  const [row] = await getDb().select({ id: orders.id, payment: payments })
    .from(payments).innerJoin(orders, eq(orders.paymentId, payments.id)).innerJoin(orderReturns, eq(orderReturns.orderId, orders.id))
    .where(and(eq(payments.reference, reference), eq(orderReturns.status, "approved"), isNotNull(orderReturns.refundStartedAt)));
  if (!row) return false;
  const status = await readRefundStatus(row.payment);
  if (!confirmedRefund(status, refundKey(row.id), row.payment.amount)) return false;
  return recordRefund(row.id, refundKey(row.id), true);
}
