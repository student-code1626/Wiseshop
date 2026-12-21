import assert from "node:assert/strict";
import { after, test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { cancelBuyerPayment, changeBuyerPaymentMethod, createSnapToken, manageBankPayment, syncPayment } from "@/server/payment";
import { createPaymentFixture } from "./payment-fixture";

const simulator = "https://simulator.sandbox.midtrans.com";
const pending = { order: "pending", payment: "pending", stock: 4 };

async function simulateBniPayment(virtualAccount: string, amount: number) {
  const cookies = new Map<string, string>();
  async function request(path: "index" | "inquiry" | "payment", body?: URLSearchParams) {
    const response = await fetch(`${simulator}/bni/va/${path}`, {
      method: body ? "POST" : "GET", body, redirect: "error", signal: AbortSignal.timeout(10_000),
      headers: { Origin: simulator, Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; ") },
    });
    assert(response.ok, `BNI Sandbox ${path} returned HTTP ${response.status}.`);
    for (const header of response.headers.getSetCookie()) {
      const [cookie] = header.split(";");
      const split = cookie.indexOf("=");
      if (split > 0) cookies.set(cookie.slice(0, split), cookie.slice(split + 1));
    }
    return response;
  }

  await (await request("index")).text();
  const html = await (await request("inquiry", new URLSearchParams({ va_number: virtualAccount }))).text();
  const form = (html.match(/<form\b[^>]*>[\s\S]*?<\/form>/gi) ?? [])
    .find((element) => /^<form\b[^>]*\baction=["']payment["']/i.test(element));
  assert(form, "BNI Sandbox did not return its payment confirmation form.");

  function field(name: string) {
    const input = [...form!.matchAll(/<input\b[^>]*>/gi)]
      .find(([tag]) => tag.includes(`name="${name}"`) || tag.includes(`name='${name}'`))?.[0];
    return input?.match(/\bvalue=["']([^"']*)["']/i)?.[1];
  }

  const confirmedVa = field("va_number");
  const total = field("total_amount");
  assert(confirmedVa && confirmedVa === virtualAccount, "The simulator confirmed a different virtual account.");
  assert(total && Number(total.replaceAll(",", "")) === amount, "The simulator confirmed a different amount.");
  await (await request("payment", new URLSearchParams({ va_number: confirmedVa, total_amount: total }))).text();
}

after(() => {
  if (process.env.MIDTRANS_SERVER_KEY?.startsWith("SB-Mid-server-")) return getDb().$client.end();
});

test("Midtrans Sandbox: sesi Snap tanpa kanal dapat ditutup sebelum beralih ke VA", async (test) => {
  assert(process.env.MIDTRANS_SERVER_KEY?.startsWith("SB-Mid-server-"), "Configure a Midtrans Sandbox Server Key.");
  const fixture = await createPaymentFixture(test);
  const [entry] = await fixture.checkout();
  const db = getDb();
  const paymentId = entry.payment.id;
  const read = async () => (await db.select().from(payments).where(eq(payments.id, paymentId)))[0];
  await db.update(payments).set({ expiresAt: new Date(Date.now() + 7 * 60_000) }).where(eq(payments.id, paymentId));
  await changeBuyerPaymentMethod(paymentId, fixture.buyerId, entry.payment.reference, null);
  assert(await createSnapToken(paymentId, fixture.buyerId), "Sandbox did not issue a Snap token.");
  const snap = await read();
  await changeBuyerPaymentMethod(paymentId, fixture.buyerId, snap.reference, "bni");
  const updated = await read();
  assert.equal(updated.method, "bni");
  assert.notEqual(updated.reference, snap.reference);
  assert.equal(updated.snapToken, null);
  assert.deepEqual(updated.expiresAt, snap.expiresAt);
});

test("Midtrans Sandbox BNI: pembayaran satu pesanan dan pembatalan pesanan lain", async (test) => {
  assert(process.env.MIDTRANS_SERVER_KEY?.startsWith("SB-Mid-server-"), "Configure a Midtrans Sandbox Server Key.");
  const fixture = await createPaymentFixture(test);
  const [toPay, toCancel] = await fixture.checkout();

  await test.test("simulator BNI melunasi pesanan pertama saja", async () => {
    assert(await manageBankPayment(toPay.payment.id, fixture.buyerId), "Sandbox did not issue the test VA.");
    const [payment] = await getDb().select().from(payments).where(eq(payments.id, toPay.payment.id));
    assert(payment.paymentCode && /^\d+$/.test(payment.paymentCode), "A valid BNI test VA is required.");
    await simulateBniPayment(payment.paymentCode, payment.amount);

    for (let attempt = 0; attempt < 10; attempt++) {
      await syncPayment(payment.reference);
      const current = await fixture.state(toPay.order.id, payment.id, toPay.variantId);
      if (current.payment === "paid") break;
      await wait(1_000);
    }
    assert.deepEqual(await fixture.state(toPay.order.id, payment.id, toPay.variantId), {
      order: "paid", payment: "paid", stock: 3,
    });
    assert.deepEqual(await fixture.state(toCancel.order.id, toCancel.payment.id, toCancel.variantId), pending);
  });

  await test.test("Midtrans membatalkan pesanan kedua tanpa mengubah pesanan pertama", async () => {
    // Limit the lifespan of the test VA if the Sandbox key cannot cancel it.
    await getDb().update(payments).set({ expiresAt: new Date(Date.now() + 5 * 60_000) }).where(eq(payments.id, toCancel.payment.id));
    assert(await manageBankPayment(toCancel.payment.id, fixture.buyerId), "Sandbox did not issue the test VA.");
    const firstBefore = await fixture.state(toPay.order.id, toPay.payment.id, toPay.variantId);
    try {
      await cancelBuyerPayment(toCancel.payment.id, fixture.buyerId);
    } catch (error) {
      assert.deepEqual(await fixture.state(toCancel.order.id, toCancel.payment.id, toCancel.variantId), pending);
      throw new Error(`Sandbox cancellation ${toCancel.payment.reference} was not confirmed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
    assert.deepEqual(await fixture.state(toCancel.order.id, toCancel.payment.id, toCancel.variantId), {
      order: "cancelled", payment: "cancelled", stock: 4,
    });
    assert.deepEqual(await fixture.state(toPay.order.id, toPay.payment.id, toPay.variantId), firstBefore);
  });
});
