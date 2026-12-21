import { AdminSection } from "@/components/dashboard/admin-section";
import { ReturnCard } from "@/components/dashboard/return-card";
import { Button, Input } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { listReturns } from "@/server/returns";
import { operateReturn } from "../operasi-actions";

const messages: Record<string, string> = {
  saved: "Keputusan tercatat.", refunded: "Refund dikonfirmasi.", waiting: "Refund belum dikonfirmasi oleh penyedia. Periksa kembali nanti.",
  unsupported: "Pembayaran ini tidak dapat direfund otomatis. Periksa kanal dan lakukan pengembalian melalui prosedur manual jika berlaku.",
  invalid: "Periksa catatan, referensi, dan status pengajuan.", permission: "Server Key tidak memiliki izin refund Midtrans.",
  failed: "Refund belum dapat dikonfirmasi. Periksa referensi di Midtrans sebelum mencoba lagi.",
};

export default function AdminReturnsPage({ searchParams }: PageProps<"/admin/retur">) {
  return <AdminSection title="Retur Pesanan"><Queue searchParams={searchParams} /></AdminSection>;
}

async function Queue({ searchParams }: Pick<PageProps<"/admin/retur">, "searchParams">) {
  await requireRole("admin");
  const [{ status }, entries] = await Promise.all([searchParams, listReturns()]);
  return <div className="grid gap-3">
    {typeof status === "string" && Object.hasOwn(messages, status) && <p role="status">{messages[status]}</p>}
    {!entries.length && <p>Belum ada pengajuan retur.</p>}
    {entries.map((entry) => <ReturnCard key={entry.orderId} entry={entry}>
      {entry.status === "requested" && <form action={operateReturn.bind(null, entry.orderId)} className="grid gap-2">
        <label className="grid gap-1 text-sm">Alasan keputusan<Input name="detail" required maxLength={500} /></label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="intent" value="approved" variant="secondary">Setujui Retur</Button>
          <Button type="submit" name="intent" value="rejected" variant="outline">Tolak Retur</Button>
        </div>
      </form>}
      {entry.status === "approved" && <details className="rounded-md border border-border p-3">
        <summary className="cursor-pointer font-semibold">Pengembalian Dana</summary>
        <form action={operateReturn.bind(null, entry.orderId)} className="mt-2">
          <Button type="submit" name="intent" value="online" variant="outline">
            {entry.refundStartedAt ? "Periksa atau Coba Ulang Refund Midtrans" : "Ajukan Refund ke Midtrans"}
          </Button>
        </form>
        {!entry.refundStartedAt && <form action={operateReturn.bind(null, entry.orderId)} className="mt-3 grid gap-2">
          <label className="grid gap-1 text-sm">Referensi transfer yang sudah berhasil
            <Input name="detail" required maxLength={100} />
          </label>
          <Button type="submit" name="intent" value="manual" variant="outline" className="justify-self-start">Catat Refund Manual</Button>
        </form>}
      </details>}
    </ReturnCard>)}
  </div>;
}
