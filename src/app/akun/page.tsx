import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountPanel } from "@/components/auth/account-panel";
import { authLink, AuthLoading } from "@/components/auth/auth-shell";
import { requireUser } from "@/lib/access";
import { roleHome } from "@/lib/access-paths";

async function Account({ searchParams }: PageProps<"/akun">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const home = roleHome(user.role);
  if (home !== "/akun" && query.masuk === "1") redirect(home);

  return (
    <AccountPanel title="Akun saya" name={user.name}>
      <p className="break-all text-sm text-muted-foreground">{user.email}</p>
      {user.role !== "admin" && <Link className={authLink} href="/wishlist">Wishlist Saya</Link>}
      {home !== "/akun" && <Link className={authLink} href={home}>Buka area {user.role === "seller" ? "penjual" : "admin"}</Link>}
    </AccountPanel>
  );
}

export default function AccountPage(props: PageProps<"/akun">) {
  return <Suspense fallback={<AuthLoading />}><Account {...props} /></Suspense>;
}
