import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { StorefrontHeader } from "./storefront-header";
import { StorefrontSidebar } from "./storefront-sidebar";

const mobileLinks = [
  { label: "Beranda", href: "/", icon: "home" },
  { label: "Kategori", href: "/#kategori", icon: "grid_view" },
  { label: "WiseAI", href: "/wiseai", icon: "auto_awesome" },
  { label: "Keranjang", href: "/keranjang", icon: "shopping_cart" },
  { label: "Akun", href: "/akun", icon: "person" },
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
      <StorefrontSidebar>{children}</StorefrontSidebar>
      <Footer />
      <MobileNav />
    </div>
  );
}
