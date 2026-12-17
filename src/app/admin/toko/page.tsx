import { desc } from "drizzle-orm";
import { AdminSection } from "@/components/dashboard/admin-section";
import { Button } from "@/components/ui/controls";
import { getDb } from "@/db";
import { stores } from "@/db/schema";
import { requireRole } from "@/lib/access";
import { changeStoreStatus } from "../actions";

export default function AdminStoresPage() {
  return <AdminSection title="Verifikasi Penjual"><StoreList /></AdminSection>;
}

async function StoreList() {
  await requireRole("admin");
  const entries = await getDb().select().from(stores).orderBy(desc(stores.id));
  return !entries.length ? <p>Belum ada toko.</p> : entries.map((store) => <article key={store.id} className="grid gap-3 rounded-card border border-border bg-card p-4">
    <div className="flex flex-wrap justify-between gap-2">
      <h2 className="font-bold">{store.name} · {store.city}</h2>
      <p>{{ pending: "Menunggu verifikasi", approved: "Aktif", rejected: "Ditolak", suspended: "Ditangguhkan" }[store.status]}</p>
    </div>
    <p className="text-sm">{store.description}</p>
    <form action={changeStoreStatus} className="flex flex-wrap gap-2">
      <input type="hidden" name="id" value={store.id} />
      {store.status !== "approved" && <Button type="submit" name="status" value="approved">Setujui</Button>}
      {store.status === "pending" && <Button type="submit" name="status" value="rejected" variant="outline">Tolak</Button>}
      {store.status === "approved" && <Button type="submit" name="status" value="suspended" variant="outline">Tangguhkan</Button>}
    </form>
  </article>);
}
