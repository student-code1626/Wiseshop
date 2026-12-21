import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { and, asc, eq, gt, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { notifications, orderItems, orders, payments, products, productVariants } from "@/db/schema";
import { demoPaymentsEnabled, isDemoPayment, midtransEndpoints } from "./payment-mode";
import { paymentWindowMinutes, type BankPaymentMethod } from "@/lib/payment-methods";

const { snap, core, merchant } = midtransEndpoints();
const statusCode = z.object({ status_code: z.string() });
const transactionStatus = z.object({
  order_id: z.string().max(64),
  status_code: z.string(),
  gross_amount: z.string().regex(/^\d{1,10}(?:\.0{1,2})?$/),
  transaction_status: z.string(),
  fraud_status: z.string().optional(),
});
const bankStatus = transactionStatus.extend({
  va_numbers: z.array(z.object({ bank: z.string(), va_number: z.string().regex(/^\d{1,32}$/) })).optional(),
  biller_code: z.string().regex(/^\d{1,32}$/).optional().catch(undefined),
  bill_key: z.string().regex(/^\d{1,32}$/).optional().catch(undefined),
  permata_va_number: z.string().regex(/^\d{1,32}$/).optional().catch(undefined),
  payment_code: z.string().regex(/^[a-z0-9-]{1,32}$/i).optional().catch(undefined),
});
export const notificationInput = transactionStatus.extend({ signature_key: z.string().regex(/^[\da-f]{128}$/i) });
export class PaymentChangeUnavailable extends Error {}
export class PaymentPermissionDenied extends PaymentChangeUnavailable {}

function requirePaymentEnvironment(payment: Pick<Payment, "environment">) {
  if (payment.environment !== merchant) throw new PaymentChangeUnavailable("This payment belongs to a different Midtrans environment.");
}

function midtransExpiryStart(expiresAt: Date) {
  const startInWib = new Date(expiresAt.getTime() - paymentWindowMinutes * 60_000 + 7 * 60 * 60_000);
  return startInWib.toISOString().slice(0, 19).replace("T", " ") + " +0700";
}

function serverKey() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error("Midtrans Sandbox is not configured.");
  if (merchant === "production" && key.startsWith("SB-")) throw new Error("A Sandbox key cannot be used in production.");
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
    if (!payment || payment.method || isDemoPayment(payment.reference) || payment.status !== "pending" || !payment.expiresAt) return null;
    requirePaymentEnvironment(payment);
    const remaining = Math.floor((payment.expiresAt.getTime() - Date.now()) / 60_000);
    if (remaining <= 0) return null;
    if (payment.snapToken) return payment.snapToken;
    if (remaining < 5) return null;
    const response = await gateway(snap + "/snap/v1/transactions", {
      transaction_details: { order_id: payment.reference, gross_amount: payment.amount },
      expiry: { start_time: midtransExpiryStart(payment.expiresAt), unit: "minutes", duration: paymentWindowMinutes },
      page_expiry: { unit: "minutes", duration: remaining },
    });
    if (!response.ok) throw new Error("Midtrans rejected the Snap transaction.");
    const { token } = z.object({ token: z.string().min(1).max(255) }).parse(await response.json());
    await tx.update(payments).set({ snapToken: token }).where(eq(payments.id, payment.id));
    return token;
  });
}

async function bankTransaction(reference: string) {
  const response = await gateway(core + "/v2/" + encodeURIComponent(reference) + "/status");
  const raw: unknown = await response.json();
  if ((response.ok || response.status === 404) && z.object({ status_code: z.literal("404") }).safeParse(raw).success) return null;
  if (!response.ok) throw new Error("Gagal memeriksa kode pembayaran.");
  const status = bankStatus.parse(raw);
  if (status.order_id !== reference) throw new Error("Referensi gateway tidak cocok.");
  return status;
}

