"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

const links = [
  { label: "Beranda", href: "/", icon: "home" },
  { label: "WiseAI", href: "/wiseai", icon: "auto_awesome" },
  { label: "Keranjang", href: "/keranjang", icon: "shopping_cart" },
  { label: "Akun", href: "/akun", icon: "person" },
  { label: "Kategori", href: "/#kategori", icon: "grid_view" },
  { label: "Wishlist", href: "/wishlist", icon: "favorite" },
  { label: "Bandingkan Produk", href: "/bandingkan", icon: "compare_arrows" },
  { label: "Seller Center", href: "/penjual", icon: "storefront" },
] as const;

const storageKey = "wiseshop.sidebar.collapsed";
const changeEvent = "wiseshop:sidebar";
function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function SidebarLinks({ collapsed, pathname }: { collapsed: boolean; pathname?: string }) {
  return <nav id="storefront-sidebar" aria-label="Menu navigasi" className="grid gap-1 pt-2">
    {links.map(({ label, href, icon }) => {
      const active = href === pathname || (href !== "/" && pathname?.startsWith(href + "/"));
      return <Link key={href} href={href} prefetch={false} aria-label={label} title={collapsed ? label : undefined}
        aria-current={active ? "page" : undefined}
        className={"flex min-h-11 items-center rounded-card text-sm font-semibold hover:bg-brand-tint aria-[current=page]:bg-brand-tint "
          + (collapsed ? "justify-center" : "gap-3 px-3")}>
        <Icon name={icon} className="text-brand-dark" />
        {!collapsed && label}
      </Link>;
    })}
  </nav>;
}

function CurrentSidebarLinks({ collapsed }: { collapsed: boolean }) {
  return <SidebarLinks collapsed={collapsed} pathname={usePathname()} />;
}

export function StorefrontSidebar({ children }: { children: ReactNode }) {
  const collapsed = useSyncExternalStore(subscribe, () => localStorage.getItem(storageKey) === "1", () => false);
  return <div className={"grid w-full grid-cols-[minmax(0,1fr)] " + (collapsed
    ? "lg:grid-cols-[4.25rem_minmax(0,1fr)]" : "lg:grid-cols-[13.5rem_minmax(0,1fr)]")}>
    <aside className="hidden border-r border-border bg-card lg:block">
      <div className="sticky top-16 max-h-[calc(100dvh-4rem-var(--storefront-dock))] overflow-y-auto p-2">
        <div className={"flex min-h-11 items-center border-b border-border pb-2 " + (collapsed ? "justify-center" : "justify-between gap-2 pl-2")}>
          {!collapsed && <p className="text-sm font-bold">Menu navigasi</p>}
          <button type="button" aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
            title={collapsed ? "Buka sidebar" : "Ciutkan sidebar"} aria-expanded={!collapsed} aria-controls="storefront-sidebar"
            className="grid size-11 shrink-0 place-items-center rounded-md text-brand-dark hover:bg-brand-tint"
            onClick={() => {
              localStorage.setItem(storageKey, collapsed ? "0" : "1");
              window.dispatchEvent(new Event(changeEvent));
            }}>
            <Icon name={collapsed ? "chevron_right" : "chevron_left"} />
          </button>
        </div>
        <Suspense fallback={<SidebarLinks collapsed={collapsed} />}><CurrentSidebarLinks collapsed={collapsed} /></Suspense>
      </div>
    </aside>
    <main id="main-content" className="w-full min-w-0 px-4 pb-8 lg:p-6 lg:pb-12">{children}</main>
  </div>;
}
