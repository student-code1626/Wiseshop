import { and, asc, count, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  addresses, cartItems, notifications, orderItems, orders, payments, productVariants, shipments, shippingRates, vouchers,
} from "@/db/schema";
import { groupCart, isAvailable, lockCart, readCart, readDirectItem } from "./cart";
import { courierLabel, shippingCity } from "@/lib/shipping-city";
import { demoPaymentPrefix, midtransEndpoints } from "./payment-mode";
import { checkoutTotals } from "@/lib/checkout-offers";
import { activeOffers, memberBenefits, voucherOrderStates } from "./membership";
import { paymentWindowMinutes, type PaymentMethod } from "@/lib/payment-methods";
import type { CheckoutSelection } from "@/lib/checkout-input";

export class CheckoutError extends Error {}

function selectedItems(userId: string, selection: CheckoutSelection, db: Parameters<typeof readCart>[1]) {
  return selection.kind === "cart" ? readCart(userId, db, selection.variantIds)
    : readDirectItem(selection.variantId, selection.quantity, db);
}

export async function checkoutOptions(userId: string, selection: CheckoutSelection) {
  const db = getDb();
  const [basket, savedAddresses] = await Promise.all([
    selectedItems(userId, selection, db),
    db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(addresses.id),
  ]);
  const destinations = new Set(savedAddresses.map((address) => shippingCity(address.city)));
  const [rates, offers, member] = await Promise.all([
    basket.length && destinations.size ? db.select().from(shippingRates).where(
      inArray(shippingRates.originCity, [...new Set(basket.map((line) => line.city))]),
    ).orderBy(shippingRates.fee) : [],
    activeOffers([...new Set(basket.map((line) => line.storeId))]),
    memberBenefits(userId),
  ]);
  return { groups: groupCart(basket), addresses: savedAddresses,
    rates: rates.filter((rate) => destinations.has(shippingCity(rate.destinationCity)))
      .map((rate) => ({ ...rate, courier: courierLabel(rate.courier) })), offers, member };
}

type ShopSelection = { rateId: number; voucherCode: string };
type CheckoutConfirmation = { requestId: string; quantities: Map<number, number>; total: number; cashback: number };

