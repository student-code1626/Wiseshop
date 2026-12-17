import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { AccountPanel } from "@/components/auth/account-panel";
import { authLink, AuthLoading } from "@/components/auth/auth-shell";
import { requireUser } from "@/lib/access";
import { roleHome } from "@/lib/access-paths";
import { getDb } from "@/db";
import { notifications } from "@/db/schema";

async function Account({ searchParams }: PageProps<"/akun">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const home = roleHome(user.role);
  if (home !== "/akun" && query.masuk === "1") redirect(home);
  const updates = await getDb().select().from(notifications).where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(10);

  return (
    <AccountPanel title="Akun saya" name={user.name}>
      <p className="break-all text-sm text-muted-foreground">{user.email}</p>
      {user.role !== "admin" && <Link className={authLink} href="/wishlist">Wishlist Saya</Link>}
      <Link className={authLink} href="/akun/alamat">Alamat Pengiriman</Link>
      <Link className={authLink} href="/pesanan">Pesanan Saya</Link>
      {user.role === "buyer" && <Link className={authLink} href="/penjual/daftar">Daftar sebagai Penjual</Link>}
      {home !== "/akun" && <Link className={authLink} href={home}>Buka area {user.role === "seller" ? "penjual" : "admin"}</Link>}
      <section aria-labelledby="account-notifications" className="mt-2 grid gap-2 text-sm">
        <h2 id="account-notifications" className="font-bold">Notifikasi</h2>
        {!updates.length && <p>Belum ada notifikasi.</p>}
        {updates.map((entry) => <article key={entry.id} className="border-t border-border pt-2">
          {entry.href?.startsWith("/pesanan/") ? <Link href={entry.href} className="font-bold text-brand-dark">{entry.title}</Link>
            : <p className="font-bold">{entry.title}</p>}
          <p>{entry.body}</p>
        </article>)}
      </section>
    </AccountPanel>
  );
}

export default function AccountPage(props: PageProps<"/akun">) {
  return <Suspense fallback={<AuthLoading />}><Account {...props} /></Suspense>;
}
