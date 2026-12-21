import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { StorefrontHeader } from "./storefront-header";
import { StorefrontSidebar } from "./storefront-sidebar";
import { WiseQuickPanel } from "./wise-quick-panel";
import { CompareSelection } from "./compare-selection";

const mobileLinks = [
  { label: "Beranda", href: "/", icon: "home" },
  { label: "Kategori", href: "/#kategori", icon: "grid_view" },
  { label: "WiseAI", href: "/wiseai", icon: "auto_awesome" },
  { label: "Keranjang", href: "/keranjang", icon: "shopping_cart" },
  { label: "Akun", href: "/akun", icon: "person" },
];

function MobileNav() {
  return <nav aria-label="Navigasi seluler" className="fixed inset-x-0 bottom-0 z-30 grid h-[var(--storefront-dock)] grid-cols-5 border-t border-border bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
    {mobileLinks.map(({ href, label, icon }) => (
      <Link key={href} href={href} prefetch={false}
        className="flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-xs text-muted-foreground hover:text-brand-dark">
        <span className={label === "WiseAI" ? "grid size-8 place-items-center rounded-full bg-brand-dark text-card" : "grid size-8 place-items-center text-brand-dark"}>
          <Icon name={icon} className="!text-2xl" />
        </span>
        {label}
      </Link>
    ))}
  </nav>;
}

export function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <div data-stitch-canvas="1440" className="min-h-dvh pb-[var(--storefront-dock)] [--storefront-dock:calc(3.5rem+env(safe-area-inset-bottom))] lg:[--storefront-dock:0rem]">
      <a href="#main-content" className="sr-only z-50 rounded-md bg-card p-3 text-brand-dark focus:not-sr-only focus:absolute">Ke konten utama</a>
      <StorefrontHeader />
      <CompareSelection><StorefrontSidebar>{children}</StorefrontSidebar></CompareSelection>
      <MobileNav />
      <WiseQuickPanel />
    </div>
  );
}
