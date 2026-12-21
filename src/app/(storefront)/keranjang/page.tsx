import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Button, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { groupCart, isAvailable, readCart } from "@/server/cart";
import { updateCartItem } from "../cart-actions";
import { CartCheckout } from "@/components/storefront/cart-checkout";

type Props = { searchParams: Promise<{ status?: string }> };

export default function CartPage({ searchParams }: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat keranjang…</p>}>
    <CartContent searchParams={searchParams} />
  </Suspense>;
}

async function CartContent({ searchParams }: Props) {
  const user = await requireUser();
  const [{ status }, lines] = await Promise.all([searchParams, readCart(user.id)]);
  return <section className="mx-auto grid max-w-5xl gap-3 pt-3 pb-20 sm:gap-4 sm:pt-5 lg:pb-6">
    <header className="flex items-center gap-3 rounded-card border border-border bg-card px-4 py-3">
      <Link href="/cari" aria-label="Kembali belanja" className="grid size-11 place-items-center rounded-md bg-brand-tint text-brand-dark"><Icon name="arrow_back" /></Link>
      <h1 className="font-heading text-headline font-extrabold">Keranjang Saya <span className="text-brand-dark">({lines.length})</span></h1>
    </header>
    {status === "ditambahkan" && <p role="status">Barang ditambahkan ke keranjang.</p>}
    {status === "stok" && <p role="alert" className="text-promo">Jumlah melebihi stok atau barang sudah tidak tersedia.</p>}
    {!lines.length && <p>Keranjang kosong. <Link className="font-bold text-brand-dark" href="/cari">Cari produk</Link></p>}
    <CartCheckout key={lines.map(({ variantId, quantity, price, stock, productStatus, storeStatus, variantActive }) =>
      [variantId, quantity, price, stock, productStatus, storeStatus, variantActive].join(":")).join(",")} hasItems={lines.length > 0}>
    {groupCart(lines).map((group) => <section key={group[0].storeId} className="overflow-hidden rounded-card border border-border bg-card">
      <h2 className="flex items-center gap-2 bg-brand-tint/75 px-4 py-3 font-heading text-section font-bold">
        <Icon name="storefront" className="text-brand-dark" />{group[0].store}
      </h2>
      {group.map((line) => <div key={line.variantId} className="grid grid-cols-[1.25rem_4rem_minmax(0,1fr)] items-start gap-2 border-t border-border p-3 sm:grid-cols-[1.25rem_6rem_minmax(0,1fr)_auto] sm:gap-3 sm:p-4">
        <input form="cart-checkout" type="checkbox" name="item" value={line.variantId} aria-label={`Pilih ${line.name}, ${line.variant}`}
          disabled={!isAvailable(line) || line.stock < line.quantity} data-subtotal={line.price * line.quantity}
          className="mt-2 size-5 accent-brand-dark" />
        <Link href={`/produk/${line.slug}`} aria-label={line.name} className="row-span-2 grid aspect-square place-items-center overflow-hidden rounded-image border border-border bg-muted">
          {line.image ? <Image src={line.image} alt="" width={96} height={96} className="size-full object-contain" />
            : <Icon name="inventory_2" className="text-muted-foreground" />}
        </Link>
        <div className="min-w-0 space-y-1">
          <Link className="block font-bold wrap-anywhere hover:text-brand-dark" href={`/produk/${line.slug}`}>{line.name}</Link>
          <p className="text-sm text-muted-foreground">{line.variant}</p>
          <p className="font-bold text-promo">{formatRupiah(line.price)}</p>
          {(!isAvailable(line) || line.stock < line.quantity) && <p className="text-sm text-promo">
            {isAvailable(line) && line.stock ? `Stok tersisa ${line.stock}` : "Barang tidak tersedia"}
          </p>}
        </div>
        <form action={updateCartItem} className="col-start-3 flex min-w-0 flex-wrap items-end gap-1 sm:col-start-4">
          <input name="variantId" type="hidden" value={line.variantId} />
          <label className="grid gap-1 text-sm">Jumlah
            <Input className="w-16 text-center" type="number" name="quantity" min={1} max={99} defaultValue={line.quantity} />
          </label>
          <Button type="submit" name="intent" value="set" variant="outline">Simpan</Button>
          <Button type="submit" name="intent" value="remove" variant="ghost" formNoValidate>Hapus</Button>
        </form>
      </div>)}
    </section>)}
    </CartCheckout>
  </section>;
}
