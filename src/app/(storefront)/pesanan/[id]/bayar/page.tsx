import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/controls";
import { PaymentButton } from "@/components/storefront/payment-button";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { formatRupiah } from "@/lib/utils";
import { getOrder, paymentOrderTotals } from "@/server/orders";
import { demoPaymentsEnabled, isDemoPayment } from "@/server/payment-mode";
import { payDemoOrder, refreshPayment } from "../../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> };
const labels = {
  pending: "Menunggu Pembayaran", paid: "Pembayaran Berhasil", failed: "Pembayaran Gagal",
  expired: "Pembayaran Kedaluwarsa", cancelled: "Pembayaran Dibatalkan",
};

export default function PaymentPage(props: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat pembayaran…</p>}><PaymentContent {...props} /></Suspense>;
}

async function PaymentContent({ params, searchParams }: Props) {
  const [user, { id }, { status }] = await Promise.all([requireUser(), params, searchParams]);
  const parsed = checkoutId.safeParse(id);
  if (!parsed.success) notFound();
  const result = await getOrder(user.id, parsed.data);
  if (!result) notFound();
  const { order, payment } = result;
  const totals = await paymentOrderTotals(payment.id);
  const refresh = refreshPayment.bind(null, order.id);
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;
  const demo = isDemoPayment(payment.reference);
  return <section className="mx-auto grid max-w-xl gap-4 p-4 sm:p-6">
    <h1 className="font-heading text-headline font-extrabold">{labels[payment.status]}</h1>
    <div className="grid gap-3 rounded-card border border-border bg-card p-4">
      <p>Referensi <span className="break-all">{payment.reference}</span></p>
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between gap-2"><dt>Subtotal</dt><dd>{formatRupiah(totals.subtotal)}</dd></div>
        <div className="flex justify-between gap-2"><dt>Ongkir</dt><dd>{formatRupiah(totals.shipping + totals.shippingDiscount)}</dd></div>
        {totals.shippingDiscount > 0 && <div className="flex justify-between gap-2"><dt>Potongan ongkir</dt><dd>−{formatRupiah(totals.shippingDiscount)}</dd></div>}
        {totals.discount > 0 && <div className="flex justify-between gap-2"><dt>Diskon belanja</dt><dd>−{formatRupiah(totals.discount)}</dd></div>}
        <div className="flex justify-between gap-2 border-t border-border pt-2 font-bold"><dt>Total pembayaran</dt><dd>{formatRupiah(payment.amount)}</dd></div>
        {totals.cashback > 0 && (payment.status === "pending" || payment.status === "paid") &&
          <div className="flex justify-between gap-2 text-brand-dark"><dt>{payment.status === "paid" ? "Cashback diterima" : "Cashback setelah dibayar"}</dt><dd>{formatRupiah(totals.cashback)}</dd></div>}
      </dl>
      {demo && <p className="rounded-md bg-brand-tint p-3 text-sm text-brand-dark">Pembayaran simulasi lokal. Tidak ada transaksi uang.</p>}
      {payment.status === "pending" && <>
        {payment.expiresAt && <p>Batas pembayaran {new Intl.DateTimeFormat("id-ID", {
          dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
        }).format(payment.expiresAt)} WIB</p>}
        {demo ? demoPaymentsEnabled() ? <form action={payDemoOrder.bind(null, order.id)}>
          <Button type="submit">Bayar dengan Simulasi</Button>
        </form> : <p>Mode pembayaran simulasi sedang nonaktif.</p>
          : clientKey && process.env.MIDTRANS_SERVER_KEY ? <PaymentButton orderId={order.id} clientKey={clientKey} />
          : <p>Pembayaran Sandbox belum terhubung.</p>}
        {!demo && <form action={refresh}><Button type="submit" variant="outline">Periksa Status</Button></form>}
      </>}
      {status === "gagal" && <p role="alert" className="text-promo">Status pembayaran belum dapat diperiksa. Coba lagi.</p>}
      {status === "gagal-demo" && <p role="alert" className="text-promo">Pembayaran simulasi belum berhasil. Coba lagi.</p>}
      <Link href={`/pesanan/${order.id}`} className="font-bold text-brand-dark">Lihat Detail Pesanan</Link>
    </div>
  </section>;
}
