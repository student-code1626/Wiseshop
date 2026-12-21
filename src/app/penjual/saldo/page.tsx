import { Banknote, Wallet } from "lucide-react";
import { Suspense } from "react";
import { DashboardLoading, DashboardPanel } from "@/components/dashboard/dashboard-panel";
import { SellerSubmit } from "@/components/dashboard/seller-submit";
import { SellerNotice, SellerPageHeader, SellerUnavailable } from "@/components/dashboard/seller-ui";
import { Badge, Input } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { formatRupiah } from "@/lib/utils";
import { payoutBalance, payoutLabels } from "@/server/payouts";
import { sellerStore } from "@/server/seller";
import { submitPayout } from "../operasi-actions";

const tones = { requested: "warning", processing: "brand", paid: "success", rejected: "promo" } as const;
const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const field = "grid min-w-0 gap-1.5 text-sm font-semibold";

export default function SellerBalancePage(props: PageProps<"/penjual/saldo">) {
  return <Suspense fallback={<DashboardLoading />}><Balance {...props} /></Suspense>;
}

async function Balance({ searchParams }: PageProps<"/penjual/saldo">) {
  const [owner, { status }] = await Promise.all([requireRole("seller"), searchParams]);
  const store = await sellerStore(owner.id);
  const balance = store ? await payoutBalance(store.id) : null;
  const available = Math.max(0, balance?.available ?? 0);
  const canRequest = store?.status === "approved" && balance && available > 0 && !balance.held;
  const max = checkoutId.safeParse(available).success ? available : 4_294_967_295;

  return <div className="grid min-w-0 gap-5">
    <SellerPageHeader title="Saldo Toko" description="Pantau saldo penjualan produksi dan status pencairan." />
    {store?.status !== "approved" && <SellerUnavailable status={store?.status} />}
    {status === "saved" && <SellerNotice tone="success">Permintaan pencairan dikirim untuk ditinjau.</SellerNotice>}
    {status === "invalid" && <SellerNotice tone="error">Periksa saldo, data rekening, dan apakah ada pencairan yang masih diproses.</SellerNotice>}
    <section aria-label="Ringkasan saldo" className="overflow-hidden rounded-card border border-brand-dark/20 bg-brand-tint">
      <div className="flex min-w-0 items-center gap-4 p-5 lg:p-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-card text-brand-dark"><Wallet aria-hidden="true" className="size-5" /></span>
        <div className="min-w-0"><p className="text-sm font-semibold text-brand-dark">Saldo bisa dicairkan</p>
          <p className="font-heading text-display-mobile font-extrabold tabular-nums wrap-anywhere sm:text-display">{formatRupiah(available)}</p></div>
      </div>
      <dl className="grid gap-px border-t border-brand-dark/15 bg-brand-dark/10 sm:grid-cols-3">
        {[
          { label: "Penjualan produksi bersih", amount: balance?.net ?? 0 },
          { label: "Dalam pencairan", amount: balance?.held ?? 0 },
          { label: "Sudah ditransfer", amount: balance?.paid ?? 0 },
        ].map(({ label, amount }) => <div key={label} className="flex flex-wrap items-center justify-between gap-2 bg-card px-5 py-4 sm:grid sm:gap-1">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="font-heading text-section font-bold tabular-nums wrap-anywhere">{formatRupiah(amount)}</dd>
        </div>)}
      </dl>
    </section>
    {(balance?.available ?? 0) < 0 && <SellerNotice>Penyesuaian retur akan diperhitungkan dari penjualan berikutnya.</SellerNotice>}
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <DashboardPanel title="Ajukan Pencairan">
        {canRequest ? <form action={submitPayout} className="grid gap-4 p-4 sm:grid-cols-2 lg:p-6">
          <label className={field}>Jumlah (Rp)<Input type="number" name="amount" min={1} max={max} required /></label>
          <label className={field}>Bank<Input name="bank" minLength={2} maxLength={80} required /></label>
          <label className={field}>Nomor rekening<Input name="accountNumber" inputMode="numeric" pattern="[0-9]{5,32}" required /></label>
          <label className={field}>Pemilik rekening<Input name="accountHolder" minLength={2} maxLength={120} required /></label>
          <SellerSubmit className="justify-self-start sm:col-span-2"><Banknote aria-hidden="true" className="size-4" /> Ajukan Pencairan</SellerSubmit>
        </form> : <div className="space-y-2 p-4 lg:p-6">
          <p className="text-sm font-semibold">{balance?.held ? "Pencairan sedang diproses" : "Pencairan belum tersedia"}</p>
          <p className="text-sm text-muted-foreground">{balance?.held ? "Ajukan pencairan berikutnya setelah permintaan ini selesai." : "Saldo berasal dari pesanan produksi yang sudah selesai dan memenuhi syarat."}</p>
        </div>}
      </DashboardPanel>
      <DashboardPanel title="Riwayat Pencairan">
        {!balance?.history.length && <p className="p-4 text-sm text-muted-foreground lg:p-6">Belum ada riwayat pencairan.</p>}
        <ul className="divide-y divide-border">
          {balance?.history.map((payout) => <li key={payout.id} className="grid gap-1 px-4 py-3 text-sm lg:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="tabular-nums">{formatRupiah(payout.amount)}</strong>
              <Badge tone={tones[payout.status]} className="rounded-full py-1.5">{payoutLabels[payout.status]}</Badge>
            </div>
            <p className="text-muted-foreground wrap-anywhere">#{payout.id} · {date.format(payout.createdAt)} · {payout.bank} · •••• {payout.accountNumber.slice(-4)}</p>
            {payout.transferReference && <p className="wrap-anywhere">Referensi transfer · {payout.transferReference}</p>}
            {payout.note && <p className="whitespace-pre-wrap wrap-anywhere">{payout.note}</p>}
          </li>)}
        </ul>
      </DashboardPanel>
    </div>
    <DashboardPanel title="Rekonsiliasi Penjualan">
      <p className="p-4 text-sm text-muted-foreground lg:px-6">Saldo mengecualikan ongkir, transaksi uji, dan pesanan dengan retur aktif atau refund.</p>
      {!balance?.sales.length && <p className="border-t border-border p-4 text-sm text-muted-foreground lg:px-6">Belum ada pesanan selesai.</p>}
      <ul className="divide-y divide-border">
        {balance?.sales.map((sale) => <li key={sale.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm lg:px-6">
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">Pesanan #{sale.id}</span>
            {sale.environment !== "production" ? <Badge tone="neutral">Transaksi uji</Badge>
              : sale.returned && sale.returned !== "rejected" ? <Badge tone="warning">Retur</Badge> : <Badge tone="success">Produksi</Badge>}
          </div>
          <span className="tabular-nums wrap-anywhere">{formatRupiah(sale.subtotal)} − {formatRupiah(sale.discount)} = <strong>{formatRupiah(sale.subtotal - sale.discount)}</strong></span>
        </li>)}
      </ul>
    </DashboardPanel>
  </div>;
}
