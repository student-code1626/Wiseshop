import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { AccountPanelLinks } from "@/components/auth/account-panel-links";
import { ProfileAvatar } from "@/components/auth/profile-avatar";
import { ProfilePhotoForm } from "@/components/auth/profile-photo-form";
import { SignOut } from "@/components/auth/sign-out";
import { Button, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/access";
import { roleHome } from "@/lib/access-paths";
import { profilePhotoFilename } from "@/lib/profile-image";
import { getDb } from "@/db";
import { notifications } from "@/db/schema";
import { memberTiers, offerLabel } from "@/lib/checkout-offers";
import { formatRupiah } from "@/lib/utils";
import { activeOffers, memberBenefits } from "@/server/membership";
import { orderFilters } from "@/lib/order-filters";
import { buyerOrderCounts } from "@/server/orders";
import { CopyCode } from "@/components/ui/copy-code";
import { markNotificationsRead, updateProfileName } from "./actions";

const messages = {
  nama: "Nama berhasil disimpan.",
  foto: "Foto profil berhasil diperbarui.",
  "foto-dihapus": "Foto profil dihapus.",
  "nama-invalid": "Isi nama profil dengan benar.",
  "foto-invalid": "Foto tidak bisa diproses. Pilih gambar JPEG, PNG, atau WebP yang lain.",
  "foto-gagal": "Server belum bisa menyimpan foto. Coba lagi sebentar.",
};

function AccountPanel({ icon, label, detail }: { icon: string; label: string; detail?: string }) {
  return <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 marker:content-none [&::-webkit-details-marker]:hidden">
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-dark"><Icon name={icon} /></span>
    <span className="flex-1 font-semibold">{label}</span>
    {detail && <span className="text-right text-xs text-muted-foreground">{detail}</span>}
    <Icon name="expand_more" className="shrink-0 text-brand-dark transition-transform group-open:rotate-180" />
  </summary>;
}

async function Account({ searchParams }: PageProps<"/akun">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const home = roleHome(user.role);
  if (home !== "/akun" && query.masuk === "1") redirect(home);
  const [updates, membership, offers, counts] = await Promise.all([
    getDb().select().from(notifications).where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(10),
    memberBenefits(user.id),
    activeOffers(),
    buyerOrderCounts(user.id),
  ]);
  const nextTier = memberTiers[membership.tier + 1];
  const notice = Object.keys(messages).find((key) => key === query.profil) as keyof typeof messages | undefined;
  const profileError = notice?.endsWith("invalid") || notice === "foto-gagal";
  const shortcuts = [
    { href: "/akun/alamat", label: "Alamat Pengiriman", icon: "location_on" },
    ...(user.role !== "admin" ? [{ href: "/wishlist", label: "Wishlist", icon: "favorite" }] : []),
    user.role === "buyer" ? { href: "/penjual/daftar", label: "Daftar sebagai Penjual", icon: "storefront" }
      : { href: home, label: user.role === "seller" ? "Seller Center" : "Dasbor Admin", icon: "space_dashboard" },
  ];
  const unread = updates.filter((entry) => !entry.readAt).length;
  return <div className="mx-auto grid max-w-4xl gap-4 pt-4 sm:gap-5">
    <AccountPanelLinks />
    <header className="flex flex-wrap items-center gap-3 rounded-card bg-brand-dark p-4 text-card sm:gap-5 sm:p-6">
      <Link href="#foto-profil" aria-label="Ganti foto profil" className="relative shrink-0 rounded-full focus-visible:outline-card">
        <ProfileAvatar name={user.name} image={user.image} className="size-14 text-headline ring-2 ring-card sm:size-18" />
        <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-card text-brand-dark">
          <Icon name="photo_camera" className="!text-sm" />
        </span>
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="font-heading text-headline font-extrabold wrap-anywhere">{user.name}</h1>
        <Link href="#member" className="mt-1 inline-flex rounded-full bg-brand-tint px-3 py-1 text-sm font-bold text-brand-dark">
          Member {memberTiers[membership.tier].name}
        </Link>
      </div>
      <Link href="#pengaturan" aria-label="Pengaturan profil" className="grid size-11 shrink-0 place-items-center rounded-md border border-card/40 hover:bg-card/20"><Icon name="settings" /></Link>
    </header>
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-section font-bold">Pesanan Saya</h2>
        <Link href="/pesanan" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-dark">Riwayat Pesanan <Icon name="chevron_right" /></Link>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {Object.entries(orderFilters).map(([filter, { icon, label, statuses }]) => {
          const total = statuses.reduce<number>((sum, status) => sum + (counts.get(status) ?? 0), 0);
          return <Link key={filter} href={`/pesanan?status=${filter}`}
            aria-label={total > 0 ? `${label}, ${total} ${filter === "belum-bayar" ? "transaksi" : "pesanan"}` : label}
            className="grid min-w-0 justify-items-center gap-1 rounded-md px-1 py-2 text-center text-xs font-semibold hover:bg-brand-tint sm:text-sm">
            <span className="relative grid size-10 place-items-center rounded-full bg-brand-tint text-brand-dark">
              <Icon name={icon} />
              {total > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[.625rem] tabular-nums text-primary-foreground ring-2 ring-card">
                {total}
              </span>}
            </span>
            {label}
          </Link>;
        })}
      </div>
    </section>
    <nav aria-label="Pintasan akun" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {shortcuts.map(({ href, label, icon }) => <Link key={href} href={href}
        className="flex min-h-13 min-w-0 items-center gap-2 rounded-card border border-border bg-card p-3 text-sm font-bold wrap-anywhere hover:bg-brand-tint">
        <Icon name={icon} className="shrink-0 text-brand-dark" />{label}
      </Link>)}
    </nav>
    <div className="grid gap-2">
    <details open={notice ? true : undefined} className="group overflow-hidden rounded-card border border-border bg-card">
      <AccountPanel icon="settings" label="Pengaturan Profil" />
      <div id="pengaturan" className="scroll-mt-24 border-t border-border">
      {notice && <p role={profileError ? "alert" : "status"}
        className={"mx-4 mt-4 rounded-md px-3 py-2 text-sm " + (profileError ? "bg-promo-soft text-destructive" : "bg-brand-tint text-brand-dark")}>{messages[notice]}</p>}
      <div className="grid md:grid-cols-[minmax(0,3fr)_minmax(13rem,2fr)]">
      <section className="grid content-start gap-4 p-4 sm:p-5">
        <div className="grid gap-1">
          <h2 className="font-heading text-section font-bold">Informasi Akun</h2>
          <p className="text-sm break-all text-muted-foreground">{user.email}</p>
        </div>
        <form action={updateProfileName} className="grid gap-3">
          <label className="grid max-w-md gap-1 text-sm font-medium">Nama
            <Input name="name" defaultValue={user.name} autoComplete="name" maxLength={100} required />
          </label>
          <Button type="submit" className="justify-self-start">Simpan Nama</Button>
        </form>
        <div className="justify-self-start"><SignOut /></div>
      </section>
      <section id="foto-profil" className="grid scroll-mt-24 content-start justify-items-center gap-3 border-t border-border bg-muted/35 p-4 text-center md:border-l md:border-t-0 sm:p-5">
        <h2 className="font-heading text-title font-bold">Foto Profil</h2>
        <ProfileAvatar name={user.name} image={user.image} className="size-24 text-headline ring-2 ring-white" />
        <ProfilePhotoForm canRemove={Boolean(profilePhotoFilename(user.image))} />
      </section>
    </div>
      </div>
    </details>
    <details className="group rounded-card border border-border bg-card">
      <AccountPanel icon="card_giftcard" label="Member WiseShop" detail={memberTiers[membership.tier].name} />
      <section id="member" aria-labelledby="membership-title" className="grid scroll-mt-24 gap-4 border-t border-border p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="membership-title" className="font-heading text-section font-bold">Member WiseShop</h2>
          <p className="text-sm text-muted-foreground">Peringkat berdasarkan nilai barang dari pesanan yang sudah dibayar.</p>
        </div>
      </div>
      <div className="grid gap-2 rounded-md bg-muted p-3 text-sm sm:grid-cols-2">
        <p>Total belanja <strong>{formatRupiah(membership.spend)}</strong></p>
        <p>Cashback terkumpul <strong>{formatRupiah(membership.cashback)}</strong></p>
        {nextTier && <p className="text-muted-foreground sm:col-span-2">Belanja lagi {formatRupiah(nextTier.minimum - membership.spend)} untuk mencapai {nextTier.name}.</p>}
      </div>
      <div className="grid min-w-0 gap-3 md:grid-cols-3">
        {memberTiers.map((tier, level) => <section key={tier.name} className="grid content-start gap-2 rounded-card border border-border p-3">
          <h3 className="font-bold">{tier.name} <span className="text-xs font-medium text-muted-foreground">{level <= membership.tier ? "Terbuka" : "Terkunci"}</span></h3>
          <p className="text-xs text-muted-foreground">{level ? "Total belanja mulai " + formatRupiah(tier.minimum) : "Tingkat awal"}</p>
          {offers.filter((offer) => offer.memberTier === level).map((offer) => <div key={offer.id} className="grid gap-1 border-t border-border pt-2 text-sm">
            <p className="font-bold">{offerLabel(offer)}</p>
            <p className="text-xs text-muted-foreground">{offer.code} · Min. {formatRupiah(offer.minimumSubtotal)}</p>
            {level <= membership.tier && <div className="justify-self-start"><CopyCode code={offer.code} /></div>}
          </div>)}
        </section>)}
      </div>
    </section>
    </details>
    <details className="group rounded-card border border-border bg-card">
      <AccountPanel icon="notifications" label="Notifikasi" detail={unread ? `${unread} belum dibaca` : undefined} />
      <section id="notifikasi" aria-labelledby="account-notifications" className="grid scroll-mt-24 gap-3 border-t border-border p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="account-notifications" className="sr-only">Notifikasi</h2>
        {unread > 0 && <form action={markNotificationsRead}>
          <Button type="submit" variant="ghost">Tandai semua dibaca</Button>
        </form>}
      </div>
      {!updates.length && <p className="text-sm text-muted-foreground">Belum ada notifikasi.</p>}
      {updates.map((entry) => <article key={entry.id} className="grid gap-1 border-t border-border pt-3 text-sm">
        {entry.href?.startsWith("/pesanan/") ? <Link href={entry.href} className="font-bold text-brand-dark">{entry.title}</Link>
          : <p className="font-bold">{entry.title}</p>}
        <p className="text-muted-foreground">{entry.body}</p>
      </article>)}
    </section>
    </details>
    </div>
  </div>;
}

export default function AccountPage(props: PageProps<"/akun">) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat akun…</p>}><Account {...props} /></Suspense>;
}
