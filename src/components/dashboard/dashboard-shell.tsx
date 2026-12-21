import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ProfileAvatar } from "@/components/auth/profile-avatar";
import { SignOut } from "@/components/auth/sign-out";
import { Badge } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/access";

const adminGroups = [
  { label: "Verifikasi", entries: [["Verifikasi Penjual", "verified_user", "/admin/toko"], ["Moderasi Produk", "fact_check", "/admin/produk"]] },
  { label: "Katalog", entries: [["Kategori & Atribut", "category", "/admin/kategori"]] },
  { label: "Transaksi", entries: [["Pesanan", "receipt_long", "/admin/pesanan"], ["Retur", "assignment_return", "/admin/retur"], ["Pencairan", "account_balance_wallet", "/admin/pencairan"], ["Voucher", "confirmation_number", "/admin/voucher"]] },
  { label: "AI & Pengguna", entries: [["Log WiseAI", "auto_awesome", "/admin/wiseai"], ["Pengguna", "group", "/admin/pengguna"]] },
];
const sellerGroups = [
  { label: "Toko", entries: [["Produk Saya", "inventory_2", "/penjual/produk"], ["Pesanan", "receipt_long", "/penjual/pesanan"], ["Retur", "assignment_return", "/penjual/retur"], ["Saldo", "account_balance_wallet", "/penjual/saldo"]] },
];

function DashboardNav({ admin }: { admin: boolean }) {
  return (
    <nav aria-label={admin ? "Navigasi admin" : "Navigasi penjual"} className={"space-y-4 p-3 " + (admin ? "text-card" : "text-foreground")}>
      <Link href={admin ? "/admin" : "/penjual"} aria-current="page"
        className={"flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-bold " + (admin ? "bg-brand-dark/35" : "bg-brand-tint text-brand-dark")}>
        <Icon name={admin ? "space_dashboard" : "home"} />{admin ? "Dashboard" : "Beranda"}
      </Link>
      {(admin ? adminGroups : sellerGroups).map(({ label, entries }) => <section key={label}>
        <h2 className={"px-3 text-xs tracking-wide uppercase " + (admin ? "text-admin-muted" : "text-muted-foreground")}>{label}</h2>
        {entries.map(([name, icon, href]) => href ? <Link key={href} href={href} prefetch={false}
          className={"flex min-h-11 items-center gap-3 rounded-md px-3 text-sm " + (admin ? "hover:bg-brand-dark/35" : "hover:bg-brand-tint")}>
          <Icon name={icon} />{name}
        </Link> : <span key={name} className="flex min-h-11 items-center gap-3 px-3 text-sm text-admin-muted">
          <Icon name={icon} />{name}
        </span>)}
      </section>)}
    </nav>
  );
}

async function DashboardProfile() {
  const account = await requireUser();
  return <Link href="/akun" aria-label={`Akun ${account.name}`} className="grid size-11 place-items-center rounded-full hover:bg-brand-tint">
    <ProfileAvatar name={account.name} image={account.image} className="size-9" />
  </Link>;
}

export function DashboardShell({ admin = false, children }: { admin?: boolean; children: ReactNode }) {
  return (
    <div data-stitch-canvas="1440" className={"grid min-h-dvh w-full min-w-0 grid-rows-[auto_1fr] " + (admin ? "lg:grid-cols-[16rem_minmax(0,1fr)]" : "")}>
      {admin && <aside className="hidden bg-foreground lg:row-span-2 lg:block">
        <Link href="/admin" className="flex min-h-14 items-center gap-2 px-4 font-heading text-section font-bold text-card">
          WiseShop <Badge className="rounded-full bg-primary text-primary-foreground">Admin</Badge>
        </Link>
        <DashboardNav admin />
      </aside>}
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 border-b border-border bg-card px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <details className={"relative " + (admin ? "lg:hidden" : "")}>
            <summary aria-label="Menu dashboard" className="grid size-11 cursor-pointer list-none place-items-center rounded-md hover:bg-brand-tint"><Icon name="menu" /></summary>
            <div className={"absolute top-full left-0 z-20 w-60 rounded-card border border-border shadow-card " + (admin ? "bg-foreground" : "bg-card")}><DashboardNav admin={admin} /></div>
          </details>
          {admin ? <span className="text-xs text-muted-foreground">Admin Console / Dashboard</span> : (
            <Link href="/penjual" className="flex min-h-11 flex-wrap items-center gap-2 font-heading text-section font-bold text-brand-dark">
              WiseShop <Badge className="rounded-full">Seller Center</Badge>
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4">
          <Link href="/" className="hidden min-h-11 items-center gap-2 text-xs font-semibold text-brand-dark hover:underline sm:flex"><Icon name="storefront" className="!text-base" />Ke Beranda Pembeli</Link>
          <Suspense fallback={<span className="size-11" />}><DashboardProfile /></Suspense>
          <SignOut />
        </div>
      </header>
      <main id="main-content" className={"w-full min-w-0 px-4 py-6 lg:px-6 " + (!admin ? "mx-auto xl:w-[calc(100%-17rem)]" : "")}>{children}</main>
    </div>
  );
}
