import { getSessionCookie } from "better-auth/cookies";
import { eq, sum } from "drizzle-orm";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { getDb } from "@/db";
import { cartItems, carts } from "@/db/schema";
import { getUser } from "@/lib/access";
import { Button, Input, Select } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

const trends = ["Laptop Kuliah", "Novel Terlaris", "Jam Tangan", "Headphone", "Komik"];
const headerFocus = "focus-visible:outline-card";

function HeaderActions({ count = 0, name }: { count?: number; name?: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2 text-card">
      <Link href="/keranjang" prefetch={false} aria-label={count ? "Keranjang, " + count + " barang" : "Keranjang"}
        className={"relative grid size-11 place-items-center rounded-full hover:bg-foreground/15 " + headerFocus}>
        <Icon name="shopping_cart" className="!text-2xl" />
        {count > 0 && <span className="absolute top-0 right-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs text-primary-foreground">{count > 99 ? "99+" : count}</span>}
      </Link>
      <Link href={name ? "/akun" : "/masuk"} prefetch={false} aria-label={name ? "Akun " + name : "Masuk"}
        className={"hidden size-11 place-items-center rounded-full bg-card text-brand-dark md:grid " + headerFocus}>
        {name ? <span className="font-heading text-sm font-bold">{name.trim().slice(0, 1).toUpperCase()}</span> : <Icon name="person" />}
      </Link>
    </div>
  );
}

async function AccountActions() {
  const requestHeaders = await headers();
  if (!getSessionCookie(requestHeaders) || !process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET) return <HeaderActions />;

  const account = await getUser(requestHeaders).catch(() => null);
  if (!account) return <HeaderActions />;
  const [cart] = await getDb().select({ count: sum(cartItems.quantity) }).from(carts)
    .innerJoin(cartItems, eq(cartItems.cartId, carts.id)).where(eq(carts.userId, account.id))
    .catch(() => []);
  return <HeaderActions count={Number(cart?.count ?? 0)} name={account.name} />;
}

export function StorefrontHeader() {
  return (
    <header className="sticky top-0 z-30 bg-brand text-card">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-1 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-6 md:px-6 md:py-2 lg:min-h-25">
        <Link href="/" className={"hidden min-h-11 items-center gap-2 whitespace-nowrap font-heading text-headline font-extrabold md:flex " + headerFocus}>
          <Icon name="shopping_bag" className="!text-2xl" /><span>WiseShop</span>
        </Link>
        <div className="min-w-0 lg:mx-auto lg:w-2/3">
          <form action="/#hasil" role="search" aria-label="Cari produk WiseShop" className="flex min-w-0 items-center gap-1 rounded-card bg-card p-1 text-foreground">
            <Select aria-label="Kategori pencarian" name="kategori" className="hidden w-auto shrink-0 border-0 lg:block">
              <option value="">Semua</option>
              <option value="elektronik">Elektronik</option>
              <option value="buku-dan-bacaan">Buku</option>
              <option value="jam-tangan">Jam tangan</option>
            </Select>
            <Input name="q" aria-label="Cari laptop, novel, jam tangan" placeholder="Cari laptop, novel, jam tangan..." type="search" maxLength={100}
              className="min-w-0 flex-1 border-0 px-2" />
            <Link href="/wiseai" prefetch={false}
              className="hidden min-h-11 shrink-0 items-center gap-1 rounded-full bg-brand-dark px-3 text-xs font-semibold text-card xl:inline-flex">
              <Icon name="auto_awesome" className="!text-base" />Tanya WiseAI
            </Link>
            <Button type="submit" variant="secondary" aria-label="Cari produk" className="size-11 shrink-0 p-0"><Icon name="search" /></Button>
          </form>
          <div className="mt-1 hidden min-h-6 flex-wrap items-center gap-x-3 lg:flex">
            {trends.map((trend) => <Link key={trend} href={"/?q=" + encodeURIComponent(trend.split(" ")[0]) + "#hasil"}
              className={"rounded-sm bg-brand-dark px-2 py-1 text-xs hover:underline " + headerFocus}>{trend}</Link>)}
          </div>
        </div>
        <Suspense fallback={<HeaderActions />}><AccountActions /></Suspense>
      </div>
    </header>
  );
}
