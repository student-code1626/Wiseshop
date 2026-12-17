import { desc, isNull } from "drizzle-orm";
import { AdminSection } from "@/components/dashboard/admin-section";
import { Button, Input, Select } from "@/components/ui/controls";
import { getDb } from "@/db";
import { vouchers } from "@/db/schema";
import { requireRole } from "@/lib/access";
import { memberTiers, offerLabel } from "@/lib/checkout-offers";
import { saveVoucher } from "../actions";

type Voucher = typeof vouchers.$inferSelect;
type Props = { searchParams: Promise<{ status?: string }> };
const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });

export default function VouchersPage(props: Props) {
  return <AdminSection title="Voucher Platform"><VoucherList {...props} /></AdminSection>;
}

function VoucherForm({ voucher }: { voucher?: Voucher }) {
  return <form action={saveVoucher} className="grid gap-3 sm:grid-cols-2">
    {voucher && <input type="hidden" name="id" value={voucher.id} />}
    <label className="grid gap-1 text-sm">Kode <Input name="code" required maxLength={80} defaultValue={voucher?.code} /></label>
    <label className="grid gap-1 text-sm">Manfaat <Select name="benefit" defaultValue={voucher?.benefit ?? "discount"}>
      <option value="discount">Diskon belanja</option><option value="shipping">Potongan ongkir</option><option value="cashback">Cashback simulasi</option>
    </Select></label>
    <label className="grid gap-1 text-sm">Level member minimum <Select name="memberTier" defaultValue={voucher?.memberTier ?? 0}>
      {memberTiers.map(({ name }, level) => <option key={name} value={level}>{name}</option>)}
    </Select></label>
    <label className="grid gap-1 text-sm">Satuan nilai <Select name="discountType" defaultValue={voucher?.discountType}>
      <option value="fixed">Rupiah</option><option value="percent">Persen</option>
    </Select></label>
    <label className="grid gap-1 text-sm">Nilai manfaat <Input name="discountValue" type="number" required min={1} defaultValue={voucher?.discountValue} /></label>
    <label className="grid gap-1 text-sm">Minimal belanja <Input name="minimumSubtotal" type="number" required min={0} defaultValue={voucher?.minimumSubtotal ?? 0} /></label>
    <label className="grid gap-1 text-sm">Batas potongan atau cashback <Input name="maximumDiscount" type="number" min={0} defaultValue={voucher?.maximumDiscount ?? undefined} /></label>
    <label className="grid gap-1 text-sm">Kuota <Input name="usageLimit" type="number" min={0} defaultValue={voucher?.usageLimit ?? undefined} /></label>
    <label className="grid gap-1 text-sm">Mulai <Input name="startsAt" type="date" required defaultValue={voucher ? date.format(voucher.startsAt) : undefined} /></label>
    <label className="grid gap-1 text-sm">Kedaluwarsa (00.00 WIB) <Input name="endsAt" type="date" required defaultValue={voucher ? date.format(voucher.endsAt) : undefined} /></label>
    <label className="flex items-center gap-2 text-sm"><input name="isActive" type="checkbox" defaultChecked={voucher?.isActive ?? true} />Aktif</label>
    <Button type="submit" className="justify-self-start">Simpan Voucher</Button>
  </form>;
}

async function VoucherList({ searchParams }: Props) {
  await requireRole("admin");
  const [entries, { status }] = await Promise.all([
    getDb().select().from(vouchers).where(isNull(vouchers.storeId)).orderBy(desc(vouchers.id)), searchParams,
  ]);
  return <div className="grid gap-3">
    {status === "invalid" && <p role="alert" className="text-promo">Periksa kode, nominal, dan periode voucher.</p>}
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-bold">Tambah Voucher</h2><VoucherForm />
    </section>
    {entries.map((voucher) => <details key={voucher.id} className="rounded-card border border-border bg-card p-4">
      <summary className="cursor-pointer font-bold">{voucher.code} · {offerLabel(voucher)} · {voucher.isActive ? "Aktif" : "Nonaktif"}</summary>
      <div className="mt-3"><VoucherForm voucher={voucher} /></div>
    </details>)}
  </div>;
}
