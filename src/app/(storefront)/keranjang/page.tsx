import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/access";
import { groupCart, readCart } from "@/server/cart";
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
    <CartCheckout groups={groupCart(lines)} />
  </section>;
}