export function placeOrder(userId: string, addressId: number, items: CheckoutSelection, selection: Map<number, ShopSelection>,
  mode: "midtrans" | "demo", confirmation: CheckoutConfirmation, method: PaymentMethod) {
  return getDb().transaction(async (tx) => {
    const cartId = await lockCart(tx, userId);
    const liveReference = confirmation.requestId;
    const demoReference = demoPaymentPrefix + liveReference;
    const reference = mode === "demo" ? demoReference : liveReference;
    const previous = await tx.select({ id: orders.id }).from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.checkoutRequestId, liveReference))).orderBy(asc(orders.id));
    if (previous.length) return previous.map(({ id }) => id);

    const variantIds = items.kind === "cart" ? items.variantIds : [items.variantId];
    await tx.select({ id: productVariants.id }).from(productVariants)
      .where(inArray(productVariants.id, variantIds)).orderBy(asc(productVariants.id)).for("update");
    const lines = await selectedItems(userId, items, tx);
    if (lines.length !== variantIds.length || lines.length !== confirmation.quantities.size
      || lines.some((line) => !confirmation.quantities.has(line.variantId))) {
      throw new CheckoutError("Barang yang dipilih berubah. Periksa kembali pilihanmu.");
    }
    const currentLines = lines.map((line) => ({ ...line, quantity: confirmation.quantities.get(line.variantId)! }));
    if (currentLines.some((line) => !isAvailable(line)
      || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99
      || line.quantity > line.stock)) {
      throw new CheckoutError("Stok berubah. Periksa kembali keranjang.");
    }
    const [address] = await tx.select().from(addresses)
      .where(and(eq(addresses.userId, userId), eq(addresses.id, addressId)));
    if (!address) throw new CheckoutError("Pilih alamat pengiriman yang tersimpan.");
    const groups = groupCart(currentLines);
    if (groups.length !== selection.size || groups.some(([line]) => !selection.has(line.storeId))) {
      throw new CheckoutError("Isi pilihan pengiriman untuk setiap toko.");
    }
    const allSelections = [...selection.values()];
    const rates = await tx.select().from(shippingRates).where(inArray(
      shippingRates.id, [...new Set(allSelections.map(({ rateId }) => rateId))],
    ));
    const codes = [...new Set(allSelections.map(({ voucherCode }) => voucherCode).filter(Boolean))];
    const offers = codes.length ? await tx.select().from(vouchers).where(inArray(vouchers.code, codes))
      .orderBy(vouchers.id).for("update") : [];
    const tier = offers.some((offer) => offer.memberTier > 0) ? (await memberBenefits(userId, tx)).tier : 0;
    const usage = new Map<number, number>();
    const now = new Date();
    const breakdown = [];
    for (const group of groups) {
      const { storeId, city } = group[0];
      const choice = selection.get(storeId)!;
      const rate = rates.find((entry) => entry.id === choice.rateId
        && shippingCity(entry.originCity) === shippingCity(city)
        && shippingCity(entry.destinationCity) === shippingCity(address.city));
      if (!rate) throw new CheckoutError("Tarif kurir tidak tersedia untuk alamat ini.");
      const subtotal = group.reduce((total, line) => total + line.quantity * line.price, 0);
      const voucher = offers.find((offer) => offer.code.toUpperCase() === choice.voucherCode);
      if (choice.voucherCode) {
        if (!voucher || !voucher.isActive || (voucher.storeId !== null && voucher.storeId !== storeId)
          || now < voucher.startsAt || now >= voucher.endsAt || subtotal < voucher.minimumSubtotal || tier < voucher.memberTier) {
          throw new CheckoutError("Voucher tidak berlaku untuk salah satu toko.");
        }
        if (voucher.usageLimit !== null) {
          let used = usage.get(voucher.id);
          if (used === undefined) {
            const [result] = await tx.select({ total: count() }).from(orders)
              .where(and(eq(orders.voucherId, voucher.id),
                inArray(orders.status, voucherOrderStates)));
            used = result.total;
          }
          if (used >= voucher.usageLimit) throw new CheckoutError("Kuota voucher sudah habis.");
          usage.set(voucher.id, used + 1);
        }
      }
      breakdown.push({ group, storeId, rate, voucherId: voucher?.id, ...checkoutTotals(subtotal, rate.fee, voucher) });
    }
    const amount = breakdown.reduce((total, entry) => total + entry.total, 0);
    if (amount !== confirmation.total
      || breakdown.reduce((total, entry) => total + entry.cashback, 0) !== confirmation.cashback) {
      throw new CheckoutError("Total atau cashback berubah. Periksa kembali ringkasan pesanan.");
    }
    if (breakdown.some(({ subtotal, total }) => !Number.isInteger(total) || total < 1
      || total > 4_294_967_295 || subtotal > 4_294_967_295)) {
      throw new CheckoutError("Total salah satu pesanan berada di luar batas pembayaran.");
    }
    const shippingAddress = {
      recipient: address.recipient, phone: address.phone, province: address.province, city: address.city,
      district: address.district, village: address.village ?? undefined, postalCode: address.postalCode, streetAddress: address.streetAddress,
    };
    const created: number[] = [];
    for (const entry of breakdown) {
      const [payment] = await tx.insert(payments).values({
        userId, reference: `${reference}-${entry.storeId}`, amount: entry.total,
        environment: mode === "demo" ? "demo" : midtransEndpoints().merchant,
        method: method === "snap" ? null : method,
        expiresAt: new Date(now.getTime() + paymentWindowMinutes * 60_000),
      }).$returningId();
      const [order] = await tx.insert(orders).values({
        userId, paymentId: payment.id, storeId: entry.storeId, voucherId: entry.voucherId, checkoutRequestId: liveReference,
        subtotal: entry.subtotal, discount: entry.discount, shippingFee: entry.shipping - entry.shippingDiscount,
        shippingDiscount: entry.shippingDiscount, cashback: entry.cashback, total: entry.total, shippingAddress,
      }).$returningId();
      created.push(order.id);
      await tx.insert(orderItems).values(entry.group.map((line) => ({
        orderId: order.id, variantId: line.variantId, productName: line.name, variantName: line.variant,
        unitPrice: line.price, quantity: line.quantity,
      })));
      await tx.insert(shipments).values({ orderId: order.id, courier: courierLabel(entry.rate.courier) });
      await tx.insert(notifications).values({
        userId, title: "Pesanan menunggu pembayaran", body: "Selesaikan pembayaran sebelum batas waktu berakhir.",
        href: `/pesanan/${order.id}/bayar`,
      });
    }
    if (items.kind === "cart") {
      for (const line of lines) {
        const remaining = line.quantity - confirmation.quantities.get(line.variantId)!;
        const key = and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, line.variantId));
        if (remaining > 0) await tx.update(cartItems).set({ quantity: remaining }).where(key);
        else await tx.delete(cartItems).where(key);
      }
    }
    return created;
  }, { isolationLevel: "read committed" });
}
