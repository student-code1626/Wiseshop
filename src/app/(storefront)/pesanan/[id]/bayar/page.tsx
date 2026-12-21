import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Select } from "@/components/ui/controls";
import { CopyCode } from "@/components/ui/copy-code";
import { PaymentButton } from "@/components/storefront/payment-button";
import { PaymentCountdown } from "@/components/storefront/payment-countdown";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { formatRupiah } from "@/lib/utils";
import { getPaymentOrder, paymentOrderTotals } from "@/server/orders";
import { demoPaymentsEnabled, isDemoPayment, midtransEndpoints } from "@/server/payment-mode";
import { bankPaymentMethod, paymentMethods } from "@/lib/payment-methods";
import { readSnapPaymentCodes } from "@/server/payment";
import { cancelOrderPayment, payDemoOrder, refreshPayment, updatePaymentMethod } from "../../actions";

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
  const result = await getPaymentOrder(user.id, parsed.data);
  if (!result) notFound();
  const { order, payment, active } = result;
  const [totals, snapCodes] = await Promise.all([
    paymentOrderTotals(payment.id),
    readSnapPaymentCodes(payment).catch(() => []),
  ]);
  const refresh = refreshPayment.bind(null, order.id);
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;
  const demo = isDemoPayment(payment.reference);
  const bank = bankPaymentMethod.safeParse(payment.method).data;
  const codes = bank && payment.paymentCode ? [{ label: paymentMethods[bank], code: payment.paymentCode }] : snapCodes;
  const changePayment = updatePaymentMethod.bind(null, order.id);
  const checking = payment.status === "pending" && !active;
  return <section className="mx-auto grid max-w-xl gap-4 p-4 sm:p-6">
    <h1 className="font-heading text-headline font-extrabold">{checking ? "Batas Pembayaran Terlewati" : labels[payment.status]}</h1>
    <div className="grid gap-3 rounded-card border border-border bg-card p-4">
      <p>Referensi <span className="break-all">{payment.reference}</span></p>
      {totals.orderCount > 1 && <p className="rounded-md bg-warning-soft p-3 text-sm text-warning">
        Transaksi lama ini mencakup {totals.orderCount} pesanan dalam satu pembayaran.
      </p>}
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between gap-2"><dt>Subtotal</dt><dd>{formatRupiah(totals.subtotal)}</dd></div>
        <div className="flex justify-between gap-2"><dt>Ongkir</dt><dd>{formatRupiah(totals.shipping + totals.shippingDiscount)}</dd></div>
        {totals.shippingDiscount > 0 && <div className="flex justify-between gap-2"><dt>Potongan ongkir</dt><dd>−{formatRupiah(totals.shippingDiscount)}</dd></div>}
        {totals.discount > 0 && <div className="flex justify-between gap-2"><dt>Diskon belanja</dt><dd>−{formatRupiah(totals.discount)}</dd></div>}
        <div className="flex justify-between gap-2 border-t border-border pt-2 font-bold"><dt>Total pembayaran</dt><dd>{formatRupiah(payment.amount)}</dd></div>
        {totals.cashback > 0 && (payment.status === "pending" || payment.status === "paid") &&
          <div className="flex justify-between gap-2 text-brand-dark"><dt>{payment.status === "paid" ? "Cashback diterima" : "Cashback setelah dibayar"}</dt><dd>{formatRupiah(totals.cashback)}</dd></div>}
      </dl>
      {demo && <p className="rounded-md bg-brand-tint p-3 text-sm text-brand-dark">Pembayaran uji lokal tanpa transaksi uang.</p>}
      {payment.status === "expired" && <p className="rounded-md bg-warning-soft p-3 text-sm text-warning">Pesanan dibatalkan karena batas pembayaran telah lewat.</p>}
      {payment.status === "pending" && <>
        {payment.expiresAt && <PaymentCountdown expiresAt={payment.expiresAt.getTime()} checking={checking} />}
        {checking && <p role="status" className="text-sm text-muted-foreground">WiseShop sedang mengonfirmasi status akhir pembayaran ke Midtrans. Status akan diperbarui otomatis.</p>}
        {payment.expiresAt && <p className="text-sm text-muted-foreground">Batas pembayaran {new Intl.DateTimeFormat("id-ID", {
          dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
        }).format(payment.expiresAt)} WIB</p>}
        {!!codes.length && <section className="grid gap-2 rounded-card border border-border bg-brand-tint/50 p-3">
          <h2 className="font-heading font-bold">Kode Pembayaran</h2>
          {checking && <p className="text-sm text-warning">Kode ini ditampilkan sebagai referensi setelah batas bayar lewat.</p>}
          {codes.map(({ label, code }) => <div key={label + code} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-card p-2">
            <div className="grid gap-1">
              <span className="text-sm text-muted-foreground">{label}</span>
              <strong className="break-all font-mono tabular-nums">{code}</strong>
            </div>
            <CopyCode code={code} label={`Salin ${label}`} />
          </div>)}
        </section>}
        {active && (demo ? demoPaymentsEnabled() ? <form action={payDemoOrder.bind(null, order.id)}>
          <Button type="submit">Selesaikan Pembayaran Uji</Button>
        </form> : <p>Pembayaran uji lokal sedang nonaktif.</p>
          : bank ? <section className="grid gap-3 rounded-card border border-border bg-brand-tint/50 p-3">
            <h2 className="font-heading font-bold">{paymentMethods[bank]}</h2>
            {!payment.paymentCode && <form action={changePayment}><Button type="submit" variant="secondary">Tampilkan Kode Pembayaran</Button></form>}
          </section>
          : clientKey && process.env.MIDTRANS_SERVER_KEY ? <PaymentButton orderId={order.id} clientKey={clientKey} snapHost={midtransEndpoints().snap} />
          : <p>Pembayaran Midtrans belum terhubung.</p>)}
        {active && !demo && process.env.MIDTRANS_SERVER_KEY && <details
          open={status === "metode-tidak-berubah" || status === "waktu-metode" || status === "metode"}
          className="rounded-md border border-border p-3">
          <summary className="cursor-pointer text-sm font-semibold text-brand-dark">Ganti Metode Pembayaran</summary>
          <form action={changePayment} className="mt-3 grid gap-2">
            <input type="hidden" name="reference" value={payment.reference} />
            <label className="grid gap-1 text-sm">Pilih metode baru
              <Select name="method" defaultValue="" required>
                <option value="" disabled>Pilih metode</option>
                {clientKey && <option value="snap">Pilih kanal di Midtrans</option>}
                {bankPaymentMethod.options.filter((method) => method !== bank).map((method) =>
                  <option key={method} value={method}>{paymentMethods[method]}</option>)}
              </Select>
            </label>
            <p className="text-sm text-muted-foreground">Midtrans akan menutup pembayaran lama. Batas waktu pembayaran tetap sama.</p>
            <Button type="submit" variant="outline" className="justify-self-start">Ganti Metode</Button>
          </form>
        </details>}
        {!demo && <form action={refresh}><Button type="submit" variant="outline">Periksa Status</Button></form>}
        <details id="batalkan-pesanan" className="rounded-md border border-border p-3">
          <summary className="cursor-pointer text-sm font-semibold text-destructive">Batalkan Pesanan</summary>
          <form action={cancelOrderPayment.bind(null, order.id)} className="mt-3 grid gap-2">
            <p className="text-sm text-muted-foreground">Pembatalan berlaku untuk semua pesanan yang dibayar bersama dalam transaksi ini.</p>
            <Button type="submit" variant="outline" className="justify-self-start text-destructive">Konfirmasi Pembatalan</Button>
          </form>
        </details>
      </>}
      {status === "gagal" && <p role="alert" className="text-promo">Status pembayaran belum dapat diperiksa. Coba lagi.</p>}
      {status === "gagal-demo" && <p role="alert" className="text-promo">Pembayaran uji belum berhasil. Coba lagi.</p>}
      {status === "kode" && <p role="alert" className="text-promo">Midtrans belum bisa menampilkan kode atau mengganti metode. Periksa status pembayaran lalu coba lagi.</p>}
      {status === "metode-tidak-berubah" && <p role="alert" className="text-promo">Midtrans belum mengonfirmasi penutupan pembayaran lama. Periksa status pembayaran sebelum mencoba lagi.</p>}
      {status === "izin-midtrans" && <p role="alert" className="text-promo">Midtrans menolak izin penutupan pembayaran. Hubungi pengelola WiseShop. Status pembayaran lama tetap berlaku.</p>}
      {status === "waktu-metode" && <p role="alert" className="text-promo">Waktu tersisa terlalu singkat untuk membuat pembayaran baru.</p>}
      {status === "metode" && <p role="alert" className="text-promo">Metode pembayaran tidak tersedia.</p>}
      {status === "gagal-batal" && payment.status === "pending" && <p role="alert" className="text-promo">Pembatalan belum dikonfirmasi oleh Midtrans. Periksa status pembayaran atau hubungi pengelola WiseShop.</p>}
      <Link href={`/pesanan/${order.id}`} className="font-bold text-brand-dark">Lihat Detail Pesanan</Link>
    </div>
  </section>;
}
