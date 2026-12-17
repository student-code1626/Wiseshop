import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Input, Select } from "@/components/ui/controls";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { requireUser } from "@/lib/access";
import { getDb } from "@/db";
import { shippingRates } from "@/db/schema";
import { sellerStore } from "@/server/seller";
import { registerShop } from "../actions";

type Props = { searchParams: Promise<{ status?: string }> };

export default function SellerRegistrationPage({ searchParams }: Props) {
  return <Suspense fallback={<DashboardLoading />}><Registration searchParams={searchParams} /></Suspense>;
}

async function Registration({ searchParams }: Props) {
  const [owner, { status }] = await Promise.all([requireUser(), searchParams]);
  if (owner.role === "admin") notFound();
  const [store, cities] = await Promise.all([
    sellerStore(owner.id),
    getDb().selectDistinct({ name: shippingRates.originCity }).from(shippingRates).orderBy(shippingRates.originCity),
  ]);
  return <section className="mx-auto grid max-w-2xl gap-4">
    <h1 className="font-heading text-headline font-extrabold">Daftar sebagai Penjual</h1>
    {store ? <div className="grid gap-2 rounded-card border border-border bg-card p-4">
      <p className="font-bold">{store.name}</p>
      <p>{{
        pending: "Toko menunggu verifikasi admin.", approved: "Toko telah disetujui.",
        rejected: "Pendaftaran toko ditolak.", suspended: "Toko ditangguhkan.",
      }[store.status]}</p>
      {store.status === "approved" && <Link href="/penjual" className="font-bold text-brand-dark">Buka Seller Center</Link>}
    </div> : <form action={registerShop} className="grid gap-3 rounded-card border border-border bg-card p-4">
      {status === "invalid" && <p role="alert" className="text-promo">Periksa nama, kota, dan deskripsi toko.</p>}
      <label className="grid gap-1 text-sm">Nama toko <Input name="name" required minLength={2} maxLength={160} /></label>
      <label className="grid gap-1 text-sm">Kota pengiriman
        <Select name="city" required>{cities.map(({ name }) => <option key={name}>{name}</option>)}</Select>
      </label>
      <label className="grid gap-1 text-sm">Deskripsi toko
        <textarea name="description" required minLength={10} maxLength={4000} className="min-h-24 rounded-md border border-border p-2" />
      </label>
      <Button type="submit" className="justify-self-start" disabled={!cities.length}>Ajukan Verifikasi</Button>
    </form>}
  </section>;
}
