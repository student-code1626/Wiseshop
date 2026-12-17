import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { Button, buttonClass } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { sellerProducts, sellerStore } from "@/server/seller";
import { archiveSellerProduct } from "../actions";

export default function SellerProductsPage() {
  return <Suspense fallback={<DashboardLoading />}><SellerProducts /></Suspense>;
}

async function SellerProducts() {
  const owner = await requireRole("seller");
  const store = await sellerStore(owner.id);
  const products = store ? await sellerProducts(store.id) : [];
  return <section className="grid gap-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="font-heading text-headline font-extrabold">Produk Saya</h1>
      {store?.status === "approved" && <Link className={buttonClass("secondary")} href="/penjual/produk/baru">Tambah Produk Baru</Link>}
    </div>
    {!products.length && <p>Belum ada produk.</p>}
    {products.map((product) => <article key={product.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card p-4">
      <div><h2 className="font-bold">{product.name}</h2>
        <p className="text-sm text-muted-foreground">{formatRupiah(product.price)} · {{ active: "Aktif", draft: "Draf", hidden: "Disembunyikan" }[product.status]}</p>
      </div>
      {store?.status === "approved" && <div className="flex flex-wrap gap-2">
        <Link className={buttonClass("outline")} href={`/penjual/produk/baru?id=${product.id}`}>Ubah</Link>
        {product.status === "active" && <form action={archiveSellerProduct}>
          <input type="hidden" name="id" value={product.id} />
          <Button type="submit" variant="ghost">Arsipkan</Button>
        </form>}
      </div>}
    </article>)}
  </section>;
}
