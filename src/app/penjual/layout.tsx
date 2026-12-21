import { ArrowUpRight, Store } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ProfileAvatar } from "@/components/auth/profile-avatar";
import { SignOut } from "@/components/auth/sign-out";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { SellerNavigation } from "@/components/dashboard/seller-navigation";
import { ShopStatus } from "@/components/dashboard/seller-ui";
import { requireUser } from "@/lib/access";
import { sellerStore } from "@/server/seller";

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<main className="mx-auto max-w-6xl p-6"><DashboardLoading /></main>}>
    <SellerWorkspace>{children}</SellerWorkspace>
  </Suspense>;
}

async function SellerWorkspace({ children }: { children: ReactNode }) {
  const account = await requireUser();
  const store = await sellerStore(account.id);
  const seller = account.role === "seller";

  return <div data-stitch-canvas="1440" className="min-h-dvh bg-background">
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex min-h-16 max-w-[90rem] min-w-0 items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <Link href={seller ? "/penjual" : "/penjual/daftar"} className="flex min-h-11 min-w-0 items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-dark text-card"><Store aria-hidden="true" className="size-5" /></span>
          <span className="min-w-0">
            <span className="block font-heading text-[0.95rem] leading-4 font-extrabold">WiseShop</span>
            <span className="block text-xs font-medium text-muted-foreground">Seller Center</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <Link href="/" aria-label="Beranda pembeli" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-semibold text-brand-dark hover:bg-brand-tint">
            <ArrowUpRight aria-hidden="true" className="size-[18px]" /><span className="hidden sm:inline">Beranda pembeli</span>
          </Link>
          <Link href="/akun" aria-label={`Akun ${account.name}`} className="grid size-11 place-items-center rounded-full hover:bg-brand-tint">
            <ProfileAvatar name={account.name} image={account.image} className="size-8" />
          </Link>
          <SignOut />
        </div>
      </div>
    </header>
    <div className="mx-auto grid max-w-[90rem] min-w-0 lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <aside className="min-w-0 bg-card lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:self-start lg:overflow-y-auto lg:border-r lg:border-border">
        <div className="hidden space-y-2 px-6 pt-6 pb-5 lg:block">
          <p className="font-heading text-sm font-bold wrap-anywhere">{store?.name ?? account.name}</p>
          {store && <ShopStatus status={store.status} />}
        </div>
        <SellerNavigation seller={seller} storefront={store?.status === "approved" ? `/toko/${store.slug}` : undefined} />
      </aside>
      <main id="main-content" className="min-w-0 px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
        {children}
      </main>
    </div>
  </div>;
}
