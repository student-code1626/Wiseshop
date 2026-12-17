import { Suspense } from "react";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { sellerOrders, sellerStore } from "@/server/seller";

export default function SellerBalancePage() {
  return <Suspense fallback={<DashboardLoading />}><Balance /></Suspense>;
}

async function Balance() {
  const owner = await requireRole("seller");
  const store = await sellerStore(owner.id);
  const entries = store ? await sellerOrders(store.id, true) : [];
  const amount = entries.reduce((sum, { order }) => sum + order.subtotal - order.discount, 0);
  return <section className="grid gap-4">
    <h1 className="font-heading text-headline font-extrabold">Saldo Toko</h1>
    <div className="rounded-card border border-border bg-card p-4">
      <p>Saldo simulasi</p>
      <strong className="text-section">{formatRupiah(amount)}</strong>
    </div>
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Riwayat Pesanan Selesai</h2>
      {!entries.length && <p>Belum ada saldo dari pesanan selesai.</p>}
      {entries.map(({ order }) => <div key={order.id} className="flex flex-wrap justify-between gap-2 border-t border-border pt-2">
        <p>Pesanan #{order.id}</p><p>{formatRupiah(order.subtotal - order.discount)}</p>
      </div>)}
    </section>
  </section>;
}
