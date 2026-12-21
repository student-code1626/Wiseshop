"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { updateCartItem } from "@/app/(storefront)/cart-actions";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { checkoutItemLimit } from "@/lib/checkout-input";
import { formatRupiah } from "@/lib/utils";
import type { CartLine } from "@/server/cart";
import { QuantityStepper } from "./quantity-stepper";

function available(line: CartLine) {
  return line.variantActive && line.productStatus === "active" && line.storeStatus === "approved";
}

export function CartCheckout({ groups }: { groups: CartLine[][] }) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const running = useRef(false);
  const lines = groups.flat();
  const selected = lines.filter((line) => selectedIds.includes(line.variantId) && available(line) && line.stock >= line.quantity);
  const subtotal = selected.reduce((sum, line) => sum + line.price * line.quantity, 0);

  function update(line: CartLine, quantity: number, intent: "set" | "remove" = "set") {
    if (running.current || pending) return;
    running.current = true;
    setError("");
    startTransition(async () => {
      try {
        const saved = await updateCartItem(line.variantId, quantity, intent);
        if (!saved) setError("Jumlah melebihi stok atau barang sudah tidak tersedia.");
        else if (intent === "remove") setSelectedIds((ids) => ids.filter((id) => id !== line.variantId));
      } catch {
        setError("Perubahan belum dapat dikonfirmasi. Muat ulang keranjang sebelum mencoba lagi.");
      } finally {
        running.current = false;
      }
    });
  }

  return <div className="grid gap-3 sm:gap-4">
    {error && <p role="alert" className="text-sm text-promo">{error}</p>}
    {groups.map((group) => <section key={group[0].storeId} className="overflow-hidden rounded-card border border-border bg-card">
      <h2 className="flex items-center gap-2 bg-brand-tint/75 px-4 py-3 font-heading text-section font-bold">
        <Icon name="storefront" className="text-brand-dark" />{group[0].store}
      </h2>
      {group.map((line) => {
        const eligible = available(line) && line.stock >= line.quantity;
        return <div key={line.variantId} className="grid grid-cols-[1.25rem_4rem_minmax(0,1fr)] items-start gap-2 border-t border-border p-3 sm:grid-cols-[1.25rem_6rem_minmax(0,1fr)_auto] sm:gap-3 sm:p-4">
          <input form="cart-checkout" type="checkbox" name="item" value={line.variantId} aria-label={`Pilih ${line.name}, ${line.variant}`}
            disabled={!eligible || pending} checked={eligible && selectedIds.includes(line.variantId)}
            onChange={(event) => {
              const checked = event.target.checked;
              setSelectedIds((ids) => checked ? [...ids, line.variantId] : ids.filter((id) => id !== line.variantId));
            }}
            className="mt-2 size-5 accent-brand-dark" />
          <Link href={`/produk/${line.slug}`} aria-label={line.name} className="row-span-2 grid aspect-square place-items-center overflow-hidden rounded-image border border-border bg-muted">
            {line.image ? <Image src={line.image} alt="" width={96} height={96} className="size-full object-contain" />
              : <Icon name="inventory_2" className="text-muted-foreground" />}
          </Link>
          <div className="min-w-0 space-y-1">
            <Link className="block font-bold wrap-anywhere hover:text-brand-dark" href={`/produk/${line.slug}`}>{line.name}</Link>
            <p className="text-sm text-muted-foreground">{line.variant}</p>
            <p className="font-bold text-promo">{formatRupiah(line.price)}</p>
            {!eligible && <p className="text-sm text-promo">{available(line) && line.stock ? `Stok tersisa ${line.stock}` : "Barang tidak tersedia"}</p>}
          </div>
          <div className="col-start-3 flex min-w-0 flex-wrap items-end gap-2 sm:col-start-4">
            <div className="grid gap-1 text-sm">Jumlah
              <QuantityStepper name={line.name + ", " + line.variant} quantity={line.quantity} max={Math.min(99, line.stock)}
                disabled={pending || !available(line)} onChange={(quantity) => update(line, quantity)} />
            </div>
            <Button variant="ghost" disabled={pending} onClick={() => update(line, 1, "remove")}>Hapus</Button>
          </div>
        </div>;
      })}
    </section>)}
    {lines.length > 0 && <form id="cart-checkout" action="/checkout" aria-busy={pending}
      className="fixed inset-x-0 bottom-[var(--storefront-dock)] z-20 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2 lg:sticky lg:inset-x-auto lg:bottom-[calc(var(--storefront-dock)+.75rem)] lg:rounded-card lg:border lg:p-4">
      <p className="grid text-xs text-muted-foreground" aria-live="polite">
        {pending ? "Memperbarui keranjang…" : selected.length > checkoutItemLimit ? `Pilih maksimal ${checkoutItemLimit} jenis barang per checkout`
          : selected.length ? "Subtotal pilihan" : "Pilih barang untuk checkout"}
        <strong className="text-base text-promo">{formatRupiah(subtotal)}</strong>
      </p>
      <Button type="submit" disabled={pending || selected.length === 0 || selected.length > checkoutItemLimit}>
        Checkout{selected.length ? ` (${selected.length})` : ""}
      </Button>
    </form>}
  </div>;
}
