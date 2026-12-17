import { randomUUID } from "node:crypto";
import { and, asc, count, eq, inArray, sum } from "drizzle-orm";
import { getDb } from "@/db";
import {
  addresses, cartItems, notifications, orderItems, orders, payments, productVariants, shipments, shippingRates, vouchers,
} from "@/db/schema";
import { groupCart, isAvailable, lockCart, readCart } from "./cart";
import { shippingCity } from "@/lib/shipping-city";
import { demoPaymentPrefix } from "./payment-mode";

export class CheckoutError extends Error {}

export async function checkoutOptions(userId: string) {
  const db = getDb();
  const [basket, savedAddresses] = await Promise.all([
    readCart(userId),
    db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(addresses.id),
  ]);
  const destinations = new Set(savedAddresses.map((address) => shippingCity(address.city)));
  const rates = basket.length && destinations.size ? await db.select().from(shippingRates).where(
    inArray(shippingRates.originCity, [...new Set(basket.map((line) => line.city))]),
  ).orderBy(shippingRates.fee) : [];
  return { groups: groupCart(basket), addresses: savedAddresses,
    rates: rates.filter((rate) => destinations.has(shippingCity(rate.destinationCity))) };
}

type ShopSelection = { rateId: number; voucherCode: string };

export function placeOrder(userId: string, addressId: number, selection: Map<number, ShopSelection>, mode: "midtrans" | "demo" = "midtrans") {
  return getDb().transaction(async (tx) => {
    const cartId = await lockCart(tx, userId);
    const lines = await readCart(userId, tx);
    if (!lines.length) throw new CheckoutError("Keranjang kosong.");
    const variantIds = lines.map((line) => line.variantId);
    await tx.select({ id: productVariants.id }).from(productVariants)
      .where(inArray(productVariants.id, variantIds)).orderBy(asc(productVariants.id)).for("update");
    const currentLines = await readCart(userId, tx);
    const reserved = await tx.select({ variantId: orderItems.variantId, quantity: sum(orderItems.quantity) })
      .from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(eq(orders.status, "pending"), inArray(orderItems.variantId, variantIds)))
      .groupBy(orderItems.variantId);
    const reservations = new Map(reserved.map((row) => [row.variantId, Number(row.quantity)]));
    if (currentLines.length !== lines.length || currentLines.some((line) => !isAvailable(line)
      || line.quantity > line.stock - (reservations.get(line.variantId) ?? 0))) {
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
      let discount = 0;
      const voucher = offers.find((offer) => offer.code.toUpperCase() === choice.voucherCode);
      if (choice.voucherCode) {
        if (!voucher || !voucher.isActive || (voucher.storeId !== null && voucher.storeId !== storeId)
          || now < voucher.startsAt || now >= voucher.endsAt || subtotal < voucher.minimumSubtotal) {
          throw new CheckoutError("Voucher tidak berlaku untuk salah satu toko.");
        }
        if (voucher.usageLimit !== null) {
          let used = usage.get(voucher.id);
          if (used === undefined) {
            const [result] = await tx.select({ total: count() }).from(orders)
              .where(and(eq(orders.voucherId, voucher.id),
                inArray(orders.status, ["pending", "paid", "processing", "shipped", "delivered", "completed"])));
            used = result.total;
          }
          if (used >= voucher.usageLimit) throw new CheckoutError("Kuota voucher sudah habis.");
          usage.set(voucher.id, used + 1);
        }
        const nominal = voucher.discountType === "fixed" ? voucher.discountValue : Math.floor(subtotal * voucher.discountValue / 100);
        discount = Math.min(subtotal, nominal, voucher.maximumDiscount ?? subtotal);
      }
      breakdown.push({ group, storeId, rate, subtotal, discount, voucherId: voucher?.id, total: subtotal + rate.fee - discount });
    }
    const amount = breakdown.reduce((total, entry) => total + entry.total, 0);
    if (!Number.isInteger(amount) || amount < 1 || amount > 4_294_967_295
      || breakdown.some(({ subtotal }) => subtotal > 4_294_967_295)) {
      throw new CheckoutError("Total pesanan berada di luar batas pembayaran.");
    }
    const [payment] = await tx.insert(payments).values({
      userId, reference: (mode === "demo" ? demoPaymentPrefix : "") + randomUUID(), amount,
      expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
    }).$returningId();
    const shippingAddress = {
      recipient: address.recipient, phone: address.phone, province: address.province, city: address.city,
      district: address.district, village: address.village ?? undefined, postalCode: address.postalCode, streetAddress: address.streetAddress,
    };
    const created: number[] = [];
    for (const entry of breakdown) {
      const [order] = await tx.insert(orders).values({
        userId, paymentId: payment.id, storeId: entry.storeId, voucherId: entry.voucherId,
        subtotal: entry.subtotal, discount: entry.discount, shippingFee: entry.rate.fee, total: entry.total, shippingAddress,
      }).$returningId();
      created.push(order.id);
      await tx.insert(orderItems).values(entry.group.map((line) => ({
        orderId: order.id, variantId: line.variantId, productName: line.name, variantName: line.variant,
        unitPrice: line.price, quantity: line.quantity,
      })));
      await tx.insert(shipments).values({ orderId: order.id, courier: entry.rate.courier });
    }
    await tx.delete(cartItems).where(eq(cartItems.cartId, cartId));
    await tx.insert(notifications).values({
      userId, title: "Pesanan menunggu pembayaran", body: "Selesaikan pembayaran sebelum batas waktu berakhir.",
      href: `/pesanan/${created[0]}/bayar`,
    });
    return created[0];
  }, { isolationLevel: "read committed" });
}
