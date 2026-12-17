"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { submitCheckout } from "@/app/(storefront)/checkout/actions";
import { Button, Input, Select } from "@/components/ui/controls";
import { formatRupiah } from "@/lib/utils";
import { shippingCity } from "@/lib/shipping-city";
import type { checkoutOptions } from "@/server/checkout";

type CheckoutOptions = Awaited<ReturnType<typeof checkoutOptions>>;

function CheckoutButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending || disabled}>{pending ? "Membuat pesanan…" : "Buat Pesanan"}</Button>;
}

export function CheckoutForm({ addresses, groups, rates, mode }: CheckoutOptions & { mode: "demo" | "midtrans" | null }) {
  const [addressId, setAddressId] = useState<number | undefined>((addresses.find((address) => address.isDefault) ?? addresses[0])?.id);
  const address = addresses.find((entry) => entry.id === addressId);
  function ratesFor(city: string) {
    return address ? rates.filter((rate) => shippingCity(rate.originCity) === shippingCity(city)
      && shippingCity(rate.destinationCity) === shippingCity(address.city)) : [];
  }
  const hasRates = groups.every(([line]) => ratesFor(line.city).length > 0);
  const subtotal = groups.flat().reduce((total, line) => total + line.quantity * line.price, 0);
  return <form action={submitCheckout} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
    <div className="grid gap-4">
      <section className="grid gap-3 rounded-card border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-section font-bold">Alamat Pengiriman</h2>
          <Link className="font-bold text-brand-dark" href="/akun/alamat?lanjut=checkout">{address ? "Kelola Alamat" : "Tambah Alamat"}</Link>
        </div>
        {address ? <label className="grid gap-1 text-sm">Kirim ke
          <Select name="addressId" value={addressId} onChange={(event) => setAddressId(Number(event.target.value))}>
            {addresses.map((entry) => <option key={entry.id} value={entry.id}>{entry.label} · {entry.recipient} · {entry.city}</option>)}
          </Select>
        </label> : <p>Tambahkan alamat pengiriman untuk melanjutkan.</p>}
      </section>
      {groups.map((group) => {
        const { storeId, store, city } = group[0];
        const options = ratesFor(city);
        return <section key={storeId} className="grid gap-3 rounded-card border border-border bg-card p-4">
          <h2 className="font-heading text-section font-bold">{store}</h2>
          <ul className="grid gap-2 border-b border-border pb-3">
            {group.map((line) => <li key={line.variantId} className="flex flex-wrap justify-between gap-2 text-sm">
              <span>{line.name} · {line.variant} × {line.quantity}</span>
              <strong>{formatRupiah(line.price * line.quantity)}</strong>
            </li>)}
          </ul>
          <label className="grid gap-1 text-sm">Kurir
            <Select key={addressId} name={`rate-${storeId}`} required disabled={!options.length}>
              {options.length ? options.map((entry) => <option key={entry.id} value={entry.id}>{entry.courier} · {formatRupiah(entry.fee)}</option>)
                : <option value="">{address ? "Tarif belum tersedia untuk alamat ini" : "Pilih alamat terlebih dahulu"}</option>}
            </Select>
          </label>
          <label className="grid gap-1 text-sm">Kode voucher
            <Input name={`voucher-${storeId}`} maxLength={80} />
          </label>
        </section>;
      })}
    </div>
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Ringkasan Pesanan</h2>
      <p className="flex justify-between gap-2">Subtotal <strong>{formatRupiah(subtotal)}</strong></p>
      <p className="text-sm text-muted-foreground">Total setelah ongkir dan voucher akan muncul di halaman pembayaran.</p>
      {mode === "demo" && <p className="text-sm text-muted-foreground">Pembayaran simulasi lokal. Tidak ada transaksi uang.</p>}
      {!mode && <p role="status" className="text-sm text-muted-foreground">Pembayaran belum dikonfigurasi.</p>}
      {address && !hasRates && <p role="status" className="text-sm text-muted-foreground">Pilih alamat yang memiliki tarif untuk semua toko.</p>}
      <CheckoutButton disabled={!address || !hasRates || !mode} />
    </section>
  </form>;
}
