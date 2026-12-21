"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/access";
import { cartQuantity, checkoutHref, checkoutId, readCheckoutSelection } from "@/lib/checkout-input";
import { CheckoutError, placeOrder } from "@/server/checkout";
import { paymentMode } from "@/server/payment-mode";
import { bankPaymentMethod, type PaymentMethod } from "@/lib/payment-methods";

const voucherInput = z.string().trim().toUpperCase().max(80);

export async function submitCheckout(formData: FormData) {
  const user = await requireUser();
  const items = readCheckoutSelection(formData.get("pilih"));
  const requestId = z.uuid().safeParse(formData.get("requestId"));
  if (!items || !requestId.success) redirect("/keranjang");
  const address = checkoutId.safeParse(formData.get("addressId"));
  function back(status: string): never {
    redirect(checkoutHref(items, { status, ...(address.success ? { alamat: String(address.data) } : {}) }));
  }
  if (!address.success) back("alamat");
  const mode = paymentMode();
  if (!mode) back("sandbox");
  const method = formData.get("method");
  const selectedBank = bankPaymentMethod.safeParse(method).data;
  const selectedMethod: PaymentMethod | undefined = mode === "demo"
    ? method === "local" ? "local" : undefined
    : method === "snap" && process.env.MIDTRANS_CLIENT_KEY ? "snap" : selectedBank;
  if (!selectedMethod) back("pembayaran");
  const selection = new Map<number, { rateId: number; voucherCode: string }>();
  const quantities = new Map<number, number>();
  for (const [name, value] of formData.entries()) {
    if (name.startsWith("quantity-")) {
      const variant = checkoutId.safeParse(name.slice(9));
      const quantity = cartQuantity.safeParse(value);
      if (!variant.success || !quantity.success || quantities.has(variant.data)) back("pilihan");
      quantities.set(variant.data, quantity.data);
      continue;
    }
    if (!name.startsWith("rate-")) continue;
    const store = checkoutId.safeParse(name.slice(5));
    const rate = checkoutId.safeParse(value);
    const voucher = voucherInput.safeParse(formData.get("voucher-" + name.slice(5)) ?? "");
    if (!store.success || !rate.success || !voucher.success || selection.has(store.data)) {
      back("pilihan");
    }
    selection.set(store.data, { rateId: rate.data, voucherCode: voucher.data });
  }
  const amount = z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
  const total = amount.safeParse(formData.get("total"));
  const cashback = amount.safeParse(formData.get("cashback"));
  if (!total.success || !cashback.success) back("pilihan");
  let orderIds: number[];
  try {
    orderIds = await placeOrder(user.id, address.data, items, selection, mode,
      { requestId: requestId.data, quantities, total: total.data, cashback: cashback.data }, selectedMethod);
  } catch (error) {
    if (error instanceof CheckoutError) back(error.message);
    throw error;
  }
  redirect(orderIds.length === 1 ? `/pesanan/${orderIds[0]}/bayar` : "/pesanan?status=belum-bayar&baru=1");
}
