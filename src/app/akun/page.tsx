import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { AuthLoading } from "@/components/auth/auth-shell";
import { ProfileAvatar } from "@/components/auth/profile-avatar";
import { SignOut } from "@/components/auth/sign-out";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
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
import { CopyCode } from "@/components/ui/copy-code";
import { deleteProfilePhoto, markNotificationsRead, updateProfileName, uploadProfilePhoto } from "./actions";

const messages = {
  nama: "Nama berhasil disimpan.",
  foto: "Foto profil berhasil diperbarui.",
  "foto-dihapus": "Foto profil dihapus.",
  "nama-invalid": "Isi nama profil dengan benar.",
  "foto-invalid": "Foto belum tersimpan. Pilih gambar JPEG, PNG, atau WebP berukuran maksimal 750 KB.",
};

async function Account({ searchParams }: PageProps<"/akun">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const home = roleHome(user.role);
  if (home !== "/akun" && query.masuk === "1") redirect(home);
  const [updates, membership, offers] = await Promise.all([
    getDb().select().from(notifications).where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(10),
    memberBenefits(user.id),
    activeOffers(),
  ]);
  const nextTier = memberTiers[membership.tier + 1];
  const notice = Object.keys(messages).find((key) => key === query.profil) as keyof typeof messages | undefined;
  const shortcuts = [
    { href: "/akun/alamat", label: "Alamat Pengiriman", icon: "location_on" },
    { href: "/pesanan", label: "Pesanan Saya", icon: "receipt_long" },
    ...(user.role !== "admin" ? [{ href: "/wishlist", label: "Wishlist", icon: "favorite" }] : []),
    user.role === "buyer" ? { href: "/penjual/daftar", label: "Daftar sebagai Penjual", icon: "storefront" }
      : { href: home, label: user.role === "seller" ? "Seller Center" : "Dasbor Admin", icon: "space_dashboard" },
  ];
  return <div className="mx-auto grid max-w-5xl gap-4 pt-4">
    <header className="grid gap-1">
      <h1 className="font-heading text-headline font-extrabold">Profil Saya</h1>
      <p className="text-sm text-muted-foreground">Kelola profil dan aktivitas belanja Anda.</p>
    </header>
    {notice && <p role={notice.endsWith("invalid") ? "alert" : "status"}
      className={"rounded-md px-3 py-2 text-sm " + (notice.endsWith("invalid") ? "bg-promo-soft text-destructive" : "bg-brand-tint text-brand-dark")}>{messages[notice]}</p>}
    <div className="grid overflow-hidden rounded-card border border-border bg-card md:grid-cols-[minmax(0,3fr)_minmax(13rem,2fr)]">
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
      </section>
      <section className="grid content-start justify-items-center gap-3 border-t border-border bg-muted/35 p-4 text-center md:border-l md:border-t-0 sm:p-5">
        <h2 className="font-heading text-title font-bold">Foto Profil</h2>
        <ProfileAvatar name={user.name} image={user.image} className="size-24 text-headline ring-2 ring-white" />
        <form action={uploadProfilePhoto} className="grid w-full max-w-xs gap-2 text-left">
          <label className="grid gap-1 text-sm font-medium">Pilih foto
            <Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="py-2" />
          </label>
          <p className="text-xs text-muted-foreground">JPEG, PNG, atau WebP. Maksimal 750 KB.</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="outline">Unggah Foto</Button>
            {profilePhotoFilename(user.image) && <Button type="submit" variant="ghost" formAction={deleteProfilePhoto} formNoValidate>Hapus Foto</Button>}
          </div>
        </form>
      </section>
    </div>
    <nav aria-label="Pintasan akun" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {shortcuts.map(({ href, label, icon }) => <Link key={href} href={href}
        className="flex min-h-13 min-w-0 items-center gap-2 rounded-card border border-border bg-card p-3 text-sm font-bold wrap-anywhere hover:bg-brand-tint">
        <Icon name={icon} className="shrink-0 text-brand-dark" />{label}
      </Link>)}
    </nav>
    <section id="member" aria-labelledby="membership-title" className="grid scroll-mt-16 gap-4 rounded-card border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="membership-title" className="font-heading text-section font-bold">Member WiseShop</h2>
          <p className="text-sm text-muted-foreground">Peringkat simulasi berdasarkan nilai barang dari pesanan yang sudah dibayar.</p>
        </div>
        <span className="rounded-full bg-brand-tint px-3 py-2 text-sm font-bold text-brand-dark">{memberTiers[membership.tier].name}</span>
      </div>
      <div className="grid gap-2 rounded-md bg-muted p-3 text-sm sm:grid-cols-2">
        <p>Total belanja <strong>{formatRupiah(membership.spend)}</strong></p>
        <p>Cashback simulasi terkumpul <strong>{formatRupiah(membership.cashback)}</strong></p>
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
    <section id="notifikasi" aria-labelledby="account-notifications" className="grid scroll-mt-16 gap-3 rounded-card border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="account-notifications" className="font-heading text-section font-bold">Notifikasi</h2>
        {updates.some((entry) => !entry.readAt) && <form action={markNotificationsRead}>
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
    <div className="justify-self-start"><SignOut /></div>
  </div>;
}

export default function AccountPage(props: PageProps<"/akun">) {
  return <StorefrontShell><Suspense fallback={<AuthLoading />}><Account {...props} /></Suspense></StorefrontShell>;
}
