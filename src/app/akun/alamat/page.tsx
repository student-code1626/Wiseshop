import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { Button, Input } from "@/components/ui/controls";
import { getDb } from "@/db";
import { addresses } from "@/db/schema";
import { requireUser } from "@/lib/access";
import { removeAddress, saveAddress } from "./actions";

type Address = typeof addresses.$inferSelect;
type Props = { searchParams: Promise<{ status?: string; lanjut?: string }> };

const fields = [
  { name: "label", label: "Label alamat", max: 80 },
  { name: "recipient", label: "Nama penerima", max: 160 },
  { name: "phone", label: "Nomor ponsel", max: 24 },
  { name: "province", label: "Provinsi", max: 100 },
  { name: "city", label: "Kota atau kabupaten", max: 100 },
  { name: "district", label: "Kecamatan", max: 100 },
  { name: "postalCode", label: "Kode pos", max: 5 },
  { name: "streetAddress", label: "Alamat lengkap", max: 500 },
] as const;

function AddressForm({ address, checkout }: { address?: Address; checkout: boolean }) {
  return <form action={saveAddress} className="grid gap-3 sm:grid-cols-2">
    {address && <input type="hidden" name="id" value={address.id} />}
    {checkout && <input type="hidden" name="lanjut" value="checkout" />}
    {fields.map((field) => <label key={field.name} className="grid gap-1 text-sm">
      {field.label}
      <Input name={field.name} maxLength={field.max} required defaultValue={address?.[field.name]}
        inputMode={field.name === "postalCode" ? "numeric" : field.name === "phone" ? "tel" : undefined}
        pattern={field.name === "postalCode" ? "[0-9]{5}" : undefined} />
    </label>)}
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} />
      Jadikan alamat utama
    </label>
    <Button type="submit">Simpan Alamat</Button>
  </form>;
}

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
  return <main className="mx-auto grid max-w-3xl gap-4 p-4 sm:p-6">
    <div className="flex flex-wrap gap-4 text-sm font-bold text-brand-dark">
      <Link href="/akun">Akun</Link>
      <Link href="/checkout">Checkout</Link>
    </div>
    <h1 className="font-heading text-headline font-extrabold">Alamat Pengiriman</h1>
    {params.status === "invalid" && <p role="alert" className="text-promo">Periksa nomor ponsel, kode pos, dan kelengkapan alamat.</p>}
    {!entries.length && <p>Belum ada alamat tersimpan.</p>}
    {entries.map((address) => <details key={address.id} className="rounded-card border border-border bg-card p-4">
      <summary className="cursor-pointer font-bold">{address.label}{address.isDefault ? " · Utama" : ""}</summary>
      <div className="mt-3 grid gap-3">
        <AddressForm address={address} checkout={params.lanjut === "checkout"} />
        <form action={removeAddress}>
          <input type="hidden" name="id" value={address.id} />
          <Button type="submit" variant="outline">Hapus Alamat</Button>
        </form>
      </div>
    </details>)}
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Tambah Alamat</h2>
      <AddressForm checkout={params.lanjut === "checkout"} />
    </section>
  </main>;
}
