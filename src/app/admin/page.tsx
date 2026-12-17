import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading, DashboardPanel, Metric } from "@/components/dashboard/dashboard-panel";
import { Badge, buttonClass } from "@/components/ui/controls";
import { ErrorState } from "@/components/ui/feedback";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { getAdminDashboard } from "@/server/dashboard";

const number = new Intl.NumberFormat("id-ID");
const statusLabels = {
  pending: "Menunggu Bayar", paid: "Dibayar", processing: "Dikemas", shipped: "Dikirim",
  delivered: "Diterima", completed: "Selesai", cancelled: "Dibatalkan",
} as const;

async function Admin() {
  await requireRole("admin");
  const data = await getAdminDashboard().catch(() => null);
  if (!data) return <ErrorState title="Data dashboard belum dapat dimuat"><a href="/admin" className={buttonClass("outline")}>Coba lagi</a></ErrorState>;
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="font-heading text-headline font-extrabold">Dashboard Operasional</h1>
      <Badge tone="neutral">30 Hari Terakhir</Badge>
    </div>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
      {[
        { label: "Total Transaksi (GMV)", value: formatRupiah(data.gmv) },
        { label: "Pesanan", value: number.format(data.orderCount) },
        { label: "Penjual Baru", value: number.format(data.newStores) },
        { label: "Pengguna Baru", value: number.format(data.newUsers) },
        { label: "Komplain Terbuka", value: "—" },
      ].map((metric) => <div key={metric.label} className="min-w-0 rounded-card border border-border bg-card"><Metric {...metric} /></div>)}
    </div>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {[
        { label: "Verifikasi Penjual", count: data.pendingStores },
        { label: "Moderasi Produk", count: "—" },
        { label: "Komplain", count: "—" },
        { label: "Penarikan Dana", count: "—" },
      ].map(({ label, count }) => (
        <div key={label} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-card p-4 text-sm font-semibold">
          {label}<Badge tone="promo" className="rounded-full">{count}</Badge>
        </div>
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2.05fr)_minmax(0,1fr)]">
      <DashboardPanel title="Pesanan Terbaru" action={<Link className={buttonClass("ghost", "px-0 text-xs")} href="/admin/pesanan" prefetch={false}>Lihat Semua</Link>}>
        {data.latest.length > 0 ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Pesanan terbaru">
          <table className="w-full min-w-[31rem] text-detail">
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                {["ID PESANAN", "TOKO", "PEMBELI", "TOTAL", "STATUS"].map((heading) => <th key={heading} scope="col" className="px-3 py-3 font-medium">{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.latest.map((order) => <tr key={order.id} className="border-t border-border">
                <th scope="row" className="px-3 py-2 text-left font-medium text-brand-dark">{order.reference}</th>
                <td className="px-3 py-2">{order.store}</td>
                <td className="px-3 py-2">{order.buyer}</td>
                <td className="px-3 py-2 whitespace-nowrap tabular-nums">{formatRupiah(order.total)}</td>
                <td className="px-3 py-2"><Badge tone={order.status === "pending" ? "warning" : order.status === "cancelled" ? "promo" : "brand"}
                  className="rounded-full leading-tight">{statusLabels[order.status]}</Badge></td>
              </tr>)}
            </tbody>
          </table>
        </div> : <p className="p-4 text-sm text-muted-foreground">Belum ada pesanan.</p>}
      </DashboardPanel>
      <DashboardPanel title="WiseAI Hari Ini" action={<Link className={buttonClass("ghost", "px-0 text-xs")} prefetch={false} href="/admin/wiseai">Log WiseAI</Link>}>
        <div className="grid grid-cols-2 gap-2 p-3">
          {[
            { label: "Percakapan", value: number.format(data.ai) },
            { label: "Rata-rata Respons", value: "—" },
            { label: "Mode Cepat", value: "—" },
            { label: "Estimasi Biaya", value: "—" },
          ].map((metric) => <div key={metric.label} className="min-w-0 rounded-md bg-muted"><Metric {...metric} /></div>)}
        </div>
      </DashboardPanel>
    </div>
  </div>;
}

export default function AdminPage() {
  return <Suspense fallback={<DashboardLoading />}><Admin /></Suspense>;
}
