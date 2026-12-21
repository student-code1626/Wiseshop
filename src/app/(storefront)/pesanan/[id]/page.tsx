import Link from "next/link";
import { courierLabel } from "@/lib/shipping-city";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Select } from "@/components/ui/controls";
import { OrderReturn, OrderTracking } from "@/components/storefront/order-after-sale";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { formatRupiah } from "@/lib/utils";
import { getPaymentOrder, listOrderItems, orderStatus } from "@/server/orders";
import { readOrderReturn } from "@/server/returns";
import { finishOrder, submitReview } from "../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string; retur?: string; lacak?: string }> };

export default function OrderPage(props: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat pesanan…</p>}><OrderContent {...props} /></Suspense>;
}

async function OrderContent({ params, searchParams }: Props) {
  const [user, { id }, { status, retur, lacak }] = await Promise.all([requireUser(), params, searchParams]);
  const parsed = checkoutId.safeParse(id);
  if (!parsed.success) notFound();
  const result = await getPaymentOrder(user.id, parsed.data);
  if (!result) notFound();
  const { order, store, shipment, payment, active } = result;
  const checkingPayment = payment.status === "pending" && !active;
  const [items, returnRequest] = await Promise.all([listOrderItems(order.id), readOrderReturn(order.id)]);
  return <section className="mx-auto grid max-w-5xl gap-4 p-4 sm:p-6">
    <Link href="/pesanan" className="text-sm font-bold text-brand-dark">Semua Pesanan</Link>
    <h1 className="font-heading text-headline font-extrabold">Pesanan #{order.id}</h1>
    <section className="grid gap-2 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">{store}</h2>
      <p>{checkingPayment ? "Batas bayar lewat, menunggu konfirmasi" : orderStatus[order.status]} · {formatRupiah(order.total)}</p>
      {order.shippingDiscount > 0 && <p className="text-sm text-brand-dark">Potongan ongkir {formatRupiah(order.shippingDiscount)}</p>}
      {order.cashback > 0 && payment.status === "paid" && <p className="text-sm text-brand-dark">Cashback diterima {formatRupiah(order.cashback)}</p>}
      {payment.status === "pending" && <div className="flex flex-wrap gap-3">
        <Link href={`/pesanan/${order.id}/bayar`} className="font-bold text-brand-dark">
          {active ? "Lihat Kode atau Lanjutkan Pembayaran" : "Lihat Status dan Kode Pembayaran"}
        </Link>
        <Link href={`/pesanan/${order.id}/bayar#batalkan-pesanan`} className="font-bold text-destructive">Batalkan Pesanan</Link>
      </div>}
    </section>
    <section id="pengiriman" className="grid scroll-mt-24 gap-2 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Pengiriman</h2>
      <p>{order.shippingAddress.recipient} · {[
        order.shippingAddress.streetAddress, order.shippingAddress.village, order.shippingAddress.district,
        order.shippingAddress.city, order.shippingAddress.province, order.shippingAddress.postalCode,
      ].filter(Boolean).join(", ")}</p>
      {shipment && <p>{courierLabel(shipment.courier)} · {shipment.trackingNumber ? `Resi ${shipment.trackingNumber}` : "Resi belum tersedia"}</p>}
      {shipment && <OrderTracking orderId={order.id} shipment={shipment} status={lacak} />}
      {(order.status === "shipped" || order.status === "delivered") && (!returnRequest || returnRequest.status === "rejected") && <form action={finishOrder}>
        <input type="hidden" name="id" value={order.id} />
        <Button type="submit">Konfirmasi Diterima</Button>
      </form>}
    </section>
    <OrderReturn orderId={order.id} entry={returnRequest} status={retur}
      canRequest={payment.status === "paid" && ["shipped", "delivered", "completed"].includes(order.status)} />
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Barang</h2>
      {status === "ulasan" && <p role="alert" className="text-promo">Isi rating dan ulasan minimal 3 karakter.</p>}
      {items.map(({ item, review }) => <article key={item.id} className="grid gap-2 border-t border-border pt-3">
        <h3 className="font-bold">{item.productName} · {item.variantName}</h3>
        <p>{item.quantity} × {formatRupiah(item.unitPrice)}</p>
        {review && <p>{review.rating}/5 · {review.body}</p>}
        {!review && order.status === "completed" && <form action={submitReview} className="grid gap-2">
          <input type="hidden" name="id" value={order.id} />
          <input type="hidden" name="itemId" value={item.id} />
          <label className="grid gap-1">Rating<Select name="rating" defaultValue="5">
            {[5, 4, 3, 2, 1].map((rating) => <option key={rating}>{rating}</option>)}
          </Select></label>
          <label className="grid gap-1">Ulasan<textarea name="body" required minLength={3} maxLength={1200} className="rounded-md border border-border p-2" /></label>
          <Button type="submit" variant="outline" className="justify-self-start">Kirim Ulasan</Button>
        </form>}
      </article>)}
    </section>
  </section>;
}
