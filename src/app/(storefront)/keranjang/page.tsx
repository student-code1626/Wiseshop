import Link from "next/link";
import { Suspense } from "react";
import { Button, Input } from "@/components/ui/controls";
import { requireUser } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { groupCart, isAvailable, readCart } from "@/server/cart";
import { updateCartItem } from "../cart-actions";

type Props = { searchParams: Promise<{ status?: string }> };

export default function CartPage({ searchParams }: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat keranjang…</p>}>
    <CartContent searchParams={searchParams} />
  </Suspense>;
}

async function CartContent({ searchParams }: Props) {
  const user = await requireUser();
  const [{ status }, lines] = await Promise.all([searchParams, readCart(user.id)]);
  const subtotal = lines.filter(isAvailable).reduce((total, line) => total + line.price * line.quantity, 0);
  const canCheckout = lines.length > 0 && lines.every((line) => isAvailable(line) && line.stock >= line.quantity);

  return <section className="mx-auto grid max-w-5xl gap-4 p-4 sm:p-6">
    <h1 className="font-heading text-headline font-extrabold">Keranjang</h1>
    {status === "ditambahkan" && <p role="status">Barang ditambahkan ke keranjang.</p>}
    {status === "stok" && <p role="alert" className="text-promo">Jumlah melebihi stok atau barang sudah tidak tersedia.</p>}
    {!lines.length && <p>Keranjang kosong. <Link className="font-bold text-brand-dark" href="/cari">Cari produk</Link></p>}
    {groupCart(lines).map((group) => <section key={group[0].storeId} className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">{group[0].store}</h2>
      {group.map((line) => <div key={line.variantId} className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
        <div className="min-w-0">
          <Link className="font-bold wrap-anywhere" href={`/produk/${line.slug}`}>{line.name}</Link>
          <p className="text-sm text-muted-foreground">{line.variant} · {formatRupiah(line.price)}</p>
          {(!isAvailable(line) || line.stock < line.quantity) && <p className="text-sm text-promo">
            {isAvailable(line) && line.stock ? `Stok tersisa ${line.stock}` : "Barang tidak tersedia"}
          </p>}
        </div>
        <form action={updateCartItem} className="flex flex-wrap items-end gap-2">
          <input name="variantId" type="hidden" value={line.variantId} />
          <label className="grid gap-1 text-sm">Jumlah
            <Input className="w-20" type="number" name="quantity" min={1} max={99} defaultValue={line.quantity} />
          </label>
          <Button type="submit" name="intent" value="set" variant="outline">Simpan</Button>
          <Button type="submit" name="intent" value="remove" variant="ghost" formNoValidate>Hapus</Button>
        </form>
      </div>)}
    </section>)}
    {!!lines.length && <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card p-4">
      <p>Subtotal <strong>{formatRupiah(subtotal)}</strong></p>
      {canCheckout ? <Link className="rounded-md bg-primary px-4 py-3 font-bold text-primary-foreground hover:bg-destructive" href="/checkout">Lanjut ke Checkout</Link>
        : <p className="text-sm text-muted-foreground">Sesuaikan jumlah atau hapus barang yang tidak tersedia.</p>}
    </div>}
  </section>;
}
