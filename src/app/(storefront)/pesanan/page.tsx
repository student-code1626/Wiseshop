import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { orderFilters } from "@/lib/order-filters";
import { buttonClass } from "@/components/ui/controls";
import { listOrders, orderStatus } from "@/server/orders";

export default function OrdersPage({ searchParams }: PageProps<"/pesanan">) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat pesanan…</p>}><OrdersContent searchParams={searchParams} /></Suspense>;
}

async function OrdersContent({ searchParams }: Pick<PageProps<"/pesanan">, "searchParams">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const entries = await listOrders(user.id);
  const filter = Object.entries(orderFilters).find(([key]) => query.status === key)?.[1];
  const statuses: readonly string[] = filter?.statuses ?? [];
  const orders = filter ? entries.filter(({ order }) => statuses.includes(order.status)) : entries;
  return <section className="mx-auto grid max-w-5xl gap-4 p-4 sm:p-6">
    <h1 className="font-heading text-headline font-extrabold">Pesanan Saya</h1>
    {query.baru === "1" && <p role="status" className="rounded-card bg-brand-tint p-3 text-sm text-brand-dark">
      Pesanan telah dibuat. Buka pembayaran masing-masing pesanan untuk mendapatkan kode sendiri.
    </p>}
    <nav aria-label="Status pesanan" className="flex flex-wrap gap-2">
      <Link href="/pesanan" className={buttonClass(filter ? "outline" : "secondary")} aria-current={filter ? undefined : "page"}>Semua</Link>
      {Object.entries(orderFilters).map(([key, { label }]) => <Link key={key} href={`/pesanan?status=${key}`}
        className={buttonClass(query.status === key ? "secondary" : "outline")} aria-current={query.status === key ? "page" : undefined}>{label}</Link>)}
    </nav>
    {!orders.length && <p>{filter ? "Belum ada pesanan dengan status ini." : "Belum ada pesanan."} <Link href="/cari" className="font-bold text-brand-dark">Cari produk</Link></p>}
    {orders.map(({ order, store, checkingPayment }) => <article key={order.id} className="grid gap-2 rounded-card border border-border bg-card p-4">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">{store} · #{order.id}</h2>
        <p>{checkingPayment ? "Batas bayar lewat, menunggu konfirmasi" : orderStatus[order.status]}</p>
      </div>
      <p>{formatRupiah(order.total)}</p>
      <div className="flex flex-wrap gap-2">
        <Link className={buttonClass("outline")} href={`/pesanan/${order.id}`}>Lihat Pesanan</Link>
        {order.status === "pending" && <Link className={buttonClass("secondary")} href={`/pesanan/${order.id}/bayar`}>Lihat Pembayaran</Link>}
      </div>
    </article>)}
  </section>;
}
