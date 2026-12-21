import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { after, test, type TestContext } from "node:test";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { POST as midtransWebhook } from "@/app/api/pembayaran/midtrans/route";
import { getDb } from "@/db";
import { orders, payments, shipments } from "@/db/schema";
import { readDirectItem } from "@/server/cart";
import { cancelBuyerPayment, changeBuyerPaymentMethod, manageBankPayment, PaymentChangeUnavailable, syncPayment } from "@/server/payment";
import { getProduct } from "@/server/products";
import { payoutBalance, requestPayout, updatePayout } from "@/server/payouts";
import { attemptOnlineRefund, decideReturn, encodeReturnEvidence, readOrderReturn, requestReturn, respondToReturn } from "@/server/returns";
import { updateCourierTracking } from "@/server/tracking";
import { deleteWiseConversation, recordWiseQuestion, wiseHistory } from "@/server/wise-history";
import { createPaymentFixture } from "./payment-fixture";

const signatureKey = "wiseshop-payment-test-signature";
process.env.MIDTRANS_SERVER_KEY = "sandbox-test-only";
process.env.MIDTRANS_SIGNATURE_SECRET_KEY = signatureKey;

after(() => getDb().$client.end());

const pending = { order: "pending", payment: "pending", stock: 4 };

function mockMidtrans(test: TestContext, reference: string, amount: number) {
  const calls = { cancel: 0, status: 0 };
  const transaction = { status: "pending", cancelDenied: false, paidDuringCancel: false };
  test.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    assert.equal(url.origin, "https://api.sandbox.midtrans.com");
    assert(["/v2/charge", `/v2/${reference}/status`, `/v2/${reference}/cancel`].includes(url.pathname));
    if (url.pathname.endsWith("/status")) calls.status++;
    if (url.pathname.endsWith("/cancel")) {
      calls.cancel++;
      if (transaction.cancelDenied) return Response.json({}, { status: 403 });
      transaction.status = transaction.paidDuringCancel ? "settlement" : "cancel";
    }
    if (url.pathname === "/v2/charge") {
      assert.equal(init?.method, "POST");
      const request = JSON.parse(String(init.body));
      assert.deepEqual(request.transaction_details, { order_id: reference, gross_amount: amount });
    }
    return Response.json({
      order_id: reference, status_code: "201", gross_amount: `${amount}.00`,
      transaction_status: transaction.status, va_numbers: [{ bank: "bni", va_number: "80000001234" }],
    });
  });
  return { calls, transaction };
}

function notify(reference: string, amount: number, signed: boolean) {
  const gross = `${amount}.00`;
  const signature = createHash("sha512")
    .update(reference + "200" + gross + (signed ? signatureKey : "incorrect-test-key")).digest("hex");
  return midtransWebhook(new Request("http://localhost/api/pembayaran/midtrans", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      order_id: reference, status_code: "200", gross_amount: gross,
      signature_key: signature, transaction_status: "settlement",
    }),
  }));
}

test("webhook lunas hanya mengubah satu pesanan dan mengurangi stok sekali", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first, second] = await fixture.checkout();
  const { calls, transaction } = mockMidtrans(test, first.payment.reference, first.payment.amount);
  transaction.status = "settlement";

  assert.equal((await notify(first.payment.reference, first.payment.amount, false)).status, 403);
  assert.equal(calls.status, 0);
  assert.deepEqual(await fixture.state(first.order.id, first.payment.id, first.variantId), pending);
  for (let delivery = 0; delivery < 2; delivery++) {
    assert.equal((await notify(first.payment.reference, first.payment.amount, true)).status, 204);
  }
  assert.deepEqual(await fixture.state(first.order.id, first.payment.id, first.variantId), {
    order: "paid", payment: "paid", stock: 3,
  });
  assert.deepEqual(await fixture.state(second.order.id, second.payment.id, second.variantId), pending);
});

