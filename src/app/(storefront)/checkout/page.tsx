import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/access";
import { checkoutId, checkoutSelectionValue, readCheckoutSelection } from "@/lib/checkout-input";
import { isAvailable } from "@/server/cart";
import { checkoutOptions } from "@/server/checkout";
import { paymentMode } from "@/server/payment-mode";

type Props = { searchParams: Promise<{ status?: string; alamat?: string; pilih?: string; item?: string | string[] }> };
const messages: Record<string, string> = {
  alamat: "Pilih alamat pengiriman.",
  pilihan: "Periksa pilihan kurir dan voucher.",
  pembayaran: "Pilih metode pembayaran yang tersedia.",
  sandbox: "Pembayaran Sandbox belum terhubung.",
};

export default function CheckoutPage({ searchParams }: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat checkout…</p>}>
    <CheckoutContent searchParams={searchParams} />
  </Suspense>;
}

async function CheckoutContent({ searchParams }: Props) {
  const user = await requireUser();
  const { status, alamat, pilih, item } = await searchParams;
  const selection = readCheckoutSelection(pilih, item);
  const options = selection && await checkoutOptions(user.id, selection);
  const preferredAddress = checkoutId.safeParse(alamat).data;
  const preferredAddressId = options?.addresses.find(({ id }) => id === preferredAddress)?.id;
  const mode = paymentMode();
  const lines = options?.groups.flat() ?? [];
  const available = selection && lines.length === (selection.kind === "cart" ? selection.variantIds.length : 1)
    && lines.every((line) => isAvailable(line) && line.stock > 0);
  return <section className="mx-auto grid max-w-6xl gap-3 pt-3 pb-20 sm:gap-4 sm:pt-5 lg:pb-6">
    <header className="flex items-center gap-3 rounded-card border border-border bg-card px-4 py-3">
      <Link href="/keranjang" aria-label="Kembali ke keranjang" className="grid size-11 place-items-center rounded-md bg-brand-tint text-brand-dark"><Icon name="arrow_back" /></Link>
      <h1 className="font-heading text-headline font-extrabold">Checkout</h1>
    </header>
    {status && <p role="alert" className="text-promo">{Object.hasOwn(messages, status) ? messages[status] : status}</p>}
    {available && selection && options ? <CheckoutForm key={checkoutSelectionValue(selection) + ":" + (preferredAddressId ?? "")}
      {...options} mode={mode} selection={checkoutSelectionValue(selection)} requestId={randomUUID()}
      preferredAddressId={preferredAddressId} snapAvailable={mode === "midtrans" && Boolean(process.env.MIDTRANS_CLIENT_KEY)} />
      : <p>{selection ? "Barang yang dipilih tidak tersedia atau stoknya berubah." : "Pilih barang yang ingin dibeli dari keranjang terlebih dahulu."}</p>}
  </section>;
}
