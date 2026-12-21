import { ArrowRight, ArrowUpRight, Box, CircleX, PackagePlus, ReceiptText, Star, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading, DashboardPanel } from "@/components/dashboard/dashboard-panel";
import { SellerPageHeader, SellerUnavailable, ShopStatus } from "@/components/dashboard/seller-ui";
import { buttonClass } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { getSellerDashboard } from "@/server/dashboard";

const count = new Intl.NumberFormat("id-ID");
const score = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export default function SellerPage() {
  return <Suspense fallback={<DashboardLoading />}><Seller /></Suspense>;
}

async function Seller() {
  const user = await requireRole("seller");
  const data = await getSellerDashboard(user.id);
  if (!data || data.store.status !== "approved") return <div className="space-y-5">
    <SellerPageHeader title="Ringkasan Toko" />
    <SellerUnavailable status={data?.store.status} />
  </div>;

  const tasks = [
    { label: "Perlu dikirim", value: data.toShip, icon: Truck, href: "/penjual/pesanan?filter=perlu-dikirim" },
    { label: "Stok habis", value: data.outOfStock, icon: Box, href: "/penjual/produk?filter=stok-habis" },
    { label: "Pembatalan", value: data.cancelled, icon: CircleX, href: "/penjual/pesanan?filter=dibatalkan" },
  ];
  const max = Math.max(1, ...data.salesByDay.map(({ total }) => total));

  return <div className="grid min-w-0 gap-5">
    <SellerPageHeader title="Ringkasan Toko" action={<Link href="/penjual/produk/baru" className={buttonClass("secondary")}>
      <PackagePlus aria-hidden="true" className="size-[18px]" /> Tambah Produk
    </Link>} />
    <section aria-label="Performa toko" className="overflow-hidden rounded-card border border-brand-dark/20 bg-brand-tint">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-section font-bold wrap-anywhere">{data.store.name}</h2>
            <ShopStatus status={data.store.status} />
          </div>
          <p className="text-sm font-semibold text-brand-dark">Penjualan 7 hari terakhir</p>
          <p className="font-heading text-display-mobile font-extrabold tabular-nums wrap-anywhere sm:text-display">{formatRupiah(data.sales)}</p>
        </div>
        <Link href={`/toko/${data.store.slug}`} className={buttonClass("outline")}>Lihat Toko <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
      </div>
      <dl className="grid gap-px border-t border-brand-dark/15 bg-brand-dark/10 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-3 bg-card px-5 py-4 sm:grid sm:gap-1">
          <dt className="text-sm text-muted-foreground">Pesanan dibayar</dt>
          <dd className="font-heading text-headline font-bold tabular-nums">{count.format(data.orderCount)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 bg-card px-5 py-4 sm:grid sm:gap-1">
          <dt className="text-sm text-muted-foreground">Barang terjual</dt>
          <dd className="font-heading text-headline font-bold tabular-nums">{count.format(data.units)}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 bg-card px-5 py-4 sm:grid sm:gap-1">
          <dt className="text-sm text-muted-foreground">Rating toko · {count.format(data.reviewCount)} ulasan</dt>
          <dd className="flex items-center gap-1 font-heading text-headline font-bold tabular-nums">
            <Star aria-hidden="true" className="size-4 text-warning" />{data.rating === null ? "—" : score.format(data.rating) + "/5"}
          </dd>
        </div>
      </dl>
    </section>
    <section aria-label="Tindak lanjut" className="grid gap-3 sm:grid-cols-3">
      {tasks.map(({ label, value, icon: Icon, href }) => <Link key={href} href={href}
        className="group flex min-w-0 items-center gap-3 rounded-card border border-border bg-card p-4 hover:border-brand-dark/40">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-tint text-brand-dark"><Icon aria-hidden="true" className="size-5" /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm text-muted-foreground">{label}</span>
          <strong className="block font-heading text-headline tabular-nums">{count.format(value)}</strong></span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-brand-dark" />
      </Link>)}
    </section>
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <DashboardPanel title="Penjualan Harian" action={<span className="text-xs text-muted-foreground">7 hari · WIB</span>}>
        <p className="px-4 pt-4 text-sm text-muted-foreground lg:px-6">Nilai barang setelah diskon.</p>
        <ul className="space-y-3 px-4 py-4 lg:px-6">
          {data.salesByDay.map(({ total, label }) => <li key={label} className="grid min-w-0 grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[3.25rem_minmax(0,1fr)_7.5rem]">
            <span className="text-muted-foreground">{label}</span>
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-brand-dark" style={{ width: `${total / max * 100}%` }} /></span>
            <strong className="col-start-2 text-right tabular-nums sm:col-start-3">{formatRupiah(total)}</strong>
          </li>)}
        </ul>
      </DashboardPanel>
      <DashboardPanel title="Produk Terlaris" action={<Link href="/penjual/produk" className={buttonClass("ghost", "px-0")}>Lihat produk</Link>}>
        {data.best.length ? <ul className="divide-y divide-border">
          {data.best.map((product) => <li key={product.id} className="flex min-w-0 items-center gap-3 px-4 py-4 lg:px-6">
            <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-card text-brand-dark">
              {product.image ? <Image src={product.image} alt="" fill sizes="40px" className="object-contain p-1" />
                : <Box aria-hidden="true" className="size-[18px]" />}
            </span>
            <div className="min-w-0 flex-1">
              <Link href={`/penjual/produk/baru?id=${product.id}`} className="font-semibold wrap-anywhere hover:text-brand-dark">{product.name}</Link>
              <p className="text-sm text-muted-foreground">{formatRupiah(product.price)}</p>
            </div>
            <span className="text-right text-sm font-semibold tabular-nums">{count.format(product.sold)}<span className="block text-xs font-normal text-muted-foreground">terjual</span></span>
          </li>)}
        </ul> : <p className="px-4 py-6 text-sm text-muted-foreground">Belum ada produk aktif.</p>}
        <div className="border-t border-border px-4 py-2 lg:px-6"><Link href="/penjual/pesanan" className={buttonClass("ghost", "px-0")}>
          <ReceiptText aria-hidden="true" className="size-4" /> Buka Pesanan
        </Link></div>
      </DashboardPanel>
    </div>
  </div>;
}
