import Link from "next/link";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import { requireUser } from "@/lib/access";
import { isAvailable } from "@/server/cart";
import { checkoutOptions } from "@/server/checkout";
import { paymentMode } from "@/server/payment-mode";

type Props = { searchParams: Promise<{ status?: string }> };
const messages: Record<string, string> = {
  alamat: "Pilih alamat pengiriman.",
  pilihan: "Periksa pilihan kurir dan voucher.",
  sandbox: "Pembayaran Sandbox belum terhubung.",
};

export default function CheckoutPage({ searchParams }: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat checkout…</p>}>
    <CheckoutContent searchParams={searchParams} />
  </Suspense>;
}

async function CheckoutContent({ searchParams }: Props) {
  const user = await requireUser();
  const [options, { status }] = await Promise.all([checkoutOptions(user.id), searchParams]);
  const available = options.groups.length > 0 && options.groups.flat().every((line) => isAvailable(line) && line.quantity <= line.stock);
  return <section className="mx-auto grid max-w-6xl gap-4 p-4 sm:p-6">
    <Link href="/keranjang" className="text-sm font-bold text-brand-dark">Kembali ke keranjang</Link>
    <h1 className="font-heading text-headline font-extrabold">Checkout</h1>
    {status && <p role="alert" className="text-promo">{Object.hasOwn(messages, status) ? messages[status] : status}</p>}
    {available ? <CheckoutForm {...options} mode={paymentMode()} /> : <p>Keranjang kosong atau stok barang berubah.</p>}
  </section>;
}