export async function readSnapPaymentCodes(payment: Pick<Payment, "reference" | "amount" | "snapToken" | "status" | "environment">) {
  if (payment.status !== "pending" || !payment.snapToken) return [];
  requirePaymentEnvironment(payment);
  const status = await bankTransaction(payment.reference);
  if (status?.transaction_status !== "pending" || Number(status.gross_amount) !== payment.amount) return [];
  return [
    ...(status.va_numbers ?? []).map(({ bank, va_number }) => ({ label: `Virtual Account ${bank.toUpperCase()}`, code: va_number })),
    ...(status.permata_va_number ? [{ label: "Virtual Account Permata", code: status.permata_va_number }] : []),
    ...(status.biller_code ? [{ label: "Kode Perusahaan Mandiri", code: status.biller_code }] : []),
    ...(status.bill_key ? [{ label: "Nomor Tagihan Mandiri", code: status.bill_key }] : []),
    ...(status.payment_code ? [{ label: "Kode Pembayaran", code: status.payment_code }] : []),
  ];
}

export async function manageBankPayment(paymentId: number, userId: string): Promise<boolean> {
  const result = await getDb().transaction(async (tx) => {
    const [payment] = await tx.select().from(payments)
      .where(and(eq(payments.id, paymentId), eq(payments.userId, userId))).for("update");
    if (!payment || payment.status !== "pending" || !payment.method || payment.method === "local"
      || isDemoPayment(payment.reference) || !payment.expiresAt) return null;
    requirePaymentEnvironment(payment);
    if (payment.expiresAt.getTime() - Date.now() < 60_000) return null;
    const method = payment.method;
    if (payment.paymentCode) return { ready: true };

    const old = await bankTransaction(payment.reference);
    if (old && Number(old.gross_amount) !== payment.amount) throw new Error("Nominal gateway tidak cocok.");
    if (old && old.transaction_status !== "pending") return { sync: payment.reference };

    let status = old;
    if (!status) {
      const response = await gateway(core + "/v2/charge", {
        payment_type: "bank_transfer", bank_transfer: { bank: method },
        transaction_details: { order_id: payment.reference, gross_amount: payment.amount },
        custom_expiry: { order_time: midtransExpiryStart(payment.expiresAt), expiry_duration: paymentWindowMinutes, unit: "minute" },
      });
      if (!response.ok) throw new Error("Gateway menolak pembuatan kode pembayaran.");
      status = bankStatus.parse(await response.json());
    }
    if (status.order_id !== payment.reference || Number(status.gross_amount) !== payment.amount) {
      throw new Error("Rincian kode pembayaran tidak cocok.");
    }
    if (status.transaction_status !== "pending") return { sync: payment.reference };
    const code = status.va_numbers?.find(({ bank }) => bank === method)?.va_number;
    if (!code) throw new Error("Gateway tidak mengembalikan kode pembayaran.");
    await tx.update(payments).set({ paymentCode: code }).where(eq(payments.id, payment.id));
    return { ready: true };
  });
  if (result?.sync) await syncPayment(result.sync);
  return Boolean(result?.ready);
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
  requirePaymentEnvironment(knownPayment);
  const response = await gateway(endpoint + "/status");
  const raw: unknown = await response.json();
  const code = statusCode.safeParse(raw);
  if ((response.ok || response.status === 404) && code.success && code.data.status_code === "404") {
    if (expired && !knownPayment.paymentCode) {
      await applyPaymentStatus(reference, knownPayment.amount, "expired");
    }
    return;
  }
  if (!response.ok) throw new Error("Midtrans status check failed.");
  const status = transactionStatus.parse(raw);
  if (status.order_id !== reference) throw new Error("Unexpected payment reference.");
  if (expired && status.transaction_status === "pending") {
    if (Number(status.gross_amount) !== knownPayment.amount) throw new Error("Payment amount does not match the order.");
    const expiration = await gateway(endpoint + "/expire", {});
    const latest = await gateway(endpoint + "/status");
    if (!latest.ok) throw new Error("Midtrans expiry check failed.");
    const confirmed = transactionStatus.parse(await latest.json());
    if (confirmed.transaction_status === "pending" && !expiration.ok) {
      throw new Error(`Midtrans could not expire the payment (HTTP ${expiration.status}).`);
    }
    return applyGatewayStatus(reference, confirmed);
  }
  return applyGatewayStatus(reference, status);
}