test("pembatalan dibatasi ke pemilik, status Midtrans, dan satu pesanan", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first, second] = await fixture.checkout();
  const { calls, transaction } = mockMidtrans(test, first.payment.reference, first.payment.amount);

  assert.equal(await manageBankPayment(first.payment.id, fixture.buyerId), true);
  await cancelBuyerPayment(first.payment.id, "bukan-pemilik");
  assert.equal(calls.cancel, 0);
  transaction.cancelDenied = true;
  await assert.rejects(cancelBuyerPayment(first.payment.id, fixture.buyerId), PaymentChangeUnavailable);
  assert.deepEqual(await fixture.state(first.order.id, first.payment.id, first.variantId), pending);

  transaction.cancelDenied = false;
  await cancelBuyerPayment(first.payment.id, fixture.buyerId);
  await cancelBuyerPayment(first.payment.id, fixture.buyerId);
  assert.equal(calls.cancel, 2);
  assert.deepEqual(await fixture.state(first.order.id, first.payment.id, first.variantId), {
    order: "cancelled", payment: "cancelled", stock: 4,
  });
  assert.deepEqual(await fixture.state(second.order.id, second.payment.id, second.variantId), pending);
});

test("pembayaran yang lunas saat pembatalan tetap tercatat lunas", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first, second] = await fixture.checkout();
  const { transaction } = mockMidtrans(test, first.payment.reference, first.payment.amount);
  transaction.paidDuringCancel = true;
  await cancelBuyerPayment(first.payment.id, fixture.buyerId);
  assert.deepEqual(await fixture.state(first.order.id, first.payment.id, first.variantId), {
    order: "paid", payment: "paid", stock: 3,
  });
  assert.deepEqual(await fixture.state(second.order.id, second.payment.id, second.variantId), pending);
});

test("ganti VA ke Snap hanya setelah kode lama dinonaktifkan", async (test) => {
  const fixture = await createPaymentFixture(test);
  const checkoutId = randomUUID();
  const [first, second] = await fixture.checkout(checkoutId);
  const { id, reference, amount, expiresAt } = first.payment;
  const { calls, transaction } = mockMidtrans(test, reference, amount);
  const readPayment = async () => (await getDb().select().from(payments).where(eq(payments.id, id)))[0];
  assert(await manageBankPayment(id, fixture.buyerId));
  const before = await readPayment();
  transaction.cancelDenied = true;
  await assert.rejects(changeBuyerPaymentMethod(id, fixture.buyerId, reference, null), PaymentChangeUnavailable);
  assert.deepEqual(await readPayment(), before);

  transaction.cancelDenied = false;
  await changeBuyerPaymentMethod(id, fixture.buyerId, reference, null);
  const changed = await readPayment();
  assert.notEqual(changed.reference, reference);
  assert.equal(changed.method, null);
  assert.equal(changed.paymentCode, null);
  assert.equal(changed.snapToken, null);
  assert.deepEqual(changed.expiresAt, expiresAt);
  assert.equal(changed.amount, amount);

  await changeBuyerPaymentMethod(id, fixture.buyerId, reference, "bri");
  assert.equal(calls.cancel, 2);
  assert.deepEqual(await readPayment(), changed);
  assert.deepEqual(await fixture.state(first.order.id, id, first.variantId), pending);
  assert.deepEqual(await fixture.state(second.order.id, second.payment.id, second.variantId), pending);
  const retry = await fixture.checkout(checkoutId);
  assert.deepEqual(retry.map(({ order }) => order.id), [first.order.id, second.order.id]);
});

test("ganti Snap ke VA menutup sesi Snap yang belum memiliki kanal", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first] = await fixture.checkout();
  const { id, reference } = first.payment;
  await getDb().update(payments).set({ method: null, snapToken: "test-token" }).where(eq(payments.id, id));
  const requests: string[] = [];
  test.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(`${init?.method} ${String(input)}`);
    if (init?.method === "POST") return Response.json({ canceled_at: new Date().toISOString() });
    return Response.json({ status_code: "404" }, { status: 404 });
  });
  await changeBuyerPaymentMethod(id, fixture.buyerId, reference, "bni");
  assert.deepEqual(requests, [
    `GET https://api.sandbox.midtrans.com/v2/${reference}/status`,
    "POST https://app.sandbox.midtrans.com/snap/v1/transactions/test-token/cancel",
    `GET https://api.sandbox.midtrans.com/v2/${reference}/status`,
  ]);
  const [payment] = await getDb().select().from(payments).where(eq(payments.id, id));
  assert.notEqual(payment.reference, reference);
  assert.equal(payment.method, "bni");
  assert.equal(payment.snapToken, null);
});

