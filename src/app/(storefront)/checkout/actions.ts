"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { CheckoutError, placeOrder } from "@/server/checkout";
import { paymentMode } from "@/server/payment-mode";

const voucherInput = z.string().trim().toUpperCase().max(80);

export async function submitCheckout(formData: FormData) {
  const user = await requireUser();
  const address = checkoutId.safeParse(formData.get("addressId"));
  if (!address.success) redirect("/checkout?status=alamat");
  const mode = paymentMode();
  if (!mode) redirect("/checkout?status=sandbox");
  const selection = new Map<number, { rateId: number; voucherCode: string }>();
  for (const [name, value] of formData.entries()) {
    if (!name.startsWith("rate-")) continue;
    const store = checkoutId.safeParse(name.slice(5));
    const rate = checkoutId.safeParse(value);
    const voucher = voucherInput.safeParse(formData.get("voucher-" + name.slice(5)) ?? "");
    if (!store.success || !rate.success || !voucher.success || selection.has(store.data)) {
      redirect("/checkout?status=pilihan");
    }
    selection.set(store.data, { rateId: rate.data, voucherCode: voucher.data });
  }
  let orderId: number;
  try {
    orderId = await placeOrder(user.id, address.data, selection, mode);
  } catch (error) {
    if (error instanceof CheckoutError) redirect("/checkout?status=" + encodeURIComponent(error.message));
    throw error;
  }
  redirect(`/pesanan/${orderId}/bayar`);
}
