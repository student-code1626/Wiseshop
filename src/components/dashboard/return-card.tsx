import Link from "next/link";
import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/utils";
import { listReturns, returnLabels } from "@/server/returns";

export function ReturnCard({ entry, children }: { entry: Awaited<ReturnType<typeof listReturns>>[number]; children?: ReactNode }) {
  return <article id={`retur-${entry.orderId}`} className="grid gap-2 rounded-card border border-border bg-card p-4">
    <div className="flex flex-wrap justify-between gap-2">
      <h2 className="font-bold">Pesanan #{entry.orderId} · {entry.store}</h2>
      <p className="text-sm">{returnLabels[entry.status]}</p>
    </div>
    <p className="text-sm">{entry.buyer} · {formatRupiah(entry.total)}</p>
    <p className="whitespace-pre-wrap break-words text-sm">{entry.reason}</p>
    {entry.hasEvidence && <Link href={`/pesanan/${entry.orderId}/bukti-retur`} prefetch={false} className="text-sm font-semibold text-brand-dark">Lihat Foto Bukti</Link>}
    {entry.sellerNote && <p className="whitespace-pre-wrap text-sm">Tanggapan toko · {entry.sellerNote}</p>}
    {entry.adminNote && <p className="whitespace-pre-wrap text-sm">Catatan admin · {entry.adminNote}</p>}
    {entry.refundReference && <p className="text-sm">Referensi refund · {entry.refundReference}</p>}
    {children}
  </article>;
}
