import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { StorefrontHeader } from "./storefront-header";

const mobileLinks = [
  { label: "Beranda", href: "/", icon: "home" },
  { label: "Kategori", href: "/#kategori", icon: "grid_view" },
  { label: "WiseAI", href: "/wiseai", icon: "auto_awesome" },
  { label: "Keranjang", href: "/keranjang", icon: "shopping_cart" },
  { label: "Akun", href: "/akun", icon: "person" },
];

const sidebarLinks = [
  ...mobileLinks.filter(({ label }) => label !== "Kategori"),
  { label: "Kategori", href: "/#kategori", icon: "grid_view" },
  { label: "Wishlist", href: "/wishlist", icon: "favorite" },
  { label: "Bandingkan Produk", href: "/bandingkan", icon: "compare_arrows" },
  { label: "Seller Center", href: "/penjual", icon: "storefront" },
];

function MobileNav() {
  return <nav aria-label="Navigasi seluler" className="fixed inset-x-0 bottom-0 z-30 grid min-h-14 grid-cols-5 border-t border-border bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
    {mobileLinks.map(({ href, label, icon }) => (
      <Link key={href} href={href} prefetch={false}
        className="flex min-h-14 min-w-0 flex-col items-center justify-end gap-0.5 px-0.5 py-1 text-center text-xs text-muted-foreground hover:text-brand-dark">
        <span className={label === "WiseAI" ? "-mt-3 grid size-10 place-items-center rounded-full bg-brand-dark text-card ring-2 ring-card" : "grid size-8 place-items-center text-brand-dark"}>
          <Icon name={icon} className="!text-2xl" />
        </span>
        {label}
      </Link>
    ))}
  </nav>;
}

function StorefrontSidebar() {
  return (
    <aside className="hidden border-r border-border bg-card lg:block">
      <nav aria-label="Menu navigasi" className="sticky top-25 space-y-1 px-3 py-4">
        <p className="mb-3 border-b border-border px-2 pb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Menu navigasi</p>
        {sidebarLinks.map(({ label, href, icon }) => <Link key={href} href={href} prefetch={false}
          className="flex min-h-11 items-center gap-3 rounded-card px-3 text-sm font-semibold hover:bg-brand-tint hover:text-brand-dark">
          <Icon name={icon} className="text-brand-dark" />{label}
        </Link>)}
      </nav>
    </aside>
  );
}

function Footer() {
  return (
    <footer className="grid w-full grid-cols-2 gap-6 border-t border-border bg-card px-4 py-8 text-sm sm:px-6 lg:grid-cols-4 lg:px-8">
      <section><h2 className="mb-2 font-semibold">Layanan Pelanggan</h2>
        <Link className="flex min-h-11 items-center text-muted-foreground hover:underline" href="/pesanan" prefetch={false}>Pesanan Saya</Link>
        <Link className="flex min-h-11 items-center text-muted-foreground hover:underline" href="/akun" prefetch={false}>Akun Saya</Link>
      </section>
      <section><h2 className="mb-2 font-semibold">Jelajahi WiseShop</h2>
        <Link className="flex min-h-11 items-center text-muted-foreground hover:underline" href="/#kategori">Kategori Produk</Link>
        <Link className="flex min-h-11 items-center text-muted-foreground hover:underline" href="/wishlist">Wishlist</Link>
        <Link className="flex min-h-11 items-center text-muted-foreground hover:underline" href="/wiseai" prefetch={false}>Tanya WiseAI</Link>
      </section>
      <section><h2 className="mb-2 font-semibold">Pembayaran</h2><p className="text-xs text-muted-foreground">QRIS · Virtual Account · GoPay</p></section>
      <section><h2 className="mb-2 font-semibold">Pengiriman</h2><p className="text-xs text-muted-foreground">JNE Reguler · J&amp;T Express · SiCepat Halu</p></section>
    </footer>
  );
}

export function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <div data-stitch-canvas="1440" className="min-h-dvh pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#main-content" className="sr-only z-50 rounded-md bg-card p-3 text-brand-dark focus:not-sr-only focus:absolute">Ke konten utama</a>
      <StorefrontHeader />
      <div className="grid w-full grid-cols-[minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        <StorefrontSidebar />
        <main id="main-content" className="w-full min-w-0 px-4 pb-8 lg:p-6 lg:pb-12">{children}</main>
      </div>
      <Footer />
      <MobileNav />
    </div>
  );
}