test("ganti metode tidak membuat tagihan baru jika pembayaran sudah lunas di Midtrans", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first] = await fixture.checkout();
  const { id, reference, amount } = first.payment;
  const { calls, transaction } = mockMidtrans(test, reference, amount);
  transaction.paidDuringCancel = true;
  await changeBuyerPaymentMethod(id, fixture.buyerId, reference, null);
  assert.equal(calls.cancel, 1);
  assert.deepEqual(await fixture.state(first.order.id, id, first.variantId), {
    order: "paid", payment: "paid", stock: 3,
  });
  const [payment] = await getDb().select().from(payments).where(eq(payments.id, id));
  assert.equal(payment.reference, reference);
  assert.equal(payment.method, "bni");
});

test("stok tersedia berkurang saat dipesan dan pulih setelah pembayaran ditutup", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first] = await fixture.checkout();
  mockMidtrans(test, first.payment.reference, first.payment.amount);
  const [reserved] = await readDirectItem(first.variantId, 1);
  assert.equal(reserved.stock, 3);
  assert.equal((await getProduct(reserved.slug))?.variants[0].stock, 3);
  await cancelBuyerPayment(first.payment.id, fixture.buyerId);
  assert.equal((await readDirectItem(first.variantId, 1))[0].stock, 4);
});

test("batas bayar menutup pesanan hanya setelah Midtrans mengonfirmasi kedaluwarsa", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first, second] = await fixture.checkout();
  const { id, amount, reference } = first.payment;
  await getDb().update(payments).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(payments.id, id));
  let allowExpiry = false;
  let state = "pending";
  test.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/expire")) {
      if (!allowExpiry) return Response.json({}, { status: 403 });
      state = "expire";
    }
    return Response.json({ order_id: reference, status_code: "200", gross_amount: `${amount}.00`, transaction_status: state });
  });
  await assert.rejects(syncPayment(reference), /HTTP 403/);
  assert.deepEqual(await fixture.state(first.order.id, id, first.variantId), pending);
  allowExpiry = true;
  await syncPayment(reference);
  assert.deepEqual(await fixture.state(first.order.id, id, first.variantId), { order: "cancelled", payment: "expired", stock: 4 });
  assert.deepEqual(await fixture.state(second.order.id, second.payment.id, second.variantId), pending);
});

test("retur dibatasi pemilik dan dana ditahan hingga provider mengonfirmasi refund", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first] = await fixture.checkout();
  const db = getDb();
  const id = first.order.id;
  await db.update(orders).set({ status: "completed" }).where(eq(orders.id, id));
  await db.update(payments).set({ status: "paid" }).where(eq(payments.id, first.payment.id));
  assert.equal(await requestReturn("other-buyer", id, "Barang datang dalam kondisi rusak", null), false);
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: "white" } }).png().toBuffer();
  const proof = await encodeReturnEvidence(new File([new Uint8Array(png)], "bukti.png", { type: "image/png" }));
  assert.equal(await requestReturn(fixture.buyerId, id, "Barang datang dalam kondisi rusak", proof), true);
  assert.equal((await readOrderReturn(id)).hasEvidence, true);
  assert.equal(await requestReturn(fixture.buyerId, id, "Permintaan ulang", null), false);
  assert.equal(await respondToReturn(fixture.sellerIds[1], id, "Jangan izinkan toko lain"), false);
  assert.equal(await respondToReturn(fixture.sellerIds[0], id, "Bukti sudah diperiksa"), true);
  assert.equal(await decideReturn(id, "approved", "Setujui berdasarkan bukti"), true);
  let started = false;
  let confirmed = false;
  let refundRequests = 0;
  test.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    assert.equal(url.origin, "https://api.sandbox.midtrans.com");
    if (url.pathname.endsWith("/refund")) {
      const body = JSON.parse(String(init?.body));
      assert.equal(body.refund_key, `wiseshop-return-${id}`);
      assert.equal(body.amount, first.payment.amount);
      refundRequests++;
      started = true;
      return Response.json({ status_code: "200" });
    }
    return Response.json({
      order_id: first.payment.reference, status_code: "200", gross_amount: String(first.payment.amount), payment_type: "qris",
      transaction_status: started ? "refund" : "settlement",
      refunds: started ? [{
        refund_key: `wiseshop-return-${id}`, refund_amount: String(first.payment.amount), ...(confirmed && { bank_confirmed_at: "2026-12-20T14:00:00+07:00" }),
      }] : [],
    });
  });
  assert.equal(await attemptOnlineRefund(id), "waiting");
  assert.equal((await readOrderReturn(id)).status, "approved");
  confirmed = true;
  assert.equal(await attemptOnlineRefund(id), "refunded");
  assert.equal((await readOrderReturn(id)).status, "refunded");
  assert.equal(refundRequests, 1);
});