type Payment = typeof payments.$inferSelect;
type PaymentTransaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
type FinalPaymentStatus = "paid" | "expired" | "failed" | "cancelled";

function gatewayOutcome(status: z.infer<typeof transactionStatus>): FinalPaymentStatus | undefined {
  if (status.transaction_status === "settlement"
    || (status.transaction_status === "capture" && status.fraud_status === "accept")) {
    return "paid";
  }
  const terminal: Record<string, "expired" | "failed" | "cancelled"> = {
    expire: "expired", deny: "failed", failure: "failed", cancel: "cancelled",
  };
  if (Object.hasOwn(terminal, status.transaction_status)) return terminal[status.transaction_status];
}

function applyGatewayStatus(reference: string, status: z.infer<typeof transactionStatus>) {
  if (status.order_id !== reference) throw new Error("Unexpected payment reference.");
  const outcome = gatewayOutcome(status);
  if (outcome) return applyPaymentStatus(reference, Number(status.gross_amount), outcome);
}

export function cancelBuyerPayment(paymentId: number, userId: string) {
  return getDb().transaction(async (tx) => {
    const [payment] = await tx.select().from(payments)
      .where(and(eq(payments.id, paymentId), eq(payments.userId, userId))).for("update");
    if (!payment || payment.status !== "pending") return;
    const outcome = isDemoPayment(payment.reference) ? "cancelled" : await closePaymentAttempt(payment);
    await applyLockedPaymentStatus(tx, payment, payment.amount, outcome);
  });
}

export function changeBuyerPaymentMethod(paymentId: number, userId: string, reference: string, method: BankPaymentMethod | null) {
  return getDb().transaction(async (tx) => {
    const [payment] = await tx.select().from(payments)
      .where(and(eq(payments.id, paymentId), eq(payments.userId, userId))).for("update");
    if (!payment || payment.status !== "pending" || payment.reference !== reference) return;
    if (payment.method === "local" || isDemoPayment(reference)) return;
    if (method && method === payment.method) return;
    const remaining = (payment.expiresAt?.getTime() ?? 0) - Date.now();
    if (remaining < (method ? 60_000 : 5 * 60_000)) return "too-late";
    const outcome = await closePaymentAttempt(payment);
    if (outcome === "paid") {
      await applyLockedPaymentStatus(tx, payment, payment.amount, outcome);
      return;
    }
    await tx.update(payments).set({
      method, paymentCode: null, snapToken: null, reference: randomUUID(),
    }).where(eq(payments.id, payment.id));
  });
}

async function closePaymentAttempt(payment: Payment): Promise<FinalPaymentStatus> {
  requirePaymentEnvironment(payment);
  const { reference, snapToken, amount } = payment;
  let current = await bankTransaction(reference);
  if (!current && snapToken) {
    const closed = await gateway(snap + "/snap/v1/transactions/" + encodeURIComponent(snapToken) + "/cancel", {});
    const result: unknown = await closed.json();
    const cancelled = (closed.ok && z.object({ canceled_at: z.string() }).safeParse(result).success)
      || (closed.status >= 400 && closed.status < 500 && z.object({
        error_messages: z.array(z.string()),
      }).safeParse(result).data?.error_messages.includes("token already canceled"));
    current = await bankTransaction(reference);
    if (!current && !cancelled) throw new PaymentChangeUnavailable("Midtrans did not confirm closing the Snap session.");
  }
  if (!current) {
    if (payment.paymentCode) throw new PaymentChangeUnavailable("Midtrans did not confirm the status of the payment code.");
    return "cancelled";
  }

  if (Number(current.gross_amount) !== amount) throw new Error("Payment amount does not match the order.");
  if (current.transaction_status === "pending") {
    const response = await gateway(core + "/v2/" + encodeURIComponent(reference) + "/cancel", {});
    current = await bankTransaction(reference);
    if (response.status === 403 && current?.transaction_status === "pending") {
      throw new PaymentPermissionDenied("Midtrans rejected the payment cancellation.");
    }
  }
  const outcome = current && gatewayOutcome(current);
  if (!current || !outcome) throw new PaymentChangeUnavailable("The payment cancellation could not be confirmed.");
  if (Number(current.gross_amount) !== amount) throw new Error("Payment amount does not match the order.");
  return outcome;
}

