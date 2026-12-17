import { createHash, timingSafeEqual } from "node:crypto";
import { and, asc, eq, gt, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { notifications, orderItems, orders, payments, products, productVariants } from "@/db/schema";
import { demoPaymentsEnabled, isDemoPayment } from "./payment-mode";

const snap = "https://app.sandbox.midtrans.com";
const core = "https://api.sandbox.midtrans.com";
const transactionStatus = z.object({
  order_id: z.string().max(64),
  status_code: z.string(),
  gross_amount: z.string().regex(/^\d{1,10}(?:\.0{1,2})?$/),
  transaction_status: z.string(),
  fraud_status: z.string().optional(),
});
export const notificationInput = transactionStatus.extend({ signature_key: z.string().regex(/^[\da-f]{128}$/i) });

function serverKey() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error("Midtrans Sandbox is not configured.");
  return key;
}

function gateway(url: string, payload?: object) {
  return fetch(url, {
    method: payload ? "POST" : "GET",
    headers: {
      Authorization: "Basic " + Buffer.from(serverKey() + ":").toString("base64"),
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
}

export function validNotification(payload: z.infer<typeof notificationInput>) {
  const signatureSecret = process.env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim() || serverKey();
  const expected = createHash("sha512")
    .update(payload.order_id + payload.status_code + payload.gross_amount + signatureSecret).digest();
  return timingSafeEqual(expected, Buffer.from(payload.signature_key, "hex"));
}

export function createSnapToken(paymentId: number, userId: string) {
  return getDb().transaction(async (tx) => {
    const [payment] = await tx.select().from(payments)
      .where(and(eq(payments.id, paymentId), eq(payments.userId, userId))).for("update");
    if (!payment || isDemoPayment(payment.reference) || payment.status !== "pending" || !payment.expiresAt) return null;
    const remaining = Math.floor((payment.expiresAt.getTime() - Date.now()) / 60_000);
    if (remaining <= 0) return null;
    if (payment.snapToken) return payment.snapToken;
    if (remaining < 5) return null;
    const startTime = payment.createdAt.toISOString().slice(0, 19).replace("T", " ") + " +0000";
    const response = await gateway(snap + "/snap/v1/transactions", {
      transaction_details: { order_id: payment.reference, gross_amount: payment.amount },
      expiry: { start_time: startTime, unit: "minutes", duration: 60 },
      page_expiry: { unit: "minutes", duration: remaining },
    });
    if (!response.ok) throw new Error("Midtrans rejected the Snap transaction.");
    const { token } = z.object({ token: z.string().min(1).max(255) }).parse(await response.json());
    await tx.update(payments).set({ snapToken: token }).where(eq(payments.id, payment.id));
    return token;
  });
}

export async function syncPayment(reference: string) {
  const endpoint = core + "/v2/" + encodeURIComponent(reference);
  const [knownPayment] = await getDb().select().from(payments).where(eq(payments.reference, reference));
  if (!knownPayment || knownPayment.status !== "pending") return;
  const expired = knownPayment.expiresAt && knownPayment.expiresAt.getTime() <= Date.now();
  if (isDemoPayment(reference)) {
    if (expired) await applyPaymentStatus(reference, knownPayment.amount, "expired");
    return;
  }
  const response = await gateway(endpoint + "/status");
  const raw: unknown = await response.json();
  const code = z.object({ status_code: z.string() }).safeParse(raw);
  if (code.success && code.data.status_code === "404") {
    if (expired && knownPayment.expiresAt && Date.now() - knownPayment.expiresAt.getTime() >= 5 * 60_000) {
      await applyPaymentStatus(reference, knownPayment.amount, "expired");
    }
    return;
  }
  if (!response.ok) throw new Error("Midtrans status check failed.");
  const status = transactionStatus.parse(raw);
  if (status.order_id !== reference) throw new Error("Unexpected payment reference.");
  if (expired && status.transaction_status === "pending") {
    await gateway(endpoint + "/expire", {});
    const latest = await gateway(endpoint + "/status");
    if (!latest.ok) throw new Error("Midtrans expiry check failed.");
    return applyGatewayStatus(reference, transactionStatus.parse(await latest.json()));
  }
  return applyGatewayStatus(reference, status);
}

function applyGatewayStatus(reference: string, status: z.infer<typeof transactionStatus>) {
  if (status.order_id !== reference) throw new Error("Unexpected payment reference.");
  const amount = Number(status.gross_amount);
  if (status.transaction_status === "settlement"
    || (status.transaction_status === "capture" && status.fraud_status === "accept")) {
    return applyPaymentStatus(reference, amount, "paid");
  }
  const terminal: Record<string, "expired" | "failed" | "cancelled"> = {
    expire: "expired", deny: "failed", failure: "failed", cancel: "cancelled",
  };
  if (Object.hasOwn(terminal, status.transaction_status)) return applyPaymentStatus(reference, amount, terminal[status.transaction_status]);
}

export function completeDemoPayment(payment: Pick<typeof payments.$inferSelect, "reference" | "amount">) {
  if (!demoPaymentsEnabled() || !isDemoPayment(payment.reference)) throw new Error("Demo payment unavailable.");
  return applyPaymentStatus(payment.reference, payment.amount, "paid");
}

function applyPaymentStatus(reference: string, amount: number, requestedStatus: "paid" | "expired" | "failed" | "cancelled") {
  return getDb().transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.reference, reference)).for("update");
    if (!payment || payment.status !== "pending") return;
    if (amount !== payment.amount) throw new Error("Payment amount does not match the order.");
    const status = isDemoPayment(reference) && (!payment.expiresAt || payment.expiresAt.getTime() <= Date.now())
      ? "expired" : requestedStatus;
    const related = await tx.select({ id: orders.id }).from(orders)
      .where(and(eq(orders.paymentId, payment.id), eq(orders.status, "pending")));
    if (!related.length) throw new Error("Payment has no pending orders.");
    const ids = related.map(({ id }) => id);
    if (status === "paid") {
      const items = await tx.select().from(orderItems).where(inArray(orderItems.orderId, ids)).orderBy(asc(orderItems.variantId));
      for (const item of items) {
        const [variant] = await tx.select().from(productVariants).where(eq(productVariants.id, item.variantId)).for("update");
        if (!variant || variant.stock < item.quantity) throw new Error("Insufficient reserved stock.");
        await tx.update(productVariants).set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
          .where(eq(productVariants.id, item.variantId));
        await tx.update(products).set({ soldCount: sql`${products.soldCount} + ${item.quantity}` })
          .where(eq(products.id, variant.productId));
      }
    }
    await tx.update(payments).set({ status, paidAt: status === "paid" ? new Date() : null }).where(eq(payments.id, payment.id));
    await tx.update(orders).set({ status: status === "paid" ? "paid" : "cancelled" }).where(inArray(orders.id, ids));
    await tx.insert(notifications).values(related.map((order) => ({
      userId: payment.userId,
      title: status === "paid" ? "Pembayaran diterima" : "Pesanan dibatalkan",
      body: status === "paid" ? "Penjual dapat mulai memproses pesanan." : "Pembayaran gagal, dibatalkan, atau kedaluwarsa.",
      href: `/pesanan/${order.id}`,
    })));
  });
}

export async function updateExpiredPayments() {
  if (!process.env.DATABASE_URL) return;
  let cursor = 0;
  while (true) {
    const batch = await getDb().select({ id: payments.id, reference: payments.reference }).from(payments).where(and(
      eq(payments.status, "pending"), isNotNull(payments.expiresAt), lte(payments.expiresAt, new Date()), gt(payments.id, cursor),
    )).orderBy(payments.id).limit(20);
    if (!batch.length) return;
    for (const payment of batch) {
      try {
        if (isDemoPayment(payment.reference) || process.env.MIDTRANS_SERVER_KEY) await syncPayment(payment.reference);
      } catch (error) {
        console.error("WiseShop payment reconciliation failed", payment.reference, error instanceof Error ? error.message : "Unknown error");
      }
      cursor = payment.id;
    }
  }
}
