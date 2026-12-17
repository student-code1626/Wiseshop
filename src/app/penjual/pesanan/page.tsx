import { Suspense } from "react";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { Button, Input } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { orderStatus } from "@/server/orders";
import { sellerOrders, sellerStore } from "@/server/seller";
import { processSellerOrder } from "../actions";

type Props = { searchParams: Promise<{ status?: string }> };

export default function SellerOrdersPage(props: Props) {
  return <Suspense fallback={<DashboardLoading />}><SellerOrders {...props} /></Suspense>;
}

async function SellerOrders({ searchParams }: Props) {
  const [owner, { status }] = await Promise.all([requireRole("seller"), searchParams]);
  const store = await sellerStore(owner.id);
  const entries = store ? await sellerOrders(store.id) : [];
  return <section className="grid gap-4">
    <h1 className="font-heading text-headline font-extrabold">Pesanan Masuk</h1>
    {status === "resi" && <p role="alert" className="text-promo">Isi nomor resi minimal 3 karakter.</p>}
    {!entries.length && <p>Belum ada pesanan masuk.</p>}
    {entries.map(({ order, shipment, items }) => <article key={order.id} className="grid gap-3 rounded-card border border-border bg-card p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="font-bold">Pesanan #{order.id}</h2><p>{orderStatus[order.status]} · {formatRupiah(order.total)}</p>
      </div>
      <ul className="grid gap-1 text-sm">
        {items.map((item) => <li key={item.id}>{item.productName} · {item.variantName} × {item.quantity}</li>)}
      </ul>
      <p className="text-sm">{order.shippingAddress.recipient} · {order.shippingAddress.streetAddress}, {order.shippingAddress.city} · {order.shippingAddress.phone}</p>
      {shipment && <p className="text-sm">{shipment.courier}{shipment.trackingNumber ? ` · ${shipment.trackingNumber}` : ""}</p>}
      {store?.status === "approved" && ["paid", "processing", "shipped"].includes(order.status) && <form action={processSellerOrder} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={order.id} />
        {order.status === "processing" && <label className="grid gap-1">Nomor resi<Input name="tracking" required minLength={3} maxLength={100} /></label>}
        <Button type="submit" name="intent" value={order.status === "paid" ? "accept" : order.status === "processing" ? "ship" : "deliver"}>
          {order.status === "paid" ? "Terima Pesanan" : order.status === "processing" ? "Tandai Dikirim" : "Tandai Tiba"}
        </Button>
      </form>}
    </article>)}
  </section>;
}
