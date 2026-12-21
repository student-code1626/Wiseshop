"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/controls";
import { checkoutItemLimit } from "@/lib/checkout-input";
import { formatRupiah } from "@/lib/utils";

export function CartCheckout({ children, hasItems }: { children: ReactNode; hasItems: boolean }) {
  const [selected, setSelected] = useState({ count: 0, subtotal: 0 });
  return <div className="grid gap-3 sm:gap-4" onChange={(event) => {
    if (!(event.target instanceof HTMLInputElement) || event.target.name !== "item") return;
    const checked = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('input[name="item"]:checked'));
    setSelected({ count: checked.length, subtotal: checked.reduce((total, item) => total + Number(item.dataset.subtotal), 0) });
  }}>
    {children}
    {hasItems && <form id="cart-checkout" action="/checkout"
      className="fixed inset-x-0 bottom-[var(--storefront-dock)] z-20 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2 lg:sticky lg:inset-x-auto lg:bottom-[calc(var(--storefront-dock)+.75rem)] lg:rounded-card lg:border lg:p-4">
      <p className="grid text-xs text-muted-foreground" aria-live="polite">
        {selected.count > checkoutItemLimit ? `Pilih maksimal ${checkoutItemLimit} jenis barang per checkout`
          : selected.count ? "Subtotal pilihan" : "Pilih barang untuk checkout"}
        <strong className="text-base text-promo">{formatRupiah(selected.subtotal)}</strong>
      </p>
      <Button type="submit" disabled={selected.count === 0 || selected.count > checkoutItemLimit}>
        Checkout{selected.count ? ` (${selected.count})` : ""}
      </Button>
    </form>}
  </div>;
}
