import { ImageIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { SellerSubmit } from "@/components/dashboard/seller-submit";
import { SellerFilters, SellerNotice, SellerPageHeader, SellerUnavailable } from "@/components/dashboard/seller-ui";
import { Badge, buttonClass } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";
import { requireRole } from "@/lib/access";
import { formatRupiah } from "@/lib/utils";
import { listReturns, returnLabels } from "@/server/returns";
import { sellerStore } from "@/server/seller";
import { sellerReturnNote } from "../operasi-actions";

const tone = { requested: "warning", approved: "brand", rejected: "promo", refunded: "success" } as const;

export default function SellerReturnsPage(props: PageProps<"/penjual/retur">) {
  return <Suspense fallback={<DashboardLoading />}><Queue {...props} /></Suspense>;
}

async function Queue({ searchParams }: PageProps<"/penjual/retur">) {
  const [seller, query] = await Promise.all([requireRole("seller"), searchParams]);
  const store = await sellerStore(seller.id);
  const entries = store?.status === "approved" ? await listReturns(store.id) : [];
  const pending = entries.filter(({ status }) => status === "requested");
  const resolved = entries.filter(({ status }) => status !== "requested");
  const selected = query.filter === "menunggu" || query.filter === "diputuskan" ? query.filter : "";
  const visible = selected === "menunggu" ? pending : selected === "diputuskan" ? resolved : entries;

  return <div className="grid min-w-0 gap-5">
    <SellerPageHeader title="Retur Toko" description="Tinjau bukti dari pembeli dan berikan tanggapan sebelum keputusan admin." />
    {store?.status !== "approved" && <SellerUnavailable status={store?.status} />}
    {query.status === "saved" && <SellerNotice tone="success">Tanggapan tersimpan.</SellerNotice>}
    {query.status === "invalid" && <SellerNotice tone="error">Periksa isi tanggapan dan pastikan pengajuan masih menunggu pemeriksaan.</SellerNotice>}
    <div className="min-w-0 overflow-hidden rounded-card border border-border bg-card">
      <SellerFilters items={[
        { href: "/penjual/retur", label: "Semua", selected: selected === "", total: entries.length },
        { href: "/penjual/retur?filter=menunggu", label: "Menunggu", selected: selected === "menunggu", total: pending.length },
        { href: "/penjual/retur?filter=diputuskan", label: "Sudah Diputuskan", selected: selected === "diputuskan", total: resolved.length },
      ]} />
    </div>
    {!visible.length && <EmptyState title={entries.length ? "Tidak ada retur dengan status ini" : "Belum ada retur untuk toko ini"} />}
    {visible.map((entry) => <article key={entry.orderId} id={`retur-${entry.orderId}`} className="min-w-0 scroll-mt-24 overflow-hidden rounded-card border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border bg-muted/60 px-4 py-3 lg:px-5">
        <div className="min-w-0"><h2 className="font-heading font-bold">Retur Pesanan #{entry.orderId}</h2>
          <p className="text-sm text-muted-foreground wrap-anywhere">{entry.buyer} · {formatRupiah(entry.total)}</p></div>
        <Badge tone={tone[entry.status]} className="rounded-full px-2.5 py-1.5">{returnLabels[entry.status]}</Badge>
      </header>
      <div className="grid gap-4 p-4 lg:p-5">
        <div><p className="text-sm font-semibold">Alasan pembeli</p>
          <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground wrap-anywhere">{entry.reason}</p></div>
        {entry.hasEvidence && <Link href={`/pesanan/${entry.orderId}/bukti-retur`} prefetch={false} className={buttonClass("outline", "justify-self-start")}>
          <ImageIcon aria-hidden="true" className="size-4" /> Lihat Foto Bukti
        </Link>}
        {entry.sellerNote && <div className="rounded-md bg-brand-tint p-3">
          <p className="text-sm font-semibold text-brand-dark">Tanggapan toko</p>
          <p className="mt-1 text-sm whitespace-pre-wrap wrap-anywhere">{entry.sellerNote}</p>
        </div>}
        {entry.adminNote && <div><p className="text-sm font-semibold">Catatan admin</p><p className="text-sm whitespace-pre-wrap wrap-anywhere">{entry.adminNote}</p></div>}
        {entry.refundReference && <p className="text-sm wrap-anywhere">Referensi refund · {entry.refundReference}</p>}
      </div>
      {entry.status === "requested" && <form action={sellerReturnNote.bind(null, entry.orderId)} className="grid gap-3 border-t border-border p-4 lg:p-5">
        <label className="grid gap-1.5 text-sm font-semibold">{entry.sellerNote ? "Perbarui tanggapan" : "Tanggapan toko"}
          <textarea name="note" defaultValue={entry.sellerNote ?? ""} required minLength={3} maxLength={500}
            className="min-h-24 w-full resize-y rounded-md border border-border px-3 py-2.5 text-sm font-normal" />
        </label>
        <SellerSubmit variant="secondary" className="justify-self-end">Simpan Tanggapan</SellerSubmit>
      </form>}
    </article>)}
  </div>;
}