test("rekonsiliasi pencairan mengabaikan Sandbox dan reservasi saldo aman saat permintaan bersamaan", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first] = await fixture.checkout();
  const db = getDb();
  const paymentId = first.payment.id;
  const storeId = first.order.storeId;
  await db.update(orders).set({ status: "completed" }).where(eq(orders.id, first.order.id));
  await db.update(payments).set({ status: "paid" }).where(eq(payments.id, paymentId));
  const details = { amount: 5_000, bank: "Bank uji", accountNumber: "123456789", accountHolder: "Penjual uji" };
  assert.equal(await requestPayout(fixture.sellerIds[0], details), false);
  await db.update(payments).set({ environment: "production" }).where(eq(payments.id, paymentId));
  assert.equal((await payoutBalance(storeId)).available, 10_000);
  const results = await Promise.all([requestPayout(fixture.sellerIds[0], details), requestPayout(fixture.sellerIds[0], details)]);
  assert.equal(results.filter(Boolean).length, 1);
  const reserved = await payoutBalance(storeId);
  assert.equal(reserved.available, 5_000);
  const [payout] = reserved.history;
  assert.equal(await updatePayout(payout.id, "paid", "TEST-TRANSFER-01"), false);
  assert.equal(await updatePayout(payout.id, "approve"), true);
  assert.equal(await updatePayout(payout.id, "paid", `TEST-TRANSFER-${payout.id}`), true);
  assert.equal((await payoutBalance(storeId)).paid, 5_000);
});

test("pelacakan kurir hanya untuk pemilik dan permintaan berulang memakai riwayat tersimpan", async (test) => {
  const fixture = await createPaymentFixture(test);
  const [first] = await fixture.checkout();
  const id = first.order.id;
  const db = getDb();
  const previousKey = process.env.BITESHIP_API_KEY;
  process.env.BITESHIP_API_KEY = "test-only";
  test.after(() => {
    if (previousKey === undefined) delete process.env.BITESHIP_API_KEY;
    else process.env.BITESHIP_API_KEY = previousKey;
  });
  await db.update(shipments).set({ courier: "JNE Reguler", trackingNumber: "QA123" }).where(eq(shipments.orderId, id));
  const mocked = test.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    assert.equal(String(input), "https://api.biteship.com/v1/trackings/QA123/couriers/jne");
    return Response.json({ success: true, waybill_id: "QA123", courier: { company: "jne" },
      history: [{ note: "Diterima kurir", updated_at: "2026-12-20T12:00:00+07:00" }] });
  });
  assert.equal(await updateCourierTracking("other-buyer", id), "unavailable");
  assert.equal(await updateCourierTracking(fixture.buyerId, id), "updated");
  assert.equal(await updateCourierTracking(fixture.buyerId, id), "recent");
  assert.equal(mocked.mock.callCount(), 1);
  const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, id));
  assert.deepEqual(shipment.courierHistory, [{ note: "Diterima kurir", at: "2026-12-20T05:00:00.000Z" }]);
});

test("pencarian riwayat WiseAI menemukan percakapan lama dan penghapusan tetap menjaga batas penggunaan", async (test) => {
  const fixture = await createPaymentFixture(test);
  const saved = await recordWiseQuestion(fixture.buyerId, "Cari laptop merah");
  assert.equal(saved.status, 200);
  if (saved.status !== 200) return;
  await recordWiseQuestion(fixture.buyerId, "Kata unik QA kedua", saved.id);
  assert.equal((await wiseHistory(fixture.buyerId, undefined, "unik QA")).conversations[0].id, saved.id);
  assert.equal(await deleteWiseConversation("other-buyer", saved.id), false);
  assert.equal(await deleteWiseConversation(fixture.buyerId, saved.id), true);
  assert.equal((await wiseHistory(fixture.buyerId, saved.id)).conversationId, undefined);
  assert.equal((await recordWiseQuestion(fixture.buyerId, "Lanjutkan", saved.id)).status, 404);
  for (let i = 0; i < 3; i++) assert.equal((await recordWiseQuestion(fixture.buyerId, "Percakapan baru")).status, 200);
  assert.equal((await recordWiseQuestion(fixture.buyerId, "Di luar batas")).status, 429);
});
