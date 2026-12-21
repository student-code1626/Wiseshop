import { MapPin, Package, Search, Truck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { SellerSubmit } from "@/components/dashboard/seller-submit";
import { SellerFilters, SellerNotice, SellerPageHeader, SellerUnavailable } from "@/components/dashboard/seller-ui";
import { Badge, Button, Input, buttonClass } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";
import { requireRole } from "@/lib/access";
import { searchTerm } from "@/lib/catalog-input";
import { courierLabel } from "@/lib/shipping-city";
import { formatRupiah } from "@/lib/utils";
import { orderStatus } from "@/server/orders";
import { sellerOrders, sellerStore } from "@/server/seller";
import { processSellerOrder } from "../actions";

type Status = keyof typeof orderStatus;
const filters: { key: string; label: string; statuses?: Status[] }[] = [
  { key: "", label: "Semua" },
  { key: "perlu-dikirim", label: "Perlu Dikirim", statuses: ["paid", "processing"] },
  { key: "dalam-pengiriman", label: "Dikirim", statuses: ["shipped", "delivered"] },
  { key: "selesai", label: "Selesai", statuses: ["completed"] },
  { key: "dibatalkan", label: "Dibatalkan", statuses: ["cancelled"] },
];
const tone = { pending: "warning", paid: "brand", processing: "warning", shipped: "brand", delivered: "success", completed: "success", cancelled: "promo" } as const;
const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });

export default function SellerOrdersPage(props: PageProps<"/penjual/pesanan">) {
  return <Suspense fallback={<DashboardLoading />}><SellerOrders {...props} /></Suspense>;
}

async function SellerOrders({ searchParams }: PageProps<"/penjual/pesanan">) {
  const [owner, query] = await Promise.all([requireRole("seller"), searchParams]);
  const store = await sellerStore(owner.id);
  const orders = store ? await sellerOrders(store.id) : [];
  const term = searchTerm.safeParse(query.q).data ?? "";
  const needle = term.toLowerCase().replace(/^#/, "");
  const candidates = orders.filter(({ order, shipment, items }) => !needle ||
    [String(order.id), order.shippingAddress.recipient, shipment?.trackingNumber, ...items.map(({ productName }) => productName)]
      .some((value) => value?.toLowerCase().includes(needle)));
  const selected = filters.find(({ key }) => key === query.filter) ?? filters[0];
  const entries = candidates.filter(({ order }) => !selected.statuses || selected.statuses.includes(order.status));

  return <div className="grid min-w-0 gap-5">
    <SellerPageHeader title="Pesanan Toko" description="Proses pesanan yang sudah dibayar dan pantau pengirimannya." />
    {store?.status !== "approved" && <SellerUnavailable status={store?.status} />}
    {query.status === "resi" && <SellerNotice tone="error">Isi nomor resi minimal 3 karakter.</SellerNotice>}
    {query.status === "updated" && <SellerNotice tone="success">Status pesanan diperbarui.</SellerNotice>}
    {query.status === "unavailable" && <SellerNotice tone="error">Pesanan tidak dapat diproses. Periksa status pesanan dan informasi pengiriman.</SellerNotice>}
    <section className="min-w-0 overflow-hidden rounded-card border border-border bg-card">
      <SellerFilters items={filters.map(({ key, label, statuses }) => {
        const params = new URLSearchParams();
        if (key) params.set("filter", key);
        if (term) params.set("q", term);
        return { href: params.size ? `/penjual/pesanan?${params}` : "/penjual/pesanan", label,
          selected: key === selected.key, total: candidates.filter(({ order }) => !statuses || statuses.includes(order.status)).length };
      })} />
      <form action="/penjual/pesanan" className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:p-4">
        {selected.key && <input name="filter" type="hidden" value={selected.key} />}
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <Input name="q" type="search" defaultValue={term} placeholder="Cari pesanan, pembeli, produk, atau resi" aria-label="Cari pesanan" className="pl-9" />
        </div>
        <Button type="submit" variant="outline">Cari</Button>
        {(term || selected.key) && <Link href="/penjual/pesanan" className={buttonClass("ghost")}>Reset</Link>}
      </form>
    </section>
    {!entries.length && <EmptyState title={orders.length ? "Tidak ada pesanan yang cocok" : "Belum ada pesanan masuk"}>
      {orders.length > 0 && <Link href="/penjual/pesanan" className={buttonClass("ghost")}>Lihat semua pesanan</Link>}
    </EmptyState>}
    {entries.map(({ order, shipment, items }) => {
      const address = order.shippingAddress;
      const action = order.status === "paid" ? { key: "accept", title: "Terima Pesanan" }
        : order.status === "processing" ? { key: "ship", title: "Tandai Dikirim" }
          : order.status === "shipped" ? { key: "deliver", title: "Tandai Tiba" } : null;
      return <article key={order.id} id={`pesanan-${order.id}`} className="min-w-0 scroll-mt-24 overflow-hidden rounded-card border border-border bg-card">
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border bg-muted/60 px-4 py-3 lg:px-5">
          <div><h2 className="font-heading font-bold">Pesanan #{order.id}</h2>
            <p className="text-xs text-muted-foreground">{date.format(order.createdAt)}</p></div>
          <Badge tone={tone[order.status]} className="rounded-full px-2.5 py-1.5">{orderStatus[order.status]}</Badge>
        </header>
        <div className="grid min-w-0 gap-4 p-4 lg:p-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
          <ul className="min-w-0 space-y-3">
            {items.map((item) => <li key={item.id} className="flex min-w-0 gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-tint text-brand-dark"><Package aria-hidden="true" className="size-[18px]" /></span>
              <div className="min-w-0"><p className="text-sm font-semibold wrap-anywhere">{item.productName}</p>
                <p className="text-xs text-muted-foreground wrap-anywhere">{item.variantName} · {item.quantity} barang</p></div>
            </li>)}
            {!items.length && <li className="text-sm text-muted-foreground">Rincian barang belum tersedia.</li>}
          </ul>
          <div className="min-w-0 space-y-2 border-t border-border pt-3 text-sm xl:border-t-0 xl:border-l xl:pt-0 xl:pl-4">
            <div className="flex items-start gap-2"><MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-dark" />
              <p className="min-w-0 wrap-anywhere"><strong>{address.recipient}</strong><br />
                <span className="text-muted-foreground">{address.streetAddress}, {address.city} · {address.phone}</span></p></div>
            {shipment && <p className="flex items-start gap-2 wrap-anywhere"><Truck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-dark" />
              <span>{courierLabel(shipment.courier)}{shipment.trackingNumber && <> · {shipment.trackingNumber}</>}</span></p>}
          </div>
          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3 xl:block xl:border-t-0 xl:pt-0 xl:text-right">
            <span className="text-sm text-muted-foreground">Total pesanan</span>
            <p className="font-heading text-title font-bold tabular-nums wrap-anywhere">{formatRupiah(order.total)}</p>
          </div>
        </div>
        {store?.status === "approved" && action && <form action={processSellerOrder}
          className="flex flex-wrap items-end justify-end gap-3 border-t border-border bg-muted/40 px-4 py-3 lg:px-5">
          <input type="hidden" name="id" value={order.id} />
          {action.key === "ship" && <label className="grid min-w-0 flex-[1_1_13rem] gap-1 text-sm font-semibold sm:max-w-xs">Nomor resi
            <Input name="tracking" required minLength={3} maxLength={100} />
          </label>}
          <SellerSubmit name="intent" value={action.key} variant="secondary">{action.title}</SellerSubmit>
        </form>}
      </article>;
    })}
  </div>;
}
