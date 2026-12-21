import { getSessionCookie } from "better-auth/cookies";
import { and, count, eq, isNull, sum } from "drizzle-orm";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { getDb } from "@/db";
import { cartItems, carts, notifications } from "@/db/schema";
import { getUser } from "@/lib/access";
import { SearchBox } from "./search-box";
import { Icon } from "@/components/ui/icon";
import { ProfileAvatar } from "@/components/auth/profile-avatar";

const headerFocus = "focus-visible:outline-card";

function HeaderActions({ count = 0, unread = 0, name, image }: { count?: number; unread?: number; name?: string; image?: string | null }) {
  return (
    <div className="flex shrink-0 items-center justify-self-end gap-1 text-card sm:gap-3">
      <Link href="/keranjang" prefetch={false} aria-label={count ? "Keranjang, " + count + " barang" : "Keranjang"}
        className={"relative grid size-11 place-items-center rounded-full hover:bg-foreground/15 " + headerFocus}>
        <Icon name="shopping_cart" className="!text-2xl" />
        {count > 0 && <span className="absolute top-0 right-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs text-primary-foreground">{count > 99 ? "99+" : count}</span>}
      </Link>
      <Link href="/akun#notifikasi" prefetch={false}
        aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
        className={"relative grid size-11 place-items-center rounded-full hover:bg-foreground/15 " + headerFocus}>
        <Icon name="notifications" className="!text-2xl" />
        {unread > 0 && <span className="absolute right-0 top-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs text-primary-foreground">{unread > 99 ? "99+" : unread}</span>}
      </Link>
      <Link href="/akun" prefetch={false} aria-label={name ? "Akun " + name : "Akun"}
        className={"grid size-11 place-items-center rounded-full bg-card text-brand-dark " + headerFocus}>
        {name ? <ProfileAvatar name={name} image={image} className="size-full" /> : <Icon name="person" />}
      </Link>
    </div>
  );
}

async function AccountActions() {
  const requestHeaders = await headers();
  if (!getSessionCookie(requestHeaders) || !process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET) return <HeaderActions />;

  const account = await getUser(requestHeaders).catch(() => null);
  if (!account) return <HeaderActions />;
  const db = getDb();
  const [[cart], [inbox]] = await Promise.all([
    db.select({ count: sum(cartItems.quantity) }).from(carts)
      .innerJoin(cartItems, eq(cartItems.cartId, carts.id)).where(eq(carts.userId, account.id)).catch(() => []),
    db.select({ count: count() }).from(notifications)
      .where(and(eq(notifications.userId, account.id), isNull(notifications.readAt))).catch(() => []),
  ]);
  return <HeaderActions count={Number(cart?.count ?? 0)} unread={inbox?.count} name={account.name} image={account.image} />;
}

export function StorefrontHeader() {
  return (
    <header className="sticky top-0 z-30 bg-brand text-card">
      <div className="grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-2 py-1 md:grid-cols-[minmax(0,1fr)_minmax(0,2.8fr)_minmax(0,1fr)] md:gap-4 md:px-4 lg:px-6">
        <Link href="/" className={"hidden min-h-11 items-center gap-2 whitespace-nowrap font-heading text-section font-extrabold md:flex " + headerFocus}>
          <Icon name="shopping_bag" className="!text-2xl" /><span>WiseShop</span>
        </Link>
        <div className="mx-auto w-full min-w-0 max-w-3xl"><SearchBox /></div>
        <Suspense fallback={<HeaderActions />}><AccountActions /></Suspense>
      </div>
    </header>
  );
}
