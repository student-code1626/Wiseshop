import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { listOrders, orderStatus } from "@/server/orders";

export default function OrdersPage() {
  return <Suspense fallback={<p className="p-4" role="status">Memuat pesanan…</p>}><OrdersContent /></Suspense>;
}

async function OrdersContent() {
  const user = await requireUser();
  const entries = await listOrders(user.id);
  return <section className="mx-auto grid max-w-5xl gap-4 p-4 sm:p-6">
    <h1 className="font-heading text-headline font-extrabold">Pesanan Saya</h1>
    {!entries.length && <p>Belum ada pesanan. <Link href="/cari" className="font-bold text-brand-dark">Cari produk</Link></p>}
    {entries.map(({ order, store }) => <article key={order.id} className="grid gap-2 rounded-card border border-border bg-card p-4">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">{store} · #{order.id}</h2><p>{orderStatus[order.status]}</p></div>
      <p>{formatRupiah(order.total)}</p>
      <Link className="font-bold text-brand-dark" href={`/pesanan/${order.id}`}>Lihat Pesanan</Link>
    </article>)}
  </section>;
}
