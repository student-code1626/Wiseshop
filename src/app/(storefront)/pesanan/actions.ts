"use server";

import { and, eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { notifications, orderReturns, orders, shipments } from "@/db/schema";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { getOrder, reviewOrderItem } from "@/server/orders";
import { cancelBuyerPayment, changeBuyerPaymentMethod, completeDemoPayment, createSnapToken, manageBankPayment, PaymentPermissionDenied, syncPayment } from "@/server/payment";
import { bankPaymentMethod } from "@/lib/payment-methods";
import { demoPaymentsEnabled, isDemoPayment } from "@/server/payment-mode";

export async function payDemoOrder(orderId: number) {
  const user = await requireUser();
  const parsed = checkoutId.safeParse(orderId);
  if (!parsed.success || !demoPaymentsEnabled()) notFound();
  const order = await getOrder(user.id, parsed.data);
  if (!order || !isDemoPayment(order.payment.reference)) notFound();
  const path = `/pesanan/${order.order.id}/bayar`;
  try {
    await completeDemoPayment(order.payment);
  } catch {
    redirect(path + "?status=gagal-demo");
  }
  redirect(path);
}

export async function startPayment(orderId: number) {
  const user = await requireUser();
  const parsed = checkoutId.safeParse(orderId);
  if (!parsed.success) notFound();
  const order = await getOrder(user.id, parsed.data);
  if (!order) notFound();
  try {
    return await createSnapToken(order.payment.id, user.id);
  } catch {
    return null;
  }
}

export async function refreshPayment(orderId: number) {
  const user = await requireUser();
  const parsed = checkoutId.safeParse(orderId);
  if (!parsed.success) notFound();
  const order = await getOrder(user.id, parsed.data);
  if (!order) notFound();
  try {
    await syncPayment(order.payment.reference);
  } catch {
    redirect(`/pesanan/${parsed.data}/bayar?status=gagal`);
  }
  redirect(`/pesanan/${parsed.data}/bayar`);
}

export async function cancelOrderPayment(orderId: number) {
  const user = await requireUser();
  const parsed = checkoutId.safeParse(orderId);
  if (!parsed.success) notFound();
  const order = await getOrder(user.id, parsed.data);
  if (!order) notFound();
  const path = `/pesanan/${parsed.data}/bayar`;
  try {
    await cancelBuyerPayment(order.payment.id, user.id);
  } catch (error) {
    redirect(path + (error instanceof PaymentPermissionDenied ? "?status=izin-midtrans" : "?status=gagal-batal"));
  }
  redirect(path);
}

export async function updatePaymentMethod(orderId: number, formData: FormData) {
  const user = await requireUser();
  const parsed = checkoutId.safeParse(orderId);
  if (!parsed.success) notFound();
  const order = await getOrder(user.id, parsed.data);
  if (!order) notFound();
  const path = `/pesanan/${parsed.data}/bayar`;
  const raw = formData.get("method");
  const method = bankPaymentMethod.safeParse(raw).data;
  const reference = formData.get("reference");
  if (raw !== null && (typeof reference !== "string" || (!method && (raw !== "snap" || !process.env.MIDTRANS_CLIENT_KEY)))) {
    redirect(path + "?status=metode");
  }
  let result;
  try {
    if (raw !== null && typeof reference === "string") {
      result = await changeBuyerPaymentMethod(order.payment.id, user.id, reference, method ?? null);
    } else {
      await manageBankPayment(order.payment.id, user.id);
    }
  } catch (error) {
    redirect(path + (error instanceof PaymentPermissionDenied ? "?status=izin-midtrans" : raw === null ? "?status=kode" : "?status=metode-tidak-berubah"));
  }
  if (result === "too-late") redirect(path + "?status=waktu-metode");
  redirect(path);
}

export async function finishOrder(formData: FormData) {
  const user = await requireUser();
  const id = checkoutId.safeParse(formData.get("id"));
  if (!id.success) notFound();
  await getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(and(
      eq(orders.id, id.data), eq(orders.userId, user.id), inArray(orders.status, ["shipped", "delivered"]),
    )).for("update");
    if (!order) return;
    const [retur] = await tx.select({ status: orderReturns.status }).from(orderReturns)
      .where(eq(orderReturns.orderId, order.id)).for("update");
    if (retur && retur.status !== "rejected") return;
    await tx.update(orders).set({ status: "completed" }).where(eq(orders.id, order.id));
    await tx.update(shipments).set({ status: "delivered", deliveredAt: new Date() }).where(and(
      eq(shipments.orderId, order.id), eq(shipments.status, "shipped"),
    ));
    await tx.insert(notifications).values({
      userId: user.id, title: "Pesanan selesai", body: "Anda dapat memberi ulasan untuk barang yang diterima.",
      href: `/pesanan/${order.id}`,
    });
  });
  redirect(`/pesanan/${id.data}`);
}

export async function submitReview(formData: FormData) {
  const user = await requireUser();
  const order = checkoutId.safeParse(formData.get("id"));
  if (!order.success) notFound();
  const input = z.object({
    itemId: checkoutId, rating: z.coerce.number().int().min(1).max(5), body: z.string().trim().min(3).max(1200),
  }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect(`/pesanan/${order.data}?status=ulasan`);
  await reviewOrderItem(user.id, order.data, input.data.itemId, input.data.rating, input.data.body);
  redirect(`/pesanan/${order.data}`);
}
