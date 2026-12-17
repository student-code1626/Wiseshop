"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { submitCheckout } from "@/app/(storefront)/checkout/actions";
import { Button, Input, Select } from "@/components/ui/controls";
import { formatRupiah } from "@/lib/utils";
import type { checkoutOptions } from "@/server/checkout";

type CheckoutOptions = Awaited<ReturnType<typeof checkoutOptions>>;

function CheckoutButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending || disabled}>{pending ? "Membuat pesanan…" : "Buat Pesanan"}</Button>;
}

export function CheckoutForm({ addresses, groups, rates }: CheckoutOptions) {
  const [addressId, setAddressId] = useState<number | undefined>((addresses.find((address) => address.isDefault) ?? addresses[0])?.id);
  const address = addresses.find((entry) => entry.id === addressId);
  const hasRates = address && groups.every(([line]) => rates.some((rate) => rate.originCity === line.city && rate.destinationCity === address.city));
  const subtotal = groups.flat().reduce((total, line) => total + line.quantity * line.price, 0);
  return <form action={submitCheckout} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
    <div className="grid gap-4">
      <section className="grid gap-3 rounded-card border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-section font-bold">Alamat Pengiriman</h2>
          <Link className="font-bold text-brand-dark" href="/akun/alamat">Kelola Alamat</Link>
        </div>
        {address ? <label className="grid gap-1 text-sm">Kirim ke
          <Select name="addressId" value={addressId} onChange={(event) => setAddressId(Number(event.target.value))}>
            {addresses.map((entry) => <option key={entry.id} value={entry.id}>{entry.label} · {entry.recipient} · {entry.city}</option>)}
          </Select>
        </label> : <p>Tambahkan alamat pengiriman untuk melanjutkan.</p>}
      </section>
      {groups.map((group) => {
        const { storeId, store, city } = group[0];
        const options = rates.filter((rate) => rate.originCity === city && rate.destinationCity === address?.city);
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
                : <option value="">Tarif belum tersedia untuk alamat ini</option>}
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
      <CheckoutButton disabled={!hasRates} />
    </section>
  </form>;
}
