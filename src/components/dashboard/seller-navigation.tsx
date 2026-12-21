"use client";

import { ArrowUpRight, LayoutDashboard, Package, ReceiptText, RotateCcw, Store, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const sections = [
  { href: "/penjual", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/penjual/produk", label: "Produk", icon: Package },
  { href: "/penjual/pesanan", label: "Pesanan", icon: ReceiptText },
  { href: "/penjual/retur", label: "Retur", icon: RotateCcw },
  { href: "/penjual/saldo", label: "Saldo", icon: Wallet },
];

export function SellerNavigation({ seller, storefront }: { seller: boolean; storefront?: string }) {
  const pathname = usePathname();
  const entries = seller ? sections : [{ href: "/penjual/daftar", label: "Pendaftaran toko", icon: Store }];
  return <nav aria-label="Navigasi Seller Center"
    className={cn("grid min-w-0 gap-1 border-b border-border px-2 py-2 lg:block lg:space-y-1 lg:border-0 lg:px-3 lg:py-0", seller && "grid-cols-5")}>
    {entries.map(({ href, label, icon: Icon }) => {
      const active = pathname === href || (href !== "/penjual" && pathname.startsWith(href + "/"));
      return <Link key={href} href={href} prefetch={false} aria-current={active ? "page" : undefined}
        className={cn("flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-xs font-semibold sm:flex-row sm:gap-2 sm:px-3 sm:text-sm lg:min-h-11 lg:justify-start lg:gap-3",
          active ? "bg-brand-tint text-brand-dark lg:ring-1 lg:ring-inset lg:ring-brand-dark/15" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
        <Icon aria-hidden="true" className="size-[18px] shrink-0" />{label}
      </Link>;
    })}
    {storefront && <Link href={storefront} prefetch={false} className="hidden min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground lg:flex">
      <ArrowUpRight aria-hidden="true" className="size-[18px]" /> Lihat toko
    </Link>}
  </nav>;
}
