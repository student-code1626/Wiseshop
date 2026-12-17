import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading, DashboardPanel, Metric } from "@/components/dashboard/dashboard-panel";
import { Badge, buttonClass } from "@/components/ui/controls";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { Breadcrumb } from "@/components/ui/navigation";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { getSellerDashboard } from "@/server/dashboard";

const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

async function Seller() {
  const user = await requireRole("seller");
  const result = await getSellerDashboard(user.id).then(
    (dashboard) => ({ dashboard, failed: false }),
    () => ({ dashboard: null, failed: true }),
  );
  if (result.failed) return <ErrorState title="Data toko belum dapat dimuat"><a href="/penjual" className={buttonClass("outline")}>Coba lagi</a></ErrorState>;
  const data = result.dashboard;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <Breadcrumb items={[{ label: "Seller Center", href: "/penjual" }, { label: "Beranda" }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="break-words font-heading text-headline font-extrabold">Halo, {data?.store.name ?? user.name}</h1>
          {data?.store.status === "approved" && <Badge tone="success" className="rounded-full">Toko Aktif</Badge>}
        </div>
      </div>
      {data?.store.status === "approved" && <Link href="/penjual/produk/baru" prefetch={false} className={buttonClass("secondary")}>
        <Icon name="add" />Tambah Produk Baru
      </Link>}
    </div>
    {data ? <>
      <DashboardPanel title="Perlu Dilakukan">
        <div className="grid grid-cols-2 divide-border sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
          <Metric label="Perlu Dikirim" value={data.toShip} />
          <Metric label="Pembatalan" value={data.cancelled} />
          <Metric label="Produk Stok Habis" value={data.outOfStock} />
        </div>
      </DashboardPanel>
      <DashboardPanel title="Penjualan Harian">
        <ul className="grid gap-2 p-4">
          {data.salesByDay.map(({ label, total }) => <li key={label} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-2 text-sm">
            <span>{label}</span>
            <meter className="w-full" aria-label={`Penjualan ${label}`} value={total}
              max={Math.max(1, ...data.salesByDay.map((entry) => entry.total))} />
            <span>{formatRupiah(total)}</span>
          </li>)}
        </ul>
      </DashboardPanel>
      <DashboardPanel title="Performa Toko" action={<Badge tone="neutral">7 Hari Terakhir</Badge>}>
        <div className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
          <Metric label="Penjualan" value={formatRupiah(data.sales)} />
          <Metric label="Pesanan" value={number.format(data.orderCount)} />
          <Metric label="Produk Terjual" value={number.format(data.units)} />
          <Metric label="Rata-rata Rating" value={data.rating ? number.format(data.rating) : "—"} />
        </div>
      </DashboardPanel>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2.07fr)_minmax(0,1fr)]">
        <DashboardPanel title="Produk Terlaris" action={<Link className={buttonClass("ghost", "px-0 text-xs")} href="/penjual/produk" prefetch={false}>Lihat Semua</Link>}>
          {data.best.length > 0 ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Produk terlaris">
            <table className="w-full min-w-[25rem] text-sm">
              <thead className="bg-muted text-left text-xs text-muted-foreground">
                <tr><th className="px-4 py-2 font-medium">PRODUK</th><th className="px-4 py-2 text-right font-medium">TERJUAL</th><th className="px-4 py-2 text-right font-medium">HARGA</th></tr>
              </thead>
              <tbody>
                {data.best.map((product) => <tr key={product.id} className="border-t border-border">
                  <th scope="row" className="px-4 py-3 text-left font-medium">{product.name}</th>
                  <td className="px-4 py-3 text-right">{number.format(product.sold)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(product.price)}</td>
                </tr>)}
              </tbody>
            </table>
          </div> : <p className="p-4 text-sm text-muted-foreground">Belum ada produk aktif.</p>}
        </DashboardPanel>
        <DashboardPanel title="Pengumuman WiseShop">
          <p className="p-4 text-sm text-muted-foreground">Belum ada pengumuman.</p>
        </DashboardPanel>
      </div>
    </> : <EmptyState title="Belum ada toko untuk akun ini" />}
  </div>;
}

export default function SellerPage() {
  return <Suspense fallback={<DashboardLoading />}><Seller /></Suspense>;
}
