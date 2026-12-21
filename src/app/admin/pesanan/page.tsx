import { desc, eq } from "drizzle-orm";
import { AdminSection } from "@/components/dashboard/admin-section";
import { Button, Select } from "@/components/ui/controls";
import { getDb } from "@/db";
import { orders, stores, user } from "@/db/schema";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { orderStatus } from "@/server/orders";

type Props = { searchParams: Promise<{ status?: string }> };

export default function AdminOrdersPage(props: Props) {
  return <AdminSection title="Semua Pesanan"><OrderList {...props} /></AdminSection>;
}

async function OrderList({ searchParams }: Props) {
  await requireRole("admin");
  const { status } = await searchParams;
  const filter = (Object.keys(orderStatus) as (keyof typeof orderStatus)[]).find((key) => key === status);
  const entries = await getDb().select({ order: orders, store: stores.name, buyer: user.name }).from(orders)
    .innerJoin(stores, eq(orders.storeId, stores.id)).innerJoin(user, eq(orders.userId, user.id))
    .where(filter ? eq(orders.status, filter) : undefined).orderBy(desc(orders.id));
  return <div className="grid gap-3">
    <form className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm">Status <Select name="status" defaultValue={filter ?? ""}>
        <option value="">Semua</option>
        {Object.entries(orderStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Select></label>
      <Button type="submit" variant="outline">Terapkan</Button>
    </form>
    {!entries.length && <p>Belum ada pesanan dengan status ini.</p>}
    {entries.map(({ order, store, buyer }) => <article key={order.id} className="grid gap-2 rounded-card border border-border bg-card p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="font-bold">Pesanan #{order.id} · {store}</h2><p>{orderStatus[order.status]}</p>
      </div>
      <p className="text-sm">{buyer} · {formatRupiah(order.total)}</p>
    </article>)}
  </div>;
}
