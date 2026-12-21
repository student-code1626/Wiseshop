import Link from "next/link";
import { refreshTracking, submitReturn } from "@/app/(storefront)/pesanan/after-sale-actions";
import { Button, Input } from "@/components/ui/controls";
import type { shipments } from "@/db/schema";
import { readOrderReturn, returnLabels } from "@/server/returns";
import { trackingCourier } from "@/server/tracking";

const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const trackingMessages: Record<string, string> = {
  recent: "Pelacakan dapat diperbarui setiap 30 menit per resi.",
  failed: "Kurir belum mengembalikan data terbaru. Riwayat yang ada tetap ditampilkan.",
  unavailable: "Pelacakan langsung belum tersedia untuk resi ini.",
};
const returnMessages: Record<string, string> = {
  invalid: "Tulis alasan dengan panjang 10–1.000 karakter.",
  bukti: "Pilih foto bukti JPEG, PNG, atau WebP berukuran maksimal 500 KB.",
  "tidak-tersedia": "Retur tidak bisa diajukan untuk pesanan ini atau sudah tercatat.",
};

export function OrderTracking({ orderId, shipment, status }: { orderId: number; shipment: typeof shipments.$inferSelect; status?: string }) {
  const timeline = [
    ...(shipment.deliveredAt ? [{ note: "Paket tercatat sudah tiba", at: shipment.deliveredAt.toISOString() }] : []),
    ...(shipment.shippedAt ? [{ note: "Toko mengirim paket", at: shipment.shippedAt.toISOString() }] : []),
  ];
  const events = shipment.courierHistory?.length ? shipment.courierHistory : timeline;
  const live = shipment.trackingNumber && process.env.BITESHIP_API_KEY && trackingCourier(shipment.courier);
  return <div className="grid gap-2">
    {!!events.length && <ol className="grid gap-2 border-l border-border pl-3 text-sm">
      {events.map(({ note, at }, index) => <li key={at + index}>
        <p>{note}</p><time dateTime={at} className="text-muted-foreground">{date.format(new Date(at))} WIB</time>
      </li>)}
    </ol>}
    {events.length > 0 && !shipment.courierHistory?.length && <p className="text-sm text-muted-foreground">Riwayat saat ini berasal dari pembaruan toko.</p>}
    {live && <form action={refreshTracking.bind(null, orderId)}><Button type="submit" variant="outline">Perbarui Pelacakan Kurir</Button></form>}
    {status && Object.hasOwn(trackingMessages, status) && <p role="status" className="text-sm">{trackingMessages[status]}</p>}
  </div>;
}

export function OrderReturn({ orderId, entry, canRequest, status }: {
  orderId: number; entry: Awaited<ReturnType<typeof readOrderReturn>>; canRequest: boolean; status?: string;
}) {
  if (!entry && !canRequest && !status) return null;
  return <section id="retur" className="grid scroll-mt-24 gap-3 rounded-card border border-border bg-card p-4">
    <h2 className="font-heading text-title font-bold">Retur dan Pengembalian Dana</h2>
    {status && Object.hasOwn(returnMessages, status) && <p role="alert" className="text-sm text-destructive">{returnMessages[status]}</p>}
    {entry ? <>
      <p className="font-semibold">{returnLabels[entry.status]}</p>
      <p className="whitespace-pre-wrap text-sm">{entry.reason}</p>
      {entry.sellerNote && <p className="whitespace-pre-wrap text-sm">Tanggapan toko · {entry.sellerNote}</p>}
      {entry.adminNote && <p className="whitespace-pre-wrap text-sm">Catatan admin · {entry.adminNote}</p>}
      {entry.hasEvidence && <Link href={`/pesanan/${orderId}/bukti-retur`} className="text-sm font-semibold text-brand-dark">Lihat Foto Bukti</Link>}
    </> : canRequest && <details open={status ? true : undefined}>
      <summary className="cursor-pointer text-sm font-semibold text-brand-dark">Ajukan Retur Pesanan</summary>
      <form action={submitReturn.bind(null, orderId)} className="mt-3 grid max-w-xl gap-3">
        <label className="grid gap-1 text-sm">Alasan retur atau keluhan
          <textarea name="reason" required minLength={10} maxLength={1000} rows={3} className="rounded-md border border-border p-2" />
        </label>
        <label className="grid gap-1 text-sm">Foto bukti (opsional, maksimal 500 KB)
          <Input type="file" name="evidence" accept="image/jpeg,image/png,image/webp" />
        </label>
        <Button type="submit" className="justify-self-start">Kirim Pengajuan</Button>
      </form>
    </details>}
  </section>;
}