const refundStatus = transactionStatus.extend({
  payment_type: z.string(),
  transaction_id: z.string().max(64).optional(),
  refunds: z.array(z.object({
    refund_key: z.string(), refund_amount: z.coerce.number(), bank_confirmed_at: z.string().nullable().optional(),
  })).optional(),
});
const refundableChannels = new Set(["credit_card", "gopay", "shopeepay", "dana", "ovo", "qris", "kredivo", "akulaku"]);

export async function readRefundStatus(payment: Pick<Payment, "reference" | "amount" | "environment">) {
  requirePaymentEnvironment(payment);
  const response = await gateway(core + "/v2/" + encodeURIComponent(payment.reference) + "/status");
  if (!response.ok) throw new Error("Midtrans refund status could not be verified.");
  const status = refundStatus.parse(await response.json());
  if (status.order_id !== payment.reference || Number(status.gross_amount) !== payment.amount) {
    throw new Error("Refund reference or amount does not match.");
  }
  return status;
}

export function confirmedRefund(status: Awaited<ReturnType<typeof readRefundStatus>>, key: string, amount: number) {
  return status.transaction_status === "refund" && !!status.refunds?.some((entry) =>
    entry.refund_key === key && entry.refund_amount === amount && Boolean(entry.bank_confirmed_at));
}

export function canRequestMidtransRefund(status: Awaited<ReturnType<typeof readRefundStatus>>) {
  return refundableChannels.has(status.payment_type) && gatewayOutcome(status) === "paid";
}

export async function sendMidtransRefund(reference: string, amount: number, refundKey: string) {
  const response = await gateway(core + "/v2/" + encodeURIComponent(reference) + "/refund", {
    refund_key: refundKey, amount, reason: "Retur WiseShop disetujui",
  });
  const result = statusCode.safeParse(await response.json());
  if (response.status === 403 || result.data?.status_code === "403") {
    throw new PaymentPermissionDenied("Midtrans denied refund permission.");
  }
  if (!result.success || !["200", "202", "406"].includes(result.data.status_code)) {
    throw new Error("Midtrans did not accept the refund.");
  }
}

export function completeDemoPayment(payment: Pick<typeof payments.$inferSelect, "reference" | "amount">) {
  if (!demoPaymentsEnabled() || !isDemoPayment(payment.reference)) throw new Error("Demo payment unavailable.");
  return applyPaymentStatus(payment.reference, payment.amount, "paid");
}

function applyPaymentStatus(reference: string, amount: number, requestedStatus: FinalPaymentStatus) {
  return getDb().transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.reference, reference)).for("update");
    if (!payment || payment.status !== "pending") return;
    await applyLockedPaymentStatus(tx, payment, amount, requestedStatus);
  });
}

async function applyLockedPaymentStatus(tx: PaymentTransaction, payment: Payment, amount: number, requestedStatus: FinalPaymentStatus) {
  if (amount !== payment.amount) throw new Error("Payment amount does not match the order.");
  const status = isDemoPayment(payment.reference) && (!payment.expiresAt || payment.expiresAt.getTime() <= Date.now())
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
