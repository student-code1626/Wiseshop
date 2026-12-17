import { desc, eq } from "drizzle-orm";
import { AdminSection } from "@/components/dashboard/admin-section";
import { Button } from "@/components/ui/controls";
import { getDb } from "@/db";
import { products, stores } from "@/db/schema";
import { requireRole } from "@/lib/access";
import { moderateProduct } from "../actions";

type Props = { searchParams: Promise<{ status?: string }> };

export default function AdminProductsPage(props: Props) {
  return <AdminSection title="Moderasi Produk"><ProductList {...props} /></AdminSection>;
}

async function ProductList({ searchParams }: Props) {
  await requireRole("admin");
  const { status } = await searchParams;
  const entries = await getDb().select({ product: products, store: stores.name }).from(products)
    .innerJoin(stores, eq(products.storeId, stores.id))
    .where(status === "hidden" || status === "draft" || status === "active" ? eq(products.status, status) : undefined)
    .orderBy(desc(products.id));
  return <div className="grid gap-3">
    <form className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm">Status
        <select name="status" defaultValue={status ?? ""} className="min-h-11 rounded-md border border-border bg-card px-2">
          <option value="">Semua</option><option value="active">Aktif</option><option value="draft">Draf</option><option value="hidden">Disembunyikan</option>
        </select>
      </label>
      <Button type="submit" variant="outline">Terapkan</Button>
    </form>
    {!entries.length && <p>Belum ada produk dengan status ini.</p>}
    {entries.map(({ product, store }) => <details key={product.id} className="rounded-card border border-border bg-card p-4">
      <summary className="cursor-pointer font-bold">{product.name} · {store} · {{ active: "Aktif", draft: "Draf", hidden: "Disembunyikan" }[product.status]}</summary>
      <p className="my-3 whitespace-pre-wrap text-sm">{product.description}</p>
      <form action={moderateProduct}>
        <input type="hidden" name="id" value={product.id} />
        <Button type="submit" name="status" value={product.status === "hidden" ? "draft" : "hidden"} variant="outline">
          {product.status === "hidden" ? "Kembalikan ke Draf" : "Sembunyikan"}
        </Button>
      </form>
    </details>)}
  </div>;
}
