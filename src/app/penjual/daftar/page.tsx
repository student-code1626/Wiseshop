import { BadgeCheck, Package, Store } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardLoading, DashboardPanel } from "@/components/dashboard/dashboard-panel";
import { SellerSubmit } from "@/components/dashboard/seller-submit";
import { SellerNotice, SellerPageHeader, ShopStatus } from "@/components/dashboard/seller-ui";
import { Input, Select, buttonClass } from "@/components/ui/controls";
import { getDb } from "@/db";
import { shippingRates } from "@/db/schema";
import { requireUser } from "@/lib/access";
import { sellerStore } from "@/server/seller";
import { registerShop } from "../actions";

export default function SellerRegistrationPage(props: PageProps<"/penjual/daftar">) {
  return <Suspense fallback={<DashboardLoading />}><Registration {...props} /></Suspense>;
}

async function Registration({ searchParams }: PageProps<"/penjual/daftar">) {
  const [owner, { status }] = await Promise.all([requireUser(), searchParams]);
  if (owner.role === "admin") notFound();
  const [store, cities] = await Promise.all([
    sellerStore(owner.id),
    getDb().selectDistinct({ name: shippingRates.originCity }).from(shippingRates).orderBy(shippingRates.originCity),
  ]);
  const editable = !store || store.status === "rejected";

  return <div className="mx-auto grid max-w-5xl min-w-0 gap-5">
    <SellerPageHeader title={store ? "Pendaftaran Toko" : "Daftar sebagai Penjual"}
      description={editable ? "Lengkapi profil toko untuk diajukan ke verifikasi WiseShop." : undefined} />
    {status === "invalid" && <SellerNotice tone="error">Periksa kembali nama, kota pengiriman, dan deskripsi toko.</SellerNotice>}
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <DashboardPanel title={editable ? "Profil Toko" : "Status Verifikasi"}>
        {editable ? <form action={registerShop} className="grid min-w-0 gap-4 p-4 lg:p-6">
          {store && <SellerNotice tone="error">Pendaftaran sebelumnya ditolak. Perbarui profil untuk mengajukan ulang.</SellerNotice>}
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Nama toko
            <Input name="name" required minLength={2} maxLength={160} defaultValue={store?.name} />
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Kota pengiriman
            <Select name="city" required defaultValue={store?.city ?? ""}>
              <option value="" disabled>Pilih kota</option>{cities.map(({ name }) => <option key={name}>{name}</option>)}
            </Select>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Deskripsi toko
            <textarea name="description" required minLength={10} maxLength={4000} defaultValue={store?.description}
              className="min-h-28 w-full resize-y rounded-md border border-border p-3 text-sm font-normal" />
          </label>
          {!cities.length && <SellerNotice>Kota pengiriman belum tersedia. Coba kembali setelah tarif ditambahkan.</SellerNotice>}
          <SellerSubmit className="justify-self-start" disabled={!cities.length}>{store ? "Ajukan Ulang" : "Ajukan Verifikasi"}</SellerSubmit>
        </form> : <div className="space-y-4 p-4 lg:p-6">
          <div className="flex flex-wrap items-center gap-3"><p className="font-heading text-section font-bold wrap-anywhere">{store.name}</p><ShopStatus status={store.status} /></div>
          <p className="text-sm text-muted-foreground">{store.city}</p>
          {store.status === "pending" && <SellerNotice>Profil toko sedang ditinjau admin WiseShop.</SellerNotice>}
          {store.status === "suspended" && <SellerNotice tone="error">Pengelolaan toko sedang dibatasi.</SellerNotice>}
          {store.status === "approved" && <Link href="/penjual" className={buttonClass("secondary")}>Buka Seller Center</Link>}
        </div>}
      </DashboardPanel>
      <section className="min-w-0 space-y-4 rounded-card border border-brand-dark/15 bg-brand-tint p-4 lg:p-6">
        <h2 className="font-heading text-section font-bold">Tahap Pendaftaran</h2>
        <ol className="space-y-4">
          {[
            { title: "Lengkapi profil", body: "Isi nama dan kota asal pengiriman.", icon: Store },
            { title: "Tinjauan admin", body: "Status pengajuan tersedia di halaman ini.", icon: BadgeCheck },
            { title: "Mulai berjualan", body: "Tambahkan produk setelah toko disetujui.", icon: Package },
          ].map(({ title, body, icon: Icon }) => <li key={title} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-card text-brand-dark"><Icon aria-hidden="true" className="size-5" /></span>
            <div><p className="text-sm font-semibold">{title}</p><p className="text-sm text-muted-foreground">{body}</p></div>
          </li>)}
        </ol>
      </section>
    </div>
  </div>;
}
