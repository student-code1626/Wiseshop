"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { submitCheckout } from "@/app/(storefront)/checkout/actions";
import { Button, Input, Select } from "@/components/ui/controls";
import { checkoutTotals, memberTiers, offerLabel } from "@/lib/checkout-offers";
import { formatRupiah } from "@/lib/utils";
import { shippingCity } from "@/lib/shipping-city";
import type { checkoutOptions } from "@/server/checkout";

type CheckoutOptions = Awaited<ReturnType<typeof checkoutOptions>>;

function CheckoutButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending || disabled}>{pending ? "Membuat pesanan…" : "Buat Pesanan"}</Button>;
}

export function CheckoutForm({ addresses, groups, rates, offers, member, mode }: CheckoutOptions & { mode: "demo" | "midtrans" | null }) {
  const [addressId, setAddressId] = useState((addresses.find((address) => address.isDefault) ?? addresses[0])?.id);
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [couriers, setCouriers] = useState<Record<number, number>>({});
  const [codes, setCodes] = useState<Record<number, string>>({});
  const address = addresses.find((entry) => entry.id === addressId);
  const amountFor = (line: CheckoutOptions["groups"][number][number]) =>
    quantities[line.variantId] ?? String(Math.min(line.quantity, line.stock, 99));
  const shops = groups.map((items) => {
    const { storeId, store, city } = items[0];
    const options = address ? rates.filter((rate) => shippingCity(rate.originCity) === shippingCity(city)
      && shippingCity(rate.destinationCity) === shippingCity(address.city)) : [];
    const rate = options.find(({ id }) => id === couriers[storeId]) ?? options[0];
    const available = offers.filter((offer) => (offer.storeId === null || offer.storeId === storeId) && offer.memberTier <= member.tier);
    const selected = available.find(({ code }) => code.toUpperCase() === (codes[storeId] ?? "").trim().toUpperCase());
    const subtotal = items.reduce((sum, line) => sum + Number(amountFor(line)) * line.price, 0);
    const voucherError = codes[storeId]?.trim()
      ? !selected ? "Kode voucher tidak tersedia untuk toko atau level member ini."
        : subtotal < selected.minimumSubtotal ? "Minimal belanja " + formatRupiah(selected.minimumSubtotal) : ""
      : "";
    return { items, storeId, store, options, rate, available, voucherError,
      ...checkoutTotals(subtotal, rate?.fee ?? 0, voucherError ? undefined : selected) };
  });
  const summary = shops.reduce((sum, shop) => ({
    subtotal: sum.subtotal + shop.subtotal, shipping: sum.shipping + shop.shipping,
    shippingDiscount: sum.shippingDiscount + shop.shippingDiscount, discount: sum.discount + shop.discount,
    cashback: sum.cashback + shop.cashback, total: sum.total + shop.total,
  }), checkoutTotals(0, 0));
  const hasRates = shops.every((shop) => !!shop.rate);
  const validQuantities = groups.flat().every((line) => {
    const amount = Number(amountFor(line));
    return Number.isInteger(amount) && amount >= 1 && amount <= Math.min(line.stock, 99);
  });

  return <form action={submitCheckout} className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
    <input type="hidden" name="total" value={summary.total} />
    <input type="hidden" name="cashback" value={summary.cashback} />
    <div className="grid min-w-0 gap-4">
      <section className="grid min-w-0 gap-3 rounded-card border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-section font-bold">Alamat Pengiriman</h2>
          <Link className="font-bold text-brand-dark" href="/akun/alamat?lanjut=checkout">{address ? "Kelola Alamat" : "Tambah Alamat"}</Link>
        </div>
        {address ? <label className="grid min-w-0 gap-1 text-sm">Kirim ke
          <Select name="addressId" value={addressId} onChange={(event) => {
            setAddressId(Number(event.target.value));
            setCouriers({});
          }}>
            {addresses.map((entry) => <option key={entry.id} value={entry.id}>{entry.label} · {entry.recipient} · {entry.city}</option>)}
          </Select>
        </label> : <p>Tambahkan alamat pengiriman untuk melanjutkan.</p>}
      </section>
      {shops.map((shop) => <section key={shop.storeId} className="grid min-w-0 gap-3 rounded-card border border-border bg-card p-4">
        <h2 className="font-heading text-section font-bold">{shop.store}</h2>
        <ul className="grid gap-3 border-b border-border pb-3">
          {shop.items.map((line) => {
            const amount = Number(amountFor(line));
            const max = Math.min(line.stock, 99);
            const setAmount = (value: string) => setQuantities((previous) => ({ ...previous, [line.variantId]: value }));
            return <li key={line.variantId} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-3 text-sm">
              <Link href={`/produk/${line.slug}`} prefetch={false} aria-label={"Detail " + line.name} className="grid size-16 place-items-center overflow-hidden rounded-md border border-border bg-card">
                {line.image?.startsWith("/products/") && !line.image.includes("..")
                  ? <Image src={line.image} alt={line.name} width={64} height={64} className="size-full object-contain" />
                  : <span className="text-xs text-muted-foreground">Foto belum tersedia</span>}
              </Link>
              <div className="min-w-0 space-y-2">
                <Link href={`/produk/${line.slug}`} className="font-bold wrap-anywhere hover:underline">{line.name}</Link>
                <p className="text-muted-foreground">{line.variant} · {formatRupiah(line.price)} per unit</p>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div className="flex items-end gap-1">
                    <Button type="button" variant="outline" className="size-11 px-0" disabled={amount <= 1}
                      aria-label={"Kurangi jumlah " + line.name} onClick={() => setAmount(String(Math.max(1, amount - 1)))}>−</Button>
                    <label className="grid gap-1 text-xs">Jumlah
                      <Input name={`quantity-${line.variantId}`} type="number" className="w-16 px-2 text-center" min={1} max={max} required
                        aria-label={"Jumlah " + line.name} value={amountFor(line)} onChange={(event) => setAmount(event.target.value)} />
                    </label>
                    <Button type="button" variant="outline" className="size-11 px-0" disabled={amount >= max}
                      aria-label={"Tambah jumlah " + line.name} onClick={() => setAmount(String(Math.min(max, amount + 1)))}>+</Button>
                  </div>
                  <strong>{formatRupiah(amount * line.price)}</strong>
                </div>
              </div>
            </li>;
          })}
        </ul>
        <label className="grid min-w-0 gap-1 text-sm">Kurir
          <Select name={`rate-${shop.storeId}`} value={shop.rate?.id ?? ""} required disabled={!shop.options.length}
            onChange={(event) => setCouriers((previous) => ({ ...previous, [shop.storeId]: Number(event.target.value) }))}>
            {shop.options.length ? shop.options.map((rate) => <option key={rate.id} value={rate.id}>{rate.courier} · {formatRupiah(rate.fee)}</option>)
              : <option value="">{address ? "Tarif belum tersedia untuk alamat ini" : "Pilih alamat terlebih dahulu"}</option>}
          </Select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm">Voucher {shop.store}
          <Select aria-label={`Pilih voucher ${shop.store}`} value={codes[shop.storeId] ?? ""}
            onChange={(event) => setCodes((previous) => ({ ...previous, [shop.storeId]: event.target.value }))}>
            <option value="">Pilih voucher yang tersedia</option>
            {(codes[shop.storeId] && !shop.available.some((offer) => offer.code === codes[shop.storeId])) &&
              <option value={codes[shop.storeId]}>{codes[shop.storeId]}</option>}
            {shop.available.map((offer) => <option key={offer.id} value={offer.code}>{offer.code} · {offerLabel(offer)} · Min. {formatRupiah(offer.minimumSubtotal)}</option>)}
          </Select>
        </label>
        <label className="grid gap-1 text-sm">Kode voucher
          <Input name={`voucher-${shop.storeId}`} maxLength={80} value={codes[shop.storeId] ?? ""}
            onChange={(event) => setCodes((previous) => ({ ...previous, [shop.storeId]: event.target.value.toUpperCase() }))} />
        </label>
        {shop.voucherError && <p role="status" className="text-sm text-promo">{shop.voucherError}</p>}
        <p className="flex justify-between gap-2 border-t border-border pt-2 text-sm">Total toko <strong>{formatRupiah(shop.total)}</strong></p>
      </section>)}
    </div>
    <section className="grid min-w-0 gap-3 rounded-card border border-border bg-card p-4 lg:sticky lg:top-20">
      <h2 className="font-heading text-section font-bold">Ringkasan Pesanan</h2>
      <dl className="grid gap-2 text-sm tabular-nums" aria-live="polite">
        <div className="flex justify-between gap-2"><dt>Subtotal</dt><dd>{formatRupiah(summary.subtotal)}</dd></div>
        <div className="flex justify-between gap-2"><dt>Ongkir</dt><dd>{hasRates ? formatRupiah(summary.shipping) : "—"}</dd></div>
        {summary.discount > 0 && <div className="flex justify-between gap-2 text-brand-dark"><dt>Diskon belanja</dt><dd>−{formatRupiah(summary.discount)}</dd></div>}
        {summary.shippingDiscount > 0 && <div className="flex justify-between gap-2 text-brand-dark"><dt>Potongan ongkir</dt><dd>−{formatRupiah(summary.shippingDiscount)}</dd></div>}
        <div className="flex justify-between gap-2 border-t border-border pt-3 text-base font-bold">
          <dt>Total pembayaran</dt><dd data-checkout-total={summary.total}>{hasRates ? formatRupiah(summary.total) : "—"}</dd>
        </div>
        {summary.cashback > 0 && <div className="flex justify-between gap-2 text-brand-dark"><dt>Cashback setelah dibayar</dt><dd>{formatRupiah(summary.cashback)}</dd></div>}
      </dl>
      <Link href="/akun#member" className="text-sm font-bold text-brand-dark">Member {memberTiers[member.tier].name}</Link>
      {mode === "demo" && <p className="text-sm text-muted-foreground">Pembayaran simulasi lokal. Tidak ada transaksi uang.</p>}
      {!mode && <p role="status" className="text-sm text-muted-foreground">Pembayaran belum dikonfigurasi.</p>}
      {address && !hasRates && <p role="status" className="text-sm text-muted-foreground">Pilih alamat dengan tarif untuk semua toko.</p>}
      <CheckoutButton disabled={!address || !hasRates || !mode || !validQuantities || summary.total < 1 || shops.some(({ voucherError }) => !!voucherError)} />
    </section>
  </form>;
}
