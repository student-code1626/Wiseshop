import { AdminSection } from "@/components/dashboard/admin-section";
import { Button, Input } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { listPayouts, payoutLabels } from "@/server/payouts";
import { operatePayout } from "../operasi-actions";

export default function AdminPayoutPage({ searchParams }: PageProps<"/admin/pencairan">) {
  return <AdminSection title="Pencairan Penjual"><Queue searchParams={searchParams} /></AdminSection>;
}

async function Queue({ searchParams }: Pick<PageProps<"/admin/pencairan">, "searchParams">) {
  await requireRole("admin");
  const [{ status }, entries] = await Promise.all([searchParams, listPayouts()]);
  return <div className="grid gap-3">
    <p className="text-sm text-muted-foreground">Transfer dilakukan melalui kanal bank pengelola. Masukkan nomor referensi setelah transfer berhasil.</p>
    {status === "saved" && <p role="status">Status pencairan diperbarui.</p>}
    {status === "invalid" && <p role="alert">Pencairan belum diperbarui. Periksa saldo, status permintaan, atau referensi transfer.</p>}
    {!entries.length && <p>Belum ada pencairan.</p>}
    {entries.map(({ payout, store }) => <article key={payout.id} id={`pencairan-${payout.id}`} className="grid gap-2 rounded-card border border-border bg-card p-4">
      <h2 className="font-bold">#{payout.id} · {store} · {formatRupiah(payout.amount)}</h2>
      <p>{payoutLabels[payout.status]}</p>
      <p className="text-sm">{payout.bank} · {payout.status === "paid" || payout.status === "rejected" ? "•••• " + payout.accountNumber.slice(-4) : payout.accountNumber} · {payout.accountHolder}</p>
      {payout.transferReference && <p className="text-sm">Referensi transfer · {payout.transferReference}</p>}
      {payout.note && <p className="text-sm">{payout.note}</p>}
      {payout.status === "requested" && <form action={operatePayout.bind(null, payout.id)}>
        <Button type="submit" name="intent" value="approve" variant="secondary">Setujui untuk Transfer</Button>
      </form>}
      {payout.status === "processing" && <form action={operatePayout.bind(null, payout.id)} className="grid gap-2">
        <label className="grid gap-1 text-sm">Referensi transfer berhasil<Input name="detail" minLength={3} maxLength={100} required /></label>
        <Button type="submit" name="intent" value="paid" variant="secondary" className="justify-self-start">Catat Transfer Berhasil</Button>
      </form>}
      {(payout.status === "requested" || payout.status === "processing") && <details>
        <summary className="cursor-pointer text-sm text-destructive">Tolak permintaan yang belum ditransfer</summary>
        <form action={operatePayout.bind(null, payout.id)} className="mt-2 grid gap-2">
          <label className="grid gap-1 text-sm">Alasan penolakan<Input name="detail" required minLength={3} maxLength={500} /></label>
          <Button type="submit" name="intent" value="reject" variant="outline" className="justify-self-start">Tolak Pencairan</Button>
        </form>
      </details>}
    </article>)}
  </div>;
}
