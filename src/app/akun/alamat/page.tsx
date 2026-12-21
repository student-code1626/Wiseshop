import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AddressForm } from "@/components/auth/address-form";
import { Button } from "@/components/ui/controls";
import { getDb } from "@/db";
import { addresses } from "@/db/schema";
import { requireUser } from "@/lib/access";
import { checkoutHref, checkoutSelectionValue, readCheckoutSelection } from "@/lib/checkout-input";
import { removeAddress } from "./actions";

type Props = { searchParams: Promise<{ status?: string; lanjut?: string; pilih?: string }> };

export default function AddressesPage({ searchParams }: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat alamat…</p>}>
    <AddressesContent searchParams={searchParams} />
  </Suspense>;
}

async function AddressesContent({ searchParams }: Props) {
  const owner = await requireUser();
  const [entries, params] = await Promise.all([
    getDb().select().from(addresses).where(eq(addresses.userId, owner.id)).orderBy(desc(addresses.isDefault), addresses.id),
    searchParams,
  ]);
  const checkout = params.lanjut === "checkout";
  const selection = checkout ? readCheckoutSelection(params.pilih) : undefined;
  const selectionValue = selection ? checkoutSelectionValue(selection) : undefined;
  return <section className="mx-auto grid max-w-3xl gap-4 p-4 sm:p-6">
    <div className="flex flex-wrap gap-4 text-sm font-bold text-brand-dark">
      <Link href="/akun">Akun</Link>
      <Link href={checkoutHref(selection)}>Checkout</Link>
    </div>
    <h1 className="font-heading text-headline font-extrabold">Alamat Pengiriman</h1>
    {params.status === "invalid" && <p role="alert" className="text-promo">Periksa nomor HP, pilih wilayah dari hasil pencarian, dan lengkapi alamat.</p>}
    {!entries.length && <p>Belum ada alamat tersimpan.</p>}
    {entries.map((address) => <details key={address.id} className="rounded-card border border-border bg-card p-4">
      <summary className="cursor-pointer font-bold">{address.label}{address.isDefault ? " · Utama" : ""}</summary>
      <div className="mt-3 grid gap-3">
        {checkout && <Link className="inline-flex min-h-11 items-center font-bold text-brand-dark"
          href={checkoutHref(selection, { alamat: String(address.id) })}>Pakai alamat ini</Link>}
        <AddressForm address={address} checkout={checkout} selection={selectionValue} />
        <form action={removeAddress}>
          <input type="hidden" name="id" value={address.id} />
          {checkout && <input type="hidden" name="lanjut" value="checkout" />}
          {selectionValue && <input type="hidden" name="pilih" value={selectionValue} />}
          <Button type="submit" variant="outline">Hapus Alamat</Button>
        </form>
      </div>
    </details>)}
    <section id="tambah-alamat" className="grid scroll-mt-4 gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Tambah Alamat</h2>
      <AddressForm checkout={checkout} selection={selectionValue} />
    </section>
  </section>;
}
